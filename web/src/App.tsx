import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RotateCw, WifiOff } from "lucide-react";
import { useApp } from "./lib/app";
import { Layout, Logo, StandaloneToasts } from "./components/Layout";
import { Spinner } from "./components/ui";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import RecapPage from "./pages/RecapPage";
import LibraryPage from "./pages/LibraryPage";
import ReviewPage from "./pages/ReviewPage";
import DashboardPage from "./pages/DashboardPage";
import CptiPage from "./pages/CptiPage";
import RecommendPage from "./pages/RecommendPage";
import MyPage from "./pages/MyPage";

function Splash({ offline, onRetry }: { offline?: boolean; onRetry?: () => void }) {
  return (
    <div className="splash">
      <Logo />
      {offline ? (
        <>
          <WifiOff size={28} className="muted" />
          <p className="muted">서버에 연결할 수 없어요.</p>
          <button className="btn btn-outline btn-sm" onClick={onRetry}>
            <RotateCw size={14} /> 다시 시도
          </button>
        </>
      ) : (
        <Spinner size={24} />
      )}
    </div>
  );
}

export default function App() {
  const { status, retryAuth } = useApp();
  const loc = useLocation();

  if (status === "loading") return <Splash />;
  if (status === "offline") return <Splash offline onRetry={retryAuth} />;

  if (status === "guest") {
    return (
      <>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/login" replace state={{ from: loc.pathname }} />} />
        </Routes>
        <StandaloneToasts />
      </>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="recap/:entryId" element={<RecapPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="review/new" element={<ReviewPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="cpti" element={<CptiPage />} />
        <Route path="recommend" element={<RecommendPage />} />
        <Route path="my" element={<MyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
