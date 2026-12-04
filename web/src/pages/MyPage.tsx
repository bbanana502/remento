import { useEffect, useState } from "react";
import { Award, Check, LogOut, Palette, Pencil, CircleDashed, Lock } from "lucide-react";
import { api, ApiError } from "../api/ws";
import { useApi } from "../api/hooks";
import type { ShopItem } from "../api/types";
import { themeAccent, useApp } from "../lib/app";
import { Avatar, Chip, ErrorState, Modal, PageHeader, Skeleton, Spinner } from "../components/ui";
import { formatDate, isHex, mute, reasonLabel } from "../lib/format";

const KIND_LABEL: Record<ShopItem["kind"], string> = { frame: "테두리", theme: "테마", badge: "배지" };
const KIND_ICON = { frame: CircleDashed, theme: Palette, badge: Award };

export default function MyPage() {
  const { user, setUser, logout, toast, rememberItems } = useApp();
  const points = useApi("points.get", {});
  const shop = useApi("shop.list", {});
  const [kind, setKind] = useState<ShopItem["kind"] | "all">("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (shop.data) rememberItems(shop.data.items);
  }, [shop.data, rememberItems]);

  if (!user) return null;

  const items = shop.data?.items ?? [];
  const balance = shop.data?.balance ?? points.data?.balance ?? 0;
  const badgeItem = items.find((i) => i.id === user.badge);

  const purchase = async (it: ShopItem) => {
    setBusy(it.id);
    try {
      const d = await api.request("shop.purchase", { itemId: it.id });
      toast(d.message || (d.ok ? `'${it.name}'을(를) 구매했어요` : "구매하지 못했어요"), d.ok ? "info" : "error");
      shop.reload();
      points.reload();
    } catch (e) {
      toast((e as ApiError).message, "error");
    } finally {
      setBusy(null);
    }
  };

  const equip = async (it: ShopItem) => {
    setBusy(it.id);
    try {
      const d = await api.request("shop.equip", { itemId: it.id });
      setUser(d.user);
      shop.setData({ items: d.items, balance: d.balance });
      toast(`'${it.name}'을(를) 장착했어요`);
    } catch (e) {
      toast((e as ApiError).message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="마이"
        right={
          <button className="btn btn-outline btn-sm" onClick={logout}>
            <LogOut size={14} /> 로그아웃
          </button>
        }
      />
      <div className="my-layout">
        <div className="stack">
          <section className="card profile-card">
            <Avatar user={user} size={72} />
            <div className="grow">
              <div className="row gap-sm wrap">
                <h2>{user.nickname}</h2>
                {user.badge && (
                  <span className="badge-chip">
                    <Award size={12} strokeWidth={1.8} /> {badgeItem?.name ?? "배지"}
                  </span>
                )}
              </div>
              <p className="muted small">{user.email}</p>
              <p className="small">{user.bio || "아직 소개가 없어요."}</p>
              <p className="muted xsmall">가입일 {formatDate(user.createdAt)}</p>
            </div>
            <button className="icon-btn" onClick={() => setEditOpen(true)} aria-label="프로필 수정" title="프로필 수정">
              <Pencil size={16} />
            </button>
          </section>

          <section className="card points-card">
            <div className="row between">
              <div>
                <p className="small points-label">보유 포인트</p>
                <strong className="points-value">{balance.toLocaleString()}P</strong>
              </div>
              {points.data && <span className="small points-label">누적 적립 {points.data.earnedTotal.toLocaleString()}P</span>}
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">포인트 내역</h3>
            {points.loading && !points.data ? (
              <Skeleton h={80} />
            ) : points.error && !points.data ? (
              <ErrorState error={points.error} onRetry={points.reload} />
            ) : points.data && points.data.history.length > 0 ? (
              <ul className="tx-list">
                {points.data.history.slice(0, 15).map((tx, i) => (
                  <li key={i}>
                    <span>{reasonLabel(tx.reason)}</span>
                    <span className="muted xsmall">{formatDate(tx.createdAt)}</span>
                    <strong className={tx.amount >= 0 ? "plus" : "minus"}>
                      {tx.amount >= 0 ? "+" : ""}
                      {tx.amount}P
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">아직 포인트 내역이 없어요. 감상록을 쓰면 20P를 받아요.</p>
            )}
          </section>

          <section className="card account-card">
            <div className="grow">
              <strong className="small">계정</strong>
              <p className="muted xsmall">{user.email}</p>
            </div>
            <button className="btn btn-outline btn-sm" onClick={logout}>
              <LogOut size={14} /> 로그아웃
            </button>
          </section>
        </div>

        <section className="stack">
          <h2 className="section-title">포인트 상점</h2>
          <div className="chips">
            {(["all", "frame", "theme", "badge"] as const).map((k) => (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
                {k === "all" ? "전체" : KIND_LABEL[k]}
              </Chip>
            ))}
          </div>
          {shop.loading && !shop.data ? (
            <div className="shop-grid">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} h={170} r={12} />
              ))}
            </div>
          ) : shop.error && !shop.data ? (
            <ErrorState error={shop.error} onRetry={shop.reload} />
          ) : (
            <div className="shop-grid">
              {items
                .filter((i) => kind === "all" || i.kind === kind)
                .map((it) => {
                  const Icon = KIND_ICON[it.kind];
                  const color = (it.kind === "theme" ? themeAccent(it.id, it.preview) : isHex(it.preview) ? mute(it.preview, 0.4) : null) ?? "var(--primary)";
                  return (
                    <article key={it.id} className={`card shop-item ${it.equipped ? "equipped" : ""}`}>
                      <div className="shop-preview">
                        {it.kind === "frame" ? (
                          <span className="frame-demo" style={{ boxShadow: `0 0 0 2px var(--surface), 0 0 0 4px ${color}` }}>
                            {Array.from(user.nickname)[0]}
                          </span>
                        ) : it.kind === "theme" ? (
                          <span className="theme-swatch" style={{ background: color }} />
                        ) : (
                          <Icon size={22} strokeWidth={1.6} className="muted" />
                        )}
                      </div>
                      <span className="muted xsmall">{KIND_LABEL[it.kind]}</span>
                      <strong>{it.name}</strong>
                      <p className="muted xsmall clamp-2">{it.description}</p>
                      {it.equipped ? (
                        <button className="btn btn-outline btn-sm btn-block" disabled>
                          <Check size={14} /> 장착 중
                        </button>
                      ) : it.owned ? (
                        <button className="btn btn-outline btn-sm btn-block" disabled={busy === it.id} onClick={() => equip(it)}>
                          {busy === it.id ? <Spinner size={14} /> : null} 장착하기
                        </button>
                      ) : (
                        <button className={`btn btn-sm btn-block ${balance < it.price ? "btn-outline" : "btn-primary"}`} disabled={busy === it.id || balance < it.price} onClick={() => purchase(it)}>
                          {busy === it.id ? <Spinner size={14} /> : balance < it.price ? <Lock size={14} /> : null}
                          {it.price.toLocaleString()}P
                        </button>
                      )}
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      </div>

      {editOpen && <EditProfile onClose={() => setEditOpen(false)} />}
    </div>
  );
}

function EditProfile({ onClose }: { onClose: () => void }) {
  const { user, setUser, toast } = useApp();
  const [nickname, setNickname] = useState(user?.nickname ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setError("닉네임을 입력해 주세요.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const d = await api.request("profile.update", { nickname: nickname.trim(), bio: bio.trim() });
      setUser(d.user);
      toast("프로필을 저장했어요");
      onClose();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="프로필 수정" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>닉네임</span>
          <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} required />
        </label>
        <label className="field">
          <span>소개</span>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={120} placeholder="좋아하는 장르나 요즘 보는 작품을 적어 보세요" />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={saving}>
          {saving ? <Spinner size={16} /> : <Check size={16} />} 저장
        </button>
      </form>
    </Modal>
  );
}
