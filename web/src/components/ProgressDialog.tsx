import { useState } from "react";
import { Save } from "lucide-react";
import type { LibraryEntry } from "../api/types";
import { api, ApiError } from "../api/ws";
import { useApp } from "../lib/app";
import { Modal, Spinner } from "./ui";

interface Props {
  entry: LibraryEntry;
  initialPosition?: number;
  onClose: () => void;
  onSaved?: (entry: LibraryEntry) => void;
}

export function ProgressDialog({ entry, initialPosition, onClose, onSaved }: Props) {
  const { toast } = useApp();
  const total = entry.item.totalUnits;
  const [position, setPosition] = useState(String(Math.min(initialPosition ?? entry.position, total || Infinity)));
  const [minutes, setMinutes] = useState(entry.item.format === "video" ? "50" : "30");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pos = Number(position);
    const min = Number(minutes);
    if (!Number.isFinite(pos) || pos < 0 || (total > 0 && pos > total)) {
      setError(`0 ~ ${total} 사이로 입력해 주세요.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const d = await api.request("library.progress", { entryId: entry.id, position: pos, minutes: Math.max(0, min || 0) });
      toast("감상 진행을 기록했어요");
      onSaved?.(d.entry);
      onClose();
    } catch (err) {
      setError((err as ApiError).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="감상 진행 기록" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <p className="muted small">
          {entry.item.title} · 현재 {entry.position}
          {entry.item.unitLabel} / 전체 {total}
          {entry.item.unitLabel}
        </p>
        <label className="field">
          <span>어디까지 봤나요? ({entry.item.unitLabel})</span>
          <input type="number" min={0} max={total || undefined} value={position} onChange={(e) => setPosition(e.target.value)} required />
        </label>
        {total > 0 && (
          <input
            type="range"
            min={0}
            max={total}
            value={Number(position) || 0}
            onChange={(e) => setPosition(e.target.value)}
            aria-label="감상 위치"
          />
        )}
        <label className="field">
          <span>이번에 감상한 시간 (분)</span>
          <input type="number" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={saving}>
          {saving ? <Spinner size={16} /> : <Save size={16} />} 저장하기
        </button>
      </form>
    </Modal>
  );
}
