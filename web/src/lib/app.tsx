import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, ApiError } from "../api/ws";
import type { PointsAwardedEvent, ShopItem, User } from "../api/types";
import { isHex, reasonLabel, shade } from "./format";

// ---------------- 토스트 ----------------
export interface Toast {
  id: number;
  text: string;
  kind: "points" | "info" | "error";
}

// ---------------- 상점 아이템 미리보기 색 (테마/테두리) ----------------
const PREVIEW_KEY = "remento.itemPreview";
const BUILTIN_PREVIEW: Record<string, string> = {
  "theme-forest": "#2F9E62",
  "theme-sunset": "#E8590C",
  "theme-night": "#8B7CF6",
  "theme-ocean": "#1C7ED6",
  "theme-rose": "#D6409F",
};

function loadPreviewMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(PREVIEW_KEY) || "{}");
  } catch {
    return {};
  }
}

const DEFAULT_PRIMARY = "#5B3FD6";

function applyTheme(themeId: string, previews: Record<string, string>) {
  const root = document.documentElement;
  let primary = DEFAULT_PRIMARY;
  let dark = false;
  if (themeId && themeId.startsWith("theme-")) {
    const p = previews[themeId] ?? BUILTIN_PREVIEW[themeId];
    if (p && isHex(p)) primary = p;
    dark = themeId.includes("night") || themeId.includes("dark");
  }
  root.style.setProperty("--primary", primary);
  root.style.setProperty("--primary-strong", shade(primary, -0.18));
  root.dataset.theme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", primary);
}

// ---------------- 컨텍스트 ----------------
type AuthStatus = "loading" | "authed" | "guest" | "offline";

interface AppCtx {
  status: AuthStatus;
  user: User | null;
  setUser: (u: User) => void;
  login: (token: string, user: User) => void;
  logout: () => void;
  retryAuth: () => void;
  toasts: Toast[];
  toast: (text: string, kind?: Toast["kind"]) => void;
  previews: Record<string, string>;
  rememberItems: (items: ShopItem[]) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(api.getToken() ? "loading" : "guest");
  const [user, setUserState] = useState<User | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>(loadPreviewMap);
  const toastSeq = useRef(0);

  const toast = useCallback((text: string, kind: Toast["kind"] = "info") => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const checkAuth = useCallback(() => {
    if (!api.getToken()) {
      setStatus("guest");
      return;
    }
    setStatus("loading");
    api
      .request("auth.me", {})
      .then((d) => {
        setUserState(d.user);
        setStatus("authed");
      })
      .catch((e: ApiError) => {
        if (e.code === "UNAUTHENTICATED" || e.code === "NOT_FOUND") {
          api.setToken(null);
          setStatus("guest");
        } else {
          setStatus("offline");
        }
      });
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // 서버 푸시: 포인트 적립 / 토큰 만료
  useEffect(() => {
    const off1 = api.on("points.awarded", (d) => {
      const ev = d as PointsAwardedEvent;
      toast(`+${ev.amount}P ${reasonLabel(ev.reason)}`, "points");
    });
    const off2 = api.on("auth.expired", () => {
      api.setToken(null);
      setUserState(null);
      setStatus("guest");
    });
    return () => {
      off1();
      off2();
    };
  }, [toast]);

  useEffect(() => {
    applyTheme(user?.theme ?? "", previews);
  }, [user?.theme, previews]);

  const login = useCallback((token: string, u: User) => {
    api.setToken(token);
    setUserState(u);
    setStatus("authed");
  }, []);

  const logout = useCallback(() => {
    api.setToken(null);
    api.restart();
    setUserState(null);
    setStatus("guest");
  }, []);

  const rememberItems = useCallback((items: ShopItem[]) => {
    setPreviews((prev) => {
      const next = { ...prev };
      items.forEach((it) => {
        if (it.preview) next[it.id] = it.preview;
      });
      try {
        localStorage.setItem(PREVIEW_KEY, JSON.stringify(next));
      } catch {
        /* 무시 */
      }
      return next;
    });
  }, []);

  const value = useMemo<AppCtx>(
    () => ({
      status,
      user,
      setUser: setUserState,
      login,
      logout,
      retryAuth: () => {
        api.reconnectNow();
        checkAuth();
      },
      toasts,
      toast,
      previews,
      rememberItems,
    }),
    [status, user, login, logout, checkAuth, toasts, toast, previews, rememberItems],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("AppProvider 가 필요해요");
  return c;
}

/** 테두리 아이템 id → 색 */
export function frameColor(frameId: string, previews: Record<string, string>): string | null {
  if (!frameId) return null;
  const p = previews[frameId];
  return p && isHex(p) ? p : "var(--primary)";
}
