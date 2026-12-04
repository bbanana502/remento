import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import type {
  Action,
  PushEventMap,
  Req,
  Res,
  WirePush,
  WireRequest,
  WireResponse,
} from './types';

const TOKEN_KEY = 'remento.token';
const REQUEST_TIMEOUT_MS = 15000;
const BACKOFF_MS = [500, 1000, 2000, 4000, 8000, 15000];

const extra = (Constants.expoConfig?.extra ?? {}) as { gatewayWs?: string };
export const GATEWAY_URL: string = extra.gatewayWs || 'ws://localhost:8000/ws';

export class ApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'ApiError';
  }
}

export type ConnState = 'idle' | 'connecting' | 'open' | 'closed';

interface Pending {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

interface Queued {
  msg: WireRequest;
}

type Listener<T> = (data: T) => void;

class GatewayClient {
  private ws: WebSocket | null = null;
  private state: ConnState = 'idle';
  private seq = 0;
  private pending = new Map<string, Pending>();
  private queue: Queued[] = [];
  private token: string | null = null;
  private tokenLoaded = false;
  private attempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldReconnect = true;
  private pushListeners = new Map<string, Set<Listener<unknown>>>();
  private stateListeners = new Set<Listener<ConnState>>();
  private authLostListeners = new Set<() => void>();
  /** auth.resume 이 끝나기 전까지 일반 요청을 보내지 않기 위한 플래그 */
  private resuming = false;

  // ---------- 토큰 ----------
  async loadToken(): Promise<string | null> {
    if (!this.tokenLoaded) {
      try {
        this.token = await AsyncStorage.getItem(TOKEN_KEY);
      } catch {
        this.token = null;
      }
      this.tokenLoaded = true;
    }
    return this.token;
  }

  async setToken(token: string | null): Promise<void> {
    this.token = token;
    this.tokenLoaded = true;
    try {
      if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
      else await AsyncStorage.removeItem(TOKEN_KEY);
    } catch {
      // 저장 실패는 무시 (메모리 토큰은 유지)
    }
  }

  getToken(): string | null {
    return this.token;
  }

  // ---------- 연결 ----------
  getState(): ConnState {
    return this.state;
  }

  private setState(s: ConnState) {
    this.state = s;
    this.stateListeners.forEach((l) => l(s));
  }

  onState(l: Listener<ConnState>): () => void {
    this.stateListeners.add(l);
    return () => this.stateListeners.delete(l);
  }

  onAuthLost(l: () => void): () => void {
    this.authLostListeners.add(l);
    return () => this.authLostListeners.delete(l);
  }

  connect(): void {
    this.shouldReconnect = true;
    if (this.state === 'open' || this.state === 'connecting') return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.setState('connecting');
    let socket: WebSocket;
    try {
      socket = new WebSocket(GATEWAY_URL);
    } catch {
      this.setState('closed');
      this.scheduleReconnect();
      return;
    }
    this.ws = socket;

    socket.onopen = () => {
      if (this.ws !== socket) return;
      this.attempt = 0;
      this.setState('open');
      void this.afterOpen();
    };
    socket.onmessage = (ev: WebSocketMessageEvent) => {
      this.handleMessage(typeof ev.data === 'string' ? ev.data : String(ev.data));
    };
    socket.onerror = () => {
      // onclose 에서 처리
    };
    socket.onclose = () => {
      if (this.ws !== socket) return;
      this.ws = null;
      this.resuming = false;
      this.setState('closed');
      // 응답을 기다리던 요청은 실패 처리 (재전송 시 중복 적립 위험 방지)
      this.pending.forEach((p, id) => {
        clearTimeout(p.timer);
        p.reject(new ApiError('UNAVAILABLE', '서버 연결이 끊어졌어요.'));
        this.pending.delete(id);
      });
      this.scheduleReconnect();
    };
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.ws?.close();
  }

  private scheduleReconnect() {
    if (!this.shouldReconnect || this.reconnectTimer) return;
    const base = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)];
    const delay = base + Math.floor(Math.random() * 300);
    this.attempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  /** 연결 직후: 저장된 토큰으로 auth.resume, 이후 대기열 전송 */
  private async afterOpen() {
    const token = await this.loadToken();
    if (token) {
      this.resuming = true;
      try {
        await this.sendNow('auth.resume', { token });
      } catch (e) {
        if (e instanceof ApiError && e.code === 'UNAUTHENTICATED') {
          await this.setToken(null);
          this.authLostListeners.forEach((l) => l());
        }
      } finally {
        this.resuming = false;
      }
    }
    this.flushQueue();
  }

  private flushQueue() {
    if (this.state !== 'open' || !this.ws || this.resuming) return;
    const items = this.queue;
    this.queue = [];
    for (const q of items) {
      if (this.token) q.msg.token = this.token;
      this.ws.send(JSON.stringify(q.msg));
    }
  }

  private handleMessage(raw: string) {
    let msg: unknown;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    const m = msg as Partial<WireResponse> & Partial<WirePush>;
    if (typeof m.event === 'string') {
      const set = this.pushListeners.get(m.event);
      set?.forEach((l) => l(m.data));
      return;
    }
    if (typeof m.id === 'string') {
      const p = this.pending.get(m.id);
      if (!p) return;
      clearTimeout(p.timer);
      this.pending.delete(m.id);
      const r = msg as WireResponse;
      if (r.ok) p.resolve(r.data);
      else p.reject(new ApiError(r.error?.code ?? 'INTERNAL', r.error?.message ?? '알 수 없는 오류가 발생했어요.'));
    }
  }

  private register(id: string): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.queue = this.queue.filter((q) => q.msg.id !== id);
        reject(new ApiError('TIMEOUT', '서버 응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.'));
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(id, { resolve, reject, timer });
    });
  }

  private nextId(): string {
    this.seq += 1;
    return `m${this.seq}`;
  }

  /** 대기열을 거치지 않고 즉시 전송 (auth.resume 전용) */
  private sendNow(action: string, payload: unknown): Promise<unknown> {
    const id = this.nextId();
    const promise = this.register(id);
    this.ws?.send(JSON.stringify({ id, action, payload } satisfies WireRequest));
    return promise;
  }

  /** 요청 보내기. 연결 중이면 대기열에 넣었다가 연결되면 전송 */
  async request<A extends Action>(action: A, payload: Req<A>): Promise<Res<A>> {
    await this.loadToken();
    const id = this.nextId();
    const msg: WireRequest = { id, action, payload };
    if (this.token) msg.token = this.token;
    const promise = this.register(id);
    if (this.state === 'open' && this.ws && !this.resuming) {
      this.ws.send(JSON.stringify(msg));
    } else {
      this.queue.push({ msg });
      if (this.state === 'idle' || this.state === 'closed') {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        this.connect();
      }
    }
    const data = (await promise) as Res<A>;
    if ((action === 'auth.login' || action === 'auth.signup') && data && typeof data === 'object') {
      const t = (data as { token?: string }).token;
      if (t) await this.setToken(t);
    }
    return data;
  }

  on<E extends keyof PushEventMap>(event: E, listener: Listener<PushEventMap[E]>): () => void {
    let set = this.pushListeners.get(event);
    if (!set) {
      set = new Set();
      this.pushListeners.set(event, set);
    }
    set.add(listener as Listener<unknown>);
    return () => set?.delete(listener as Listener<unknown>);
  }

  async logout(): Promise<void> {
    await this.setToken(null);
    // 연결에 묶인 로그인 상태를 끊기 위해 재연결
    this.ws?.close();
  }
}

export const api = new GatewayClient();

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return '알 수 없는 오류가 발생했어요.';
}
