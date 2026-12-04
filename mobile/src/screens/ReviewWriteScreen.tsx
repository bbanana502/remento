import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Minus, Plus, Star, Trash2 } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { api, errorMessage } from '../api/ws';
import type { Character, Focus, Relation, RelationKind, Review, StoryEvent } from '../api/types';
import { RELATION_LABEL } from '../api/types';
import { Button, Card, Chip, Cover, Empty, ErrorView, Loading, SectionHeader, Tag } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { colors, radius, spacing, typeLabel } from '../theme';
import type { MainScreenProps } from '../navigation/types';

const KINDS: RelationKind[] = ['ally', 'rival', 'love', 'family', 'etc'];

const emptyChar = (): Character => ({ name: '', role: '', note: '' });
const emptyRel = (): Relation => ({ from: '', to: '', label: '', kind: 'ally' });

export default function ReviewWriteScreen({ route, navigation }: MainScreenProps<'ReviewWrite'>) {
  const lib = useApi('library.list', {});
  const toast = useToast();
  const [entryId, setEntryId] = useState<number | null>(route.params?.entryId ?? null);
  const [position, setPosition] = useState(0);
  const [characters, setCharacters] = useState<Character[]>([emptyChar()]);
  const [relations, setRelations] = useState<Relation[]>([]);
  const [events, setEvents] = useState<StoryEvent[]>([]);
  const [reviewText, setReviewText] = useState('');
  const [rating, setRating] = useState(4);
  const [focus, setFocus] = useState<Focus>('story');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [past, setPast] = useState<Review[] | null>(null);
  const [pastError, setPastError] = useState<string | null>(null);

  const entries = lib.data?.entries ?? [];
  const entry = entries.find((e) => e.id === entryId) ?? null;

  // 처음 진입 시 기본 작품 선택
  useEffect(() => {
    if (entryId === null && entries.length > 0) {
      setEntryId((entries.find((e) => e.status === 'watching') ?? entries[0]).id);
    }
  }, [entries, entryId]);

  useEffect(() => {
    if (entry) setPosition(entry.position);
  }, [entry?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadPast = useCallback(async () => {
    if (entryId === null) return;
    setPastError(null);
    try {
      const res = await api.request('review.list', { entryId, limit: 20 });
      setPast(res.reviews);
    } catch (e) {
      setPastError(errorMessage(e));
    }
  }, [entryId]);

  useEffect(() => {
    setPast(null);
    void loadPast();
  }, [loadPast]);

  const unit = entry?.item.unitLabel ?? '';
  const total = entry?.item.totalUnits ?? 0;
  const clamp = (n: number) => Math.max(0, total ? Math.min(total, n) : n);

  const submit = async () => {
    if (!entry) {
      setError('감상록을 쓸 작품을 골라 주세요.');
      return;
    }
    const chars = characters.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), role: c.role.trim(), note: c.note.trim() }));
    const rels = relations
      .filter((r) => r.from.trim() && r.to.trim())
      .map((r) => ({ ...r, from: r.from.trim(), to: r.to.trim(), label: r.label.trim() }));
    const evs = events.filter((e) => e.title.trim()).map((e) => ({ ...e, title: e.title.trim(), detail: e.detail.trim() }));
    if (!reviewText.trim() && chars.length === 0 && evs.length === 0) {
      setError('감상평이나 인물, 사건 중 하나는 적어 주세요.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.request('review.create', {
        entryId: entry.id,
        position,
        characters: chars,
        relations: rels,
        events: evs,
        reviewText: reviewText.trim(),
        rating,
        focus,
      });
      toast.show('감상록을 저장했어요', `${entry.item.title} · ${position}${unit}까지`);
      setCharacters([emptyChar()]);
      setRelations([]);
      setEvents([]);
      setReviewText('');
      void loadPast();
      void lib.reload();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!lib.data && lib.loading) return <Loading />;
  if (!lib.data) return <ErrorView message={lib.error ?? ''} onRetry={lib.reload} />;
  if (entries.length === 0) {
    return (
      <Empty title="서재가 비어 있어요" desc="먼저 기록 탭에서 작품을 추가해 주세요.">
        <Button title="기록 탭으로" onPress={() => navigation.navigate('Tabs', { screen: 'Library' })} style={{ marginTop: 16 }} />
      </Empty>
    );
  }

  const charNames = characters.map((c) => c.name.trim()).filter(Boolean);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {/* 작품 선택 */}
        <Text style={st.label}>작품</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {entries.map((e) => {
            const active = e.id === entryId;
            return (
              <Pressable key={e.id} onPress={() => setEntryId(e.id)} style={[st.entryPick, active && st.entryPickActive]}>
                <Cover title={e.item.title} color={e.item.coverColor} width={30} height={40} />
                <View style={{ marginLeft: 8, maxWidth: 110 }}>
                  <Text style={[st.entryPickTitle, active && { color: colors.brand }]} numberOfLines={1}>
                    {e.item.title}
                  </Text>
                  <Text style={st.entryPickSub}>
                    {typeLabel(e.item.type)} · {e.position}
                    {e.item.unitLabel}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 위치 */}
        <Text style={st.label}>어디까지 봤나요?</Text>
        <View style={st.stepper}>
          <Pressable style={st.stepBtn} onPress={() => setPosition((p) => clamp(p - 1))}>
            <Minus size={18} color={colors.brand} />
          </Pressable>
          <View style={st.posBox}>
            <TextInput
              value={String(position)}
              onChangeText={(t) => setPosition(clamp(parseInt(t.replace(/[^0-9]/g, ''), 10) || 0))}
              keyboardType="number-pad"
              style={st.posInput}
            />
            <Text style={st.posUnit}>
              {unit}
              {total ? ` / ${total}${unit}` : ''}
            </Text>
          </View>
          <Pressable style={st.stepBtn} onPress={() => setPosition((p) => clamp(p + 1))}>
            <Plus size={18} color={colors.brand} />
          </Pressable>
        </View>

        {/* 인물 */}
        <ListHeader title="등장인물" onAdd={() => setCharacters((l) => [...l, emptyChar()])} />
        {characters.map((c, i) => (
          <View key={i} style={st.rowCard}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[st.input, { flex: 1 }]}
                value={c.name}
                placeholder="이름"
                placeholderTextColor={colors.textMuted}
                onChangeText={(t) => setCharacters((l) => l.map((x, j) => (j === i ? { ...x, name: t } : x)))}
              />
              <TextInput
                style={[st.input, { flex: 1 }]}
                value={c.role}
                placeholder="역할 (예: 주인공)"
                placeholderTextColor={colors.textMuted}
                onChangeText={(t) => setCharacters((l) => l.map((x, j) => (j === i ? { ...x, role: t } : x)))}
              />
              <RemoveBtn onPress={() => setCharacters((l) => l.filter((_, j) => j !== i))} />
            </View>
            <TextInput
              style={[st.input, { marginTop: 8 }]}
              value={c.note}
              placeholder="메모 (성격, 비밀 등)"
              placeholderTextColor={colors.textMuted}
              onChangeText={(t) => setCharacters((l) => l.map((x, j) => (j === i ? { ...x, note: t } : x)))}
            />
          </View>
        ))}

        {/* 관계 */}
        <ListHeader title="인물 관계" onAdd={() => setRelations((l) => [...l, emptyRel()])} />
        {relations.length === 0 ? <Text style={st.hint}>인물 사이의 관계를 추가하면 AI 복기 관계도에 반영돼요.</Text> : null}
        {relations.map((r, i) => (
          <View key={i} style={st.rowCard}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                style={[st.input, { flex: 1 }]}
                value={r.from}
                placeholder="인물 A"
                placeholderTextColor={colors.textMuted}
                onChangeText={(t) => setRelations((l) => l.map((x, j) => (j === i ? { ...x, from: t } : x)))}
              />
              <Text style={{ color: colors.textMuted }}>-</Text>
              <TextInput
                style={[st.input, { flex: 1 }]}
                value={r.to}
                placeholder="인물 B"
                placeholderTextColor={colors.textMuted}
                onChangeText={(t) => setRelations((l) => l.map((x, j) => (j === i ? { ...x, to: t } : x)))}
              />
              <RemoveBtn onPress={() => setRelations((l) => l.filter((_, j) => j !== i))} />
            </View>
            {charNames.length > 0 && (!r.from || !r.to) ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                {charNames.map((n) => (
                  <Chip
                    key={n}
                    label={n}
                    style={{ paddingVertical: 4, paddingHorizontal: 10 }}
                    onPress={() =>
                      setRelations((l) =>
                        l.map((x, j) => (j === i ? (x.from ? { ...x, to: n } : { ...x, from: n }) : x)),
                      )
                    }
                  />
                ))}
              </ScrollView>
            ) : null}
            <TextInput
              style={[st.input, { marginTop: 8 }]}
              value={r.label}
              placeholder="관계 설명 (예: 신뢰, 과거 인연)"
              placeholderTextColor={colors.textMuted}
              onChangeText={(t) => setRelations((l) => l.map((x, j) => (j === i ? { ...x, label: t } : x)))}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, rowGap: 6 }}>
              {KINDS.map((k) => (
                <Chip
                  key={k}
                  label={RELATION_LABEL[k]}
                  active={r.kind === k}
                  style={{ paddingVertical: 5, paddingHorizontal: 12 }}
                  onPress={() => setRelations((l) => l.map((x, j) => (j === i ? { ...x, kind: k } : x)))}
                />
              ))}
            </View>
          </View>
        ))}

        {/* 사건 */}
        <ListHeader
          title="주요 사건"
          onAdd={() => setEvents((l) => [...l, { position, title: '', detail: '' }])}
        />
        {events.length === 0 ? <Text style={st.hint}>이번 감상에서 기억하고 싶은 사건을 남겨 보세요.</Text> : null}
        {events.map((ev, i) => (
          <View key={i} style={st.rowCard}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <View style={[st.input, st.evPos]}>
                <TextInput
                  value={String(ev.position)}
                  keyboardType="number-pad"
                  onChangeText={(t) =>
                    setEvents((l) => l.map((x, j) => (j === i ? { ...x, position: clamp(parseInt(t.replace(/[^0-9]/g, ''), 10) || 0) } : x)))
                  }
                  style={{ fontSize: 14, color: colors.text, padding: 0, minWidth: 24, textAlign: 'center' }}
                />
                <Text style={{ color: colors.textSub, fontSize: 13 }}>{unit}</Text>
              </View>
              <TextInput
                style={[st.input, { flex: 1 }]}
                value={ev.title}
                placeholder="사건 제목"
                placeholderTextColor={colors.textMuted}
                onChangeText={(t) => setEvents((l) => l.map((x, j) => (j === i ? { ...x, title: t } : x)))}
              />
              <RemoveBtn onPress={() => setEvents((l) => l.filter((_, j) => j !== i))} />
            </View>
            <TextInput
              style={[st.input, { marginTop: 8, height: 64, textAlignVertical: 'top', paddingTop: 10 }]}
              value={ev.detail}
              multiline
              placeholder="자세한 내용"
              placeholderTextColor={colors.textMuted}
              onChangeText={(t) => setEvents((l) => l.map((x, j) => (j === i ? { ...x, detail: t } : x)))}
            />
          </View>
        ))}

        {/* 감상평 */}
        <Text style={st.label}>감상평</Text>
        <TextInput
          style={[st.input, { height: 120, textAlignVertical: 'top', paddingTop: 12 }]}
          multiline
          value={reviewText}
          onChangeText={setReviewText}
          placeholder="이번 회차는 어땠나요? 느낀 점을 자유롭게 적어 주세요."
          placeholderTextColor={colors.textMuted}
        />

        <Text style={st.label}>평점</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)} hitSlop={4}>
              <Star size={30} color={colors.warning} fill={n <= rating ? colors.warning : 'transparent'} />
            </Pressable>
          ))}
        </View>

        <Text style={st.label}>어떤 점에 집중했나요?</Text>
        <View style={st.segment}>
          {(
            [
              { k: 'story', l: '스토리' },
              { k: 'visual', l: '연출 · 작화' },
            ] as { k: Focus; l: string }[]
          ).map((o) => (
            <Pressable key={o.k} style={[st.segItem, focus === o.k && st.segItemActive]} onPress={() => setFocus(o.k)}>
              <Text style={[st.segText, focus === o.k && st.segTextActive]}>{o.l}</Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={st.error}>{error}</Text> : null}
        <Button title="감상록 저장 (+20P)" onPress={submit} loading={saving} style={{ marginTop: spacing.xl }} />

        {/* 지난 감상록 */}
        <SectionHeader title={`지난 감상록${entry ? ` · ${entry.item.title}` : ''}`} />
        {pastError ? (
          <ErrorView message={pastError} onRetry={loadPast} />
        ) : past === null ? (
          <Loading />
        ) : past.length === 0 ? (
          <Card>
            <Empty title="아직 쓴 감상록이 없어요" />
          </Card>
        ) : (
          past.map((r) => (
            <Card key={r.id} style={{ marginBottom: spacing.md }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Tag label={`${r.position}${r.unitLabel}까지`} />
                <Text style={st.pastDate}>{r.createdAt.slice(0, 10).replace(/-/g, '.')}</Text>
              </View>
              {r.reviewText ? <Text style={st.pastText}>{r.reviewText}</Text> : null}
              <Text style={st.pastMeta}>
                평점 {r.rating} · {r.focus === 'story' ? '스토리' : '연출'} 중심 · 인물 {r.characters.length} · 관계{' '}
                {r.relations.length} · 사건 {r.events.length}
              </Text>
            </Card>
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ListHeader({ title, onAdd }: { title: string; onAdd: () => void }) {
  return (
    <View style={st.listHeader}>
      <Text style={[st.label, { marginTop: 0, marginBottom: 0 }]}>{title}</Text>
      <Pressable onPress={onAdd} style={st.addBtn} hitSlop={6}>
        <Plus size={14} color={colors.brand} />
        <Text style={st.addText}>추가</Text>
      </Pressable>
    </View>
  );
}

function RemoveBtn({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={st.removeBtn} hitSlop={6}>
      <Trash2 size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  label: { marginTop: spacing.xl, marginBottom: spacing.sm, fontSize: 14, fontWeight: '800', color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: 4 },
  entryPick: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingRight: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginRight: 8,
    backgroundColor: colors.bg,
  },
  entryPickActive: { borderColor: colors.brand, backgroundColor: colors.lavender },
  entryPickTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  entryPickSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posBox: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posInput: { fontSize: 18, fontWeight: '800', color: colors.text, minWidth: 36, textAlign: 'center', padding: 0 },
  posUnit: { fontSize: 13, color: colors.textSub },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.lavender,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  addText: { color: colors.brand, fontSize: 12, fontWeight: '700' },
  rowCard: {
    backgroundColor: colors.bgMuted,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  input: {
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
  },
  evPos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: 72, paddingHorizontal: 6 },
  removeBtn: { width: 32, height: 42, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.lavender, borderRadius: radius.md, padding: 4 },
  segItem: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segItemActive: { backgroundColor: '#fff' },
  segText: { fontSize: 14, color: colors.textSub, fontWeight: '600' },
  segTextActive: { color: colors.brand, fontWeight: '800' },
  error: { color: colors.danger, marginTop: spacing.md, fontSize: 13 },
  pastDate: { fontSize: 11, color: colors.textMuted },
  pastText: { fontSize: 14, color: colors.text, marginTop: 8, lineHeight: 21 },
  pastMeta: { fontSize: 11, color: colors.textMuted, marginTop: 8 },
});
