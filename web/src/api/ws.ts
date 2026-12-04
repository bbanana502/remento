import type { Action, ApiErrorBody, PushMessage, Req, Res, ResponseMessage } from "./types";

const TOKEN_KEY = "remento.token";
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_BACKOFF_MS = 15_000;

export type ConnState = "connecting" | "open" | "closed";

export class ApiError extends Error {
  code: string;
  constructor(body: ApiErrorBody) {
    super(body.message || body.code);
    this.code = body.code;
  }
}

function loadToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* 저장소를 못 쓰는 환경이면 메모리에만 둔다 */
  }
}

interface Pending {
  resolve: (data: unknown) => void;
  reject: (err: ApiError) => void;
  timer: ReturnType<typeof setTimeout>;
  raw: string;
  sent: boolean;
  action: string;
  withToken: boolean;
}

type EventHandler = (data: unknown) => void;
type StateHandler = (state: ConnState) => void;

export class WsClient {
  private url: string;
  private ws: WebSocket | null = null;
  private seq = 0;
  private pending = new Map<string, Pending>();
  private queue: string[] = []; // 연결 전에 들어온 요청 id
  private eventHandlers = new Map<string, Set<EventHandler>>();
  private stateHandlers = new Set<StateHandler>();
  private retry = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private token: string | null = loadToken();
  state: ConnState = "closed";

  constructor(url: string) {
    this.url = url;
    this.connect();
  }

  // ---------- 토큰 ----------
  getToken() {
    return this.token;
  }
  setToken(token: string | null) {
    this.token = token;
    saveToken(token);
  }

  // ---------- 연결 ----------
  private setState(s: ConnState) {
    if (this.state === s) return;
    this.state = s;
    this.stateHandlers.forEach((h) => h(s));
  }

  private connect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.setState("connecting");
    let ws: WebSocket;
    try {
      ws = new WebSocket(this.url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      this.retry = 0;
      this.setState("open");
      // 재연결 시 이 연결을 다시 로그인 상태로 묶는다 (요청마다 token 도 같이 보낸다)
      if (this.token) {
        this.request("auth.resume", { token: this.token }).catch((e: ApiError) => {
          if (e.code === "UNAUTHENTICATED") this.emit("auth.expired", null);
        });
      }
      this.flush();
    };

    ws.onmessage = (ev) => this.handleMessage(ev.data);

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      // 이미 보냈지만 응답을 못 받은 요청은 실패 처리 (중복 실행 방지를 위해 재전송하지 않음)
      this.pending.forEach((p, id) => {
        if (p.sent) {
          clearTimeout(p.timer);
          this.pending.delete(id);
          p.reject(new ApiError({ code: "DISCONNECTED", message: "서버와 연결이 끊어졌어요." }));
        }
      });
      this.setState("closed");
      this.scheduleReconnect();
    };

    ws.onerror = () => {
      /* onclose 에서 처리 */
    };
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const base = Math.min(MAX_BACKOFF_MS, 500 * 2 ** this.retry);
    const delay = base + Math.random() * 400;
    this.retry += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  /** 로그아웃 시: 서버 쪽 연결에 묶인 로그인 상태를 끊기 위해 새 연결을 연다 */
  restart() {
    const old = this.ws;
    this.ws = null;
    if (old) {
      old.onclose = null;
      old.close();
    }
    this.pending.forEach((p, id) => {
      if (p.sent) {
        clearTimeout(p.timer);
        this.pending.delete(id);
        p.reject(new ApiError({ code: "DISCONNECTED", message: "연결을 다시 시작했어요." }));
      }
    });
    this.retry = 0;
    this.connect();
  }

  /** 즉시 재연결 시도 (재시도 버튼용) */
  reconnectNow() {
    if (this.state === "open") return;
    this.retry = 0;
    this.connect();
  }

  private flush() {
    const ids = this.queue;
    this.queue = [];
    ids.forEach((id) => {
      const p = this.pending.get(id);
      if (p && !p.sent) this.sendRaw(id, p);
    });
  }

  private sendRaw(id: string, p: Pending) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(p.raw);
      p.sent = true;
    } else {
      this.queue.push(id);
    }
  }

  private handleMessage(raw: unknown) {
    if (typeof raw !== "string") return;
    let msg: ResponseMessage | PushMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if ("event" in msg && msg.event) {
      this.emit(msg.event, msg.data);
      return;
    }
    const res = msg as ResponseMessage;
    const p = this.pending.get(res.id);
    if (!p) return;
    clearTimeout(p.timer);
    this.pending.delete(res.id);
    if (res.ok) p.resolve(res.data);
    else {
      const err = new ApiError(res.error ?? { code: "UNKNOWN", message: "알 수 없는 오류가 발생했어요." });
      // 저장된 토큰이 더 이상 유효하지 않으면 로그인 화면으로 돌려보낸다
      if (err.code === "UNAUTHENTICATED" && p.withToken && !p.action.startsWith("auth.")) this.emit("auth.expired", null);
      p.reject(err);
    }
  }

  // ---------- 요청 ----------
  request<A extends Action>(action: A, payload: Req<A>): Promise<Res<A>> {
    const id = `c${++this.seq}`;
    const body: Record<string, unknown> = { id, action, payload };
    if (this.token) body.token = this.token;
    const raw = JSON.stringify(body);

    return new Promise<Res<A>>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.queue = this.queue.filter((q) => q !== id);
        reject(new ApiError({ code: "TIMEOUT", message: "응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요." }));
      }, REQUEST_TIMEOUT_MS);
      const p: Pending = { resolve: resolve as (d: unknown) => void, reject, timer, raw, sent: false, action, withToken: !!this.token };
      this.pending.set(id, p);
      this.sendRaw(id, p);
    });
  }

  // ---------- 이벤트 ----------
  on(event: string, handler: EventHandler): () => void {
    let set = this.eventHandlers.get(event);
    if (!set) {
      set = new Set();
      this.eventHandlers.set(event, set);
    }
    set.add(handler);
    return () => set!.delete(handler);
  }

  private emit(event: string, data: unknown) {
    this.eventHandlers.get(event)?.forEach((h) => h(data));
  }

  onState(handler: StateHandler): () => void {
    this.stateHandlers.add(handler);
    return () => this.stateHandlers.delete(handler);
  }
}

const url: string = import.meta.env.VITE_GATEWAY_WS ?? "ws://localhost:8000/ws";

export const api = new WsClient(url);
