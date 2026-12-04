import { useState } from "react";
import { LogIn, PlayCircle, UserPlus } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApp } from "../lib/app";
import { Logo, ConnectionDot } from "../components/Layout";
import { Spinner } from "../components/ui";

const DEMO = { email: "demo@remento.app", password: "remento1234" };

export default function LoginPage() {
  const { login } = useApp();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const doLogin = async (em: string, pw: string) => {
    setBusy(true);
    setError("");
    try {
      const d = await api.request("auth.login", { email: em, password: pw });
      login(d.token, d.user);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "login") return doLogin(email, password);
    if (password.length < 6) {
      setError("비밀번호는 6자 이상으로 정해 주세요.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const d = await api.request("auth.signup", { email, password, nickname: nickname.trim() });
      login(d.token, d.user);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  };

  const demo = () => {
    setMode("login");
    setEmail(DEMO.email);
    setPassword(DEMO.password);
    doLogin(DEMO.email, DEMO.password);
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <Logo />
        <p className="tagline">기억을 다시, 콘텐츠를 이어가요</p>
        <h1 className="auth-title">
          오랜만에 다시 봐도
          <br />
          어제 본 것처럼.
        </h1>
        <p className="muted">마지막으로 본 지점까지만, 스포일러 없이 AI가 줄거리와 인물 관계를 복기해 드려요.</p>
      </div>

      <div className="card auth-card">
        <div className="seg">
          <button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")} type="button">
            로그인
          </button>
          <button className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")} type="button">
            회원가입
          </button>
        </div>
        <form className="stack" onSubmit={submit}>
          <label className="field">
            <span>이메일</span>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
          </label>
          <label className="field">
            <span>비밀번호</span>
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {mode === "signup" && (
            <label className="field">
              <span>닉네임</span>
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} required maxLength={20} placeholder="예: 민지" />
            </label>
          )}
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? <Spinner size={16} /> : mode === "login" ? <LogIn size={16} /> : <UserPlus size={16} />}
            {mode === "login" ? "로그인" : "가입하고 시작하기"}
          </button>
        </form>
        <div className="divider">
          <span>또는</span>
        </div>
        <button className="btn btn-soft btn-block" onClick={demo} disabled={busy} type="button">
          <PlayCircle size={16} /> 데모 계정으로 시작
        </button>
        <p className="muted small center auth-conn">
          <ConnectionDot /> 게이트웨이 연결 상태
        </p>
      </div>
    </div>
  );
}
