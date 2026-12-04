import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApp } from "../lib/app";
import { loadGoogleScript, type GoogleCredentialResponse } from "../lib/google";
import { ConnectionDot } from "../components/Layout";
import { Spinner } from "../components/ui";

const DEMO = { email: "demo@remento.app", password: "remento1234" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Mode = "login" | "signup";
type Field = "email" | "password" | "confirm" | "nickname";
type FieldErrors = Partial<Record<Field, string>>;

export default function LoginPage() {
  const { login } = useApp();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [nickname, setNickname] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState<"form" | "demo" | "google" | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const switchMode = (m: Mode) => {
    setMode(m);
    setError("");
    setFieldErrors({});
    setConfirm("");
  };

  const clearField = (f: Field) => setFieldErrors((fe) => (fe[f] ? { ...fe, [f]: undefined } : fe));

  const validate = (): FieldErrors => {
    const fe: FieldErrors = {};
    const em = email.trim();
    if (!em) fe.email = "이메일을 입력해 주세요.";
    else if (!EMAIL_RE.test(em)) fe.email = "이메일 형식을 확인해 주세요.";
    if (!password) fe.password = "비밀번호를 입력해 주세요.";
    if (mode === "signup") {
      const nn = nickname.trim();
      if (!nn) fe.nickname = "닉네임을 입력해 주세요.";
      else if (Array.from(nn).length > 20) fe.nickname = "닉네임은 20자 이하로 정해 주세요.";
      if (password && password.length < 8) fe.password = "비밀번호는 8자 이상이어야 해요.";
      if (!confirm) fe.confirm = "비밀번호를 한 번 더 입력해 주세요.";
      else if (confirm !== password) fe.confirm = "비밀번호가 일치하지 않아요.";
    }
    return fe;
  };

  const doLogin = async (em: string, pw: string, kind: "form" | "demo") => {
    setBusy(kind);
    setError("");
    try {
      const d = await api.request("auth.login", { email: em, password: pw });
      login(d.token, d.user);
    } catch (e) {
      setError((e as ApiError).message);
      setBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fe = validate();
    setFieldErrors(fe);
    if (Object.values(fe).some(Boolean)) return;
    if (mode === "login") return doLogin(email.trim(), password, "form");
    setBusy("form");
    setError("");
    try {
      const d = await api.request("auth.signup", { email: email.trim(), password, nickname: nickname.trim() });
      login(d.token, d.user);
    } catch (err) {
      setError((err as ApiError).message);
      setBusy(null);
    }
  };

  const demo = () => {
    switchMode("login");
    setEmail(DEMO.email);
    setPassword(DEMO.password);
    doLogin(DEMO.email, DEMO.password, "demo");
  };

  const onGoogleCredential = useCallback(
    async (res: GoogleCredentialResponse) => {
      if (!res.credential) return;
      setBusy("google");
      setError("");
      try {
        const d = await api.request("auth.google", { idToken: res.credential });
        login(d.token, d.user);
      } catch (e) {
        setError((e as ApiError).message);
        setBusy(null);
      }
    },
    [login],
  );

  const disabled = busy !== null;

  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <span className="logo">Remento</span>
        <div className="auth-brand-copy">
          <h1 className="auth-title">오랜만에 다시 봐도, 어제 본 것처럼.</h1>
          <p className="muted">마지막으로 본 지점까지만, 스포일러 없이 줄거리와 인물 관계를 정리해 드려요.</p>
        </div>
        <p className="auth-brand-foot muted xsmall">
          <ConnectionDot /> 서버 연결 상태
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-form-wrap">
          <div className="auth-tabs" role="tablist">
            <button role="tab" type="button" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")}>
              로그인
            </button>
            <button role="tab" type="button" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => switchMode("signup")}>
              회원가입
            </button>
          </div>

          <form className="auth-form" onSubmit={submit} noValidate>
            {mode === "signup" && (
              <TextField
                label="닉네임"
                value={nickname}
                onChange={(v) => {
                  setNickname(v);
                  clearField("nickname");
                }}
                error={fieldErrors.nickname}
                placeholder="예: 민지"
                autoComplete="nickname"
                maxLength={20}
              />
            )}
            <TextField
              label="이메일"
              type="email"
              value={email}
              onChange={(v) => {
                setEmail(v);
                clearField("email");
              }}
              error={fieldErrors.email}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <PasswordField
              label="비밀번호"
              value={password}
              onChange={(v) => {
                setPassword(v);
                clearField("password");
              }}
              error={fieldErrors.password}
              show={showPw}
              onToggle={() => setShowPw((s) => !s)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              hint={mode === "signup" ? "8자 이상" : undefined}
            />
            {mode === "signup" && (
              <PasswordField
                label="비밀번호 확인"
                value={confirm}
                onChange={(v) => {
                  setConfirm(v);
                  clearField("confirm");
                }}
                error={fieldErrors.confirm}
                show={showPw}
                onToggle={() => setShowPw((s) => !s)}
                autoComplete="new-password"
              />
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button className="btn btn-primary btn-block btn-lg" disabled={disabled}>
              {busy === "form" && <Spinner size={16} />}
              {mode === "login" ? "로그인" : "가입하기"}
            </button>
          </form>

          <GoogleSection onCredential={onGoogleCredential} busy={busy === "google"} />

          <p className="auth-foot">
            {mode === "login" ? (
              <>
                계정이 없나요?{" "}
                <button type="button" className="text-link" onClick={() => switchMode("signup")}>
                  회원가입
                </button>
              </>
            ) : (
              <>
                이미 계정이 있나요?{" "}
                <button type="button" className="text-link" onClick={() => switchMode("login")}>
                  로그인
                </button>
              </>
            )}
          </p>
          <p className="auth-foot">
            <button type="button" className="text-link muted-link" onClick={demo} disabled={disabled}>
              {busy === "demo" && <Spinner size={12} />} 데모 계정으로 둘러보기
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

// ---------------- 입력 필드 ----------------
function TextField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
}) {
  return (
    <label className={`field ${props.error ? "has-error" : ""}`}>
      <span className="field-label">{props.label}</span>
      <input
        type={props.type ?? "text"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        maxLength={props.maxLength}
        aria-invalid={!!props.error}
      />
      {props.error && <span className="field-error">{props.error}</span>}
    </label>
  );
}

function PasswordField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  show: boolean;
  onToggle: () => void;
  autoComplete: string;
  hint?: string;
}) {
  return (
    <label className={`field ${props.error ? "has-error" : ""}`}>
      <span className="field-label">
        {props.label}
        {props.hint && <span className="field-hint">{props.hint}</span>}
      </span>
      <span className="input-wrap">
        <input
          type={props.show ? "text" : "password"}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          autoComplete={props.autoComplete}
          aria-invalid={!!props.error}
        />
        <button
          type="button"
          className="input-action"
          onClick={(e) => {
            e.preventDefault();
            props.onToggle();
          }}
          aria-label={props.show ? "비밀번호 숨기기" : "비밀번호 보기"}
          title={props.show ? "숨기기" : "보기"}
        >
          {props.show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
      {props.error && <span className="field-error">{props.error}</span>}
    </label>
  );
}

// ---------------- Google 로그인 ----------------
let initializedClientId = "";
let credentialHandler: ((res: GoogleCredentialResponse) => void) | null = null;

function GoogleSection({ onCredential, busy }: { onCredential: (res: GoogleCredentialResponse) => void; busy: boolean }) {
  const [clientId, setClientId] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);

  // 최신 콜백을 전역 핸들러로 연결 (GIS initialize 는 한 번만 호출)
  useEffect(() => {
    credentialHandler = onCredential;
    return () => {
      if (credentialHandler === onCredential) credentialHandler = null;
    };
  }, [onCredential]);

  useEffect(() => {
    let alive = true;
    api
      .request("auth.config", {})
      .then((d) => {
        if (alive) setClientId((d.googleClientId || "").trim());
      })
      .catch(() => {
        /* 서버가 지원하지 않거나 연결 실패 → Google 버튼을 숨긴다 */
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    loadGoogleScript()
      .then(() => {
        const gid = window.google?.accounts?.id;
        const box = boxRef.current;
        if (!alive || !gid || !box) return;
        if (initializedClientId !== clientId) {
          gid.initialize({
            client_id: clientId,
            callback: (res) => credentialHandler?.(res),
            cancel_on_tap_outside: true,
          });
          initializedClientId = clientId;
        }
        const width = Math.max(200, Math.min(400, Math.round(box.getBoundingClientRect().width)));
        box.innerHTML = "";
        gid.renderButton(box, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", logo_alignment: "center", locale: "ko", width });
      })
      .catch(() => {
        if (alive) setClientId("");
      });
    return () => {
      alive = false;
    };
  }, [clientId]);

  if (!clientId) return null;

  return (
    <div className="google-section">
      <div className="divider">
        <span>또는</span>
      </div>
      <div className={`google-btn ${busy ? "dim" : ""}`} ref={boxRef} aria-label="Google로 계속하기" />
      {busy && (
        <p className="muted xsmall center">
          <Spinner size={12} /> Google 계정을 확인하고 있어요
        </p>
      )}
    </div>
  );
}
