import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, PenLine, Plus, Search, Sparkles, X } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { useRefreshOnFocus } from '../api/useRefreshOnFocus';
import { api, errorMessage } from '../api/ws';
import type { CatalogItem, ContentType, EntryStatus, LibraryEntry } from '../api/types';
import { Button, Card, Chip, Cover, Empty, ErrorView, Loading, ProgressBar, Tag } from '../components/ui';
import { ProgressModal } from '../components/ProgressModal';
import { colors, radius, spacing, typeLabel } from '../theme';
import type { TabScreenProps } from '../navigation/types';

const STATUS_LABEL: Record<EntryStatus, string> = { watching: '감상 중', paused: '쉬는 중', done: '완료' };
const STATUS_FILTERS: { key: EntryStatus | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'watching', label: '감상 중' },
  { key: 'paused', label: '쉬는 중' },
  { key: 'done', label: '완료' },
];
const TYPE_FILTERS: { key: ContentType | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'movie', label: '영화' },
  { key: 'drama', label: '드라마' },
  { key: 'webtoon', label: '웹툰' },
  { key: 'book', label: '도서' },
];

export default function LibraryScreen({ navigation }: TabScreenProps<'Library'>) {
  const { data, loading, error, reload, setData } = useApi('library.list', {});
  const [filter, setFilter] = useState<EntryStatus | 'all'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [progressEntry, setProgressEntry] = useState<LibraryEntry | null>(null);
  useRefreshOnFocus(reload);

  const entries = data?.entries ?? [];
  const filtered = filter === 'all' ? entries : entries.filter((e) => e.status === filter);
  const ownedIds = useMemo(() => new Set(entries.map((e) => e.item.id)), [entries]);

  const upsert = (entry: LibraryEntry) =>
    setData((prev) => {
      const list = prev?.entries ?? [];
      const others = list.filter((e) => e.id !== entry.id);
      return { entries: [entry, ...others] };
    });

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <View style={st.header}>
        <Text style={st.title}>나의 기록</Text>
        <Button
          small
          title={searchOpen ? '닫기' : '작품 추가'}
          variant={searchOpen ? 'soft' : 'primary'}
          icon={searchOpen ? <X size={16} color={colors.brand} /> : <Plus size={16} color="#fff" />}
          onPress={() => setSearchOpen((v) => !v)}
        />
      </View>

      {searchOpen ? (
        <CatalogSearch
          ownedIds={ownedIds}
          onAdded={(e) => {
            upsert(e);
          }}
        />
      ) : null}

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.filters}>
          {STATUS_FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={`${f.label}${f.key === 'all' ? ` ${entries.length}` : ` ${entries.filter((e) => e.status === f.key).length}`}`}
              active={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </ScrollView>
      </View>

      {!data && loading ? (
        <Loading />
      ) : !data ? (
        <ErrorView message={error ?? ''} onRetry={reload} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: 4 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.brand} />}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          ListEmptyComponent={
            <Empty title="기록이 비어 있어요" desc="'작품 추가'로 감상 중인 작품을 서재에 담아 보세요." />
          }
          renderItem={({ item: e }) => (
            <EntryCard
              entry={e}
              onProgress={() => setProgressEntry(e)}
              onRecap={() => navigation.navigate('Recap', { entryId: e.id, title: e.item.title })}
              onReview={() => navigation.navigate('ReviewWrite', { entryId: e.id })}
            />
          )}
        />
      )}

      <ProgressModal
        visible={!!progressEntry}
        entry={progressEntry}
        onClose={() => setProgressEntry(null)}
        onSaved={upsert}
      />
    </SafeAreaView>
  );
}

function EntryCard({
  entry,
  onProgress,
  onRecap,
  onReview,
}: {
  entry: LibraryEntry;
  onProgress: () => void;
  onRecap: () => void;
  onReview: () => void;
}) {
  const { item } = entry;
  const pct = item.totalUnits ? entry.position / item.totalUnits : 0;
  return (
    <Card>
      <View style={{ flexDirection: 'row' }}>
        <Cover title={item.title} color={item.coverColor} width={56} height={76} />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={st.eTitle} numberOfLines={1}>{item.title}</Text>
            <Tag
              label={STATUS_LABEL[entry.status]}
              style={entry.status === 'done' ? { backgroundColor: '#E5F5EC' } : entry.status === 'paused' ? { backgroundColor: '#FFF3E0' } : undefined}
              textStyle={entry.status === 'done' ? { color: colors.success } : entry.status === 'paused' ? { color: colors.warning } : undefined}
            />
          </View>
          <Text style={st.eMeta} numberOfLines={1}>
            {typeLabel(item.type)} · {item.genres.slice(0, 2).join(', ')} · {item.creator}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <ProgressBar value={pct} style={{ flex: 1 }} />
            <Text style={st.ePos}>
              {entry.position}/{item.totalUnits}
              {item.unitLabel}
            </Text>
          </View>
          <Text style={st.eSub}>
            감상록 {entry.reviewCount}개 · {entry.daysSinceLast === 0 ? '오늘' : `${entry.daysSinceLast}일 전`} 활동
          </Text>
        </View>
      </View>
      <View style={st.actions}>
        <Button small variant="outline" title="진행 기록" onPress={onProgress} style={{ flex: 1 }} />
        <Button
          small
          variant="soft"
          title="감상록"
          onPress={onReview}
          icon={<PenLine size={14} color={colors.brand} />}
          style={{ flex: 1 }}
        />
        <Button
          small
          title="AI 복기"
          onPress={onRecap}
          disabled={entry.position === 0}
          icon={<Sparkles size={14} color="#fff" />}
          style={{ flex: 1 }}
        />
      </View>
    </Card>
  );
}

function CatalogSearch({ ownedIds, onAdded }: { ownedIds: Set<number>; onAdded: (e: LibraryEntry) => void }) {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<ContentType | 'all'>('all');
  const [items, setItems] = useState<CatalogItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const reqSeq = useRef(0);

  const run = async (q: string, t: ContentType | 'all') => {
    const seq = ++reqSeq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api.request('catalog.search', t === 'all' ? { query: q } : { query: q, type: t });
      if (seq === reqSeq.current) setItems(res.items);
    } catch (e) {
      if (seq === reqSeq.current) setError(errorMessage(e));
    } finally {
      if (seq === reqSeq.current) setLoading(false);
    }
  };

  React.useEffect(() => {
    void run('', 'all');
  }, []);

  const add = async (id: number) => {
    setAdding(id);
    setError(null);
    try {
      const res = await api.request('library.add', { catalogId: id });
      onAdded(res.entry);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setAdding(null);
    }
  };

  return (
    <View style={st.searchPanel}>
      <View style={st.searchBox}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => run(query, type)}
          placeholder="작품 제목, 작가로 검색"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          style={st.searchInput}
        />
        {loading ? <ActivityIndicator size="small" color={colors.brand} /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
        {TYPE_FILTERS.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            active={type === f.key}
            onPress={() => {
              setType(f.key);
              void run(query, f.key);
            }}
          />
        ))}
      </ScrollView>
      {error ? <Text style={st.error}>{error}</Text> : null}
      <ScrollView style={{ maxHeight: 260, marginTop: 8 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        {items && items.length === 0 ? <Text style={st.noResult}>검색 결과가 없어요.</Text> : null}
        {(items ?? []).map((it) => {
          const owned = ownedIds.has(it.id);
          return (
            <View key={it.id} style={st.resultRow}>
              <Cover title={it.title} color={it.coverColor} width={36} height={48} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={st.rTitle} numberOfLines={1}>{it.title}</Text>
                <Text style={st.rMeta} numberOfLines={1}>
                  {typeLabel(it.type)} · {it.year} · {it.totalUnits}
                  {it.unitLabel} · {it.genres.join(', ')}
                </Text>
              </View>
              {owned ? (
                <View style={st.owned}>
                  <Check size={14} color={colors.success} />
                  <Text style={st.ownedText}>담음</Text>
                </View>
              ) : (
                <Pressable style={st.addBtn} onPress={() => add(it.id)} disabled={adding !== null}>
                  {adding === it.id ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Plus size={16} color="#fff" />
                  )}
                </Pressable>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  filters: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  eTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text, marginRight: 8 },
  eMeta: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  ePos: { fontSize: 12, color: colors.textSub, fontWeight: '700' },
  eSub: { fontSize: 11, color: colors.textMuted, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 8, marginTop: spacing.md },
  searchPanel: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  error: { color: colors.danger, fontSize: 13, marginTop: 8 },
  noResult: { color: colors.textSub, fontSize: 13, paddingVertical: 12, textAlign: 'center' },
  resultRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  rTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  rMeta: { fontSize: 11, color: colors.textSub, marginTop: 2 },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  owned: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  ownedText: { fontSize: 12, color: colors.success, fontWeight: '700' },
});
