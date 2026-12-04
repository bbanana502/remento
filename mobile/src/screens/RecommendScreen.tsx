import React, { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Plus, Sparkles } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { api, errorMessage } from '../api/ws';
import type { ContentType, Recommendation } from '../api/types';
import { Button, Card, Chip, Cover, Empty, ErrorView, Loading, Tag } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { colors, radius, spacing, typeLabel } from '../theme';

const FILTERS: { key: ContentType | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'movie', label: '영화' },
  { key: 'drama', label: '드라마' },
  { key: 'webtoon', label: '웹툰' },
  { key: 'book', label: '도서' },
];

export default function RecommendScreen() {
  const [type, setType] = useState<ContentType | 'all'>('all');
  const { data, loading, error, reload } = useApi(
    'recommend.list',
    type === 'all' ? { limit: 20 } : { type, limit: 20 },
    [type],
  );
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState<number | null>(null);
  const toast = useToast();

  const add = async (rec: Recommendation) => {
    setAdding(rec.item.id);
    try {
      await api.request('library.add', { catalogId: rec.item.id });
      setAdded((s) => new Set(s).add(rec.item.id));
      toast.show('서재에 담았어요', rec.item.title);
    } catch (e) {
      toast.show('담지 못했어요', errorMessage(e));
    } finally {
      setAdding(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.filters}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} active={type === f.key} onPress={() => setType(f.key)} />
          ))}
        </ScrollView>
      </View>
      {!data && loading ? (
        <Loading />
      ) : !data ? (
        <ErrorView message={error ?? ''} onRetry={reload} />
      ) : (
        <FlatList
          data={data.items}
          keyExtractor={(r) => String(r.item.id)}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: 4 }}
          refreshing={loading}
          onRefresh={reload}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
          ListHeaderComponent={
            <Card tint style={{ marginBottom: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={16} color={colors.brand} />
                <Text style={st.headTitle}>
                  {data.cptiCode ? `${data.cptiCode} 유형` : '나의 취향'} 맞춤 추천
                </Text>
              </View>
              {data.topGenres.length > 0 ? (
                <Text style={st.headSub}>자주 본 장르: {data.topGenres.join(', ')}</Text>
              ) : null}
            </Card>
          }
          ListEmptyComponent={<Empty title="추천할 작품이 없어요" desc="다른 유형을 골라 보거나 감상 기록을 더 남겨 주세요." />}
          renderItem={({ item: rec }) => {
            const isAdded = added.has(rec.item.id);
            return (
              <Card>
                <View style={{ flexDirection: 'row' }}>
                  <Cover title={rec.item.title} color={rec.item.coverColor} width={64} height={88} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <Text style={st.title} numberOfLines={2}>{rec.item.title}</Text>
                      <View style={st.score}>
                        <Text style={st.scoreText}>{Math.round(rec.score <= 1 ? rec.score * 100 : rec.score)}점</Text>
                      </View>
                    </View>
                    <Text style={st.meta} numberOfLines={1}>
                      {typeLabel(rec.item.type)} · {rec.item.year} · {rec.item.creator}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                      {rec.item.genres.slice(0, 3).map((g) => (
                        <Tag key={g} label={g} />
                      ))}
                    </View>
                  </View>
                </View>
                {rec.reason ? (
                  <View style={st.reason}>
                    <Text style={st.reasonText}>{rec.reason}</Text>
                  </View>
                ) : null}
                {rec.item.synopsis ? (
                  <Text style={st.synopsis} numberOfLines={3}>
                    {rec.item.synopsis}
                  </Text>
                ) : null}
                <Button
                  small
                  title={isAdded ? '서재에 담음' : '서재에 담기'}
                  variant={isAdded ? 'soft' : 'primary'}
                  disabled={isAdded}
                  loading={adding === rec.item.id}
                  icon={isAdded ? <Check size={14} color={colors.brand} /> : <Plus size={14} color="#fff" />}
                  onPress={() => add(rec)}
                  style={{ marginTop: spacing.md }}
                />
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  filters: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  headTitle: { fontSize: 15, fontWeight: '800', color: colors.brand },
  headSub: { fontSize: 12, color: colors.textSub, marginTop: 4 },
  title: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text, marginRight: 8 },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 3 },
  score: { backgroundColor: colors.brand, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  scoreText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  reason: { marginTop: spacing.md, backgroundColor: colors.lavender, borderRadius: radius.sm, padding: 10 },
  reasonText: { fontSize: 12, color: colors.brand, lineHeight: 18, fontWeight: '600' },
  synopsis: { fontSize: 13, color: colors.textSub, marginTop: 8, lineHeight: 19 },
});
