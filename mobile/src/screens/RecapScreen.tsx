import React, { useEffect, useLayoutEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Play, Sparkles } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { api } from '../api/ws';
import type { LibraryEntry, RecapReply } from '../api/types';
import { RELATION_LABEL } from '../api/types';
import { Button, Card, ErrorView, Loading, SectionHeader, Tag } from '../components/ui';
import { RelationMap } from '../components/RelationMap';
import { ProgressModal } from '../components/ProgressModal';
import { colors, radius, spacing } from '../theme';
import type { MainScreenProps } from '../navigation/types';

type TabKey = 'summary' | 'map' | 'timeline' | 'keywords';
const TABS: { key: TabKey; label: string }[] = [
  { key: 'summary', label: '요약' },
  { key: 'map', label: '인물 관계도' },
  { key: 'timeline', label: '사건 타임라인' },
  { key: 'keywords', label: '핵심 키워드' },
];

export default function RecapScreen({ route, navigation }: MainScreenProps<'Recap'>) {
  const { entryId, title } = route.params;
  const { data, loading, error, reload } = useApi('recap.get', { entryId }, [entryId]);
  const [tab, setTab] = useState<TabKey>('summary');
  const [entry, setEntry] = useState<LibraryEntry | null>(null);
  const [modal, setModal] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  const recap = data?.recap;

  useLayoutEffect(() => {
    const t = recap?.title ?? title;
    navigation.setOptions({
      title: t ? `AI 복기 - ${t}${recap ? ` (${recap.position}${recap.unitLabel}까지)` : ''}` : 'AI 복기',
    });
  }, [navigation, recap, title]);

  useEffect(() => {
    api
      .request('library.list', {})
      .then((r) => setEntry(r.entries.find((e) => e.id === entryId) ?? null))
      .catch(() => setEntry(null));
  }, [entryId]);

  if (!data && loading) return <Loading label="AI가 지난 내용을 정리하고 있어요" />;
  if (!recap) return <ErrorView message={error ?? ''} onRetry={reload} />;

  const unit = recap.unitLabel;
  const isLast = entry ? recap.nextPosition > entry.item.totalUnits && entry.item.totalUnits > 0 : false;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32 }}>
        {/* 스포일러 안내 */}
        <View style={st.notice}>
          <Sparkles size={20} color={colors.brand} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={st.noticeTitle}>
              스포일러 걱정 없이 {recap.position}
              {unit}까지의 내용을 요약했어요!
            </Text>
            <Text style={st.noticeSub}>{recap.spoilerNotice}</Text>
          </View>
        </View>

        {/* 탭 */}
        <View style={st.tabs}>
          {TABS.map((t) => (
            <Pressable key={t.key} style={st.tab} onPress={() => setTab(t.key)}>
              <Text style={[st.tabText, tab === t.key && st.tabTextActive]} numberOfLines={1}>
                {t.label}
              </Text>
              <View style={[st.tabBar, tab === t.key && st.tabBarActive]} />
            </Pressable>
          ))}
        </View>

        {tab === 'summary' ? <SummaryTab recap={recap} onTab={setTab} /> : null}
        {tab === 'map' ? <MapTab recap={recap} /> : null}
        {tab === 'timeline' ? <TimelineTab recap={recap} /> : null}
        {tab === 'keywords' ? <KeywordsTab recap={recap} /> : null}

        <Text style={st.meta}>
          감상록 {recap.sourceCount}개 기반 · 요약 엔진 {recap.provider}
        </Text>
      </ScrollView>

      {/* 하단 CTA */}
      <View style={st.cta}>
        {done !== null ? (
          <View style={st.doneRow}>
            <Check size={18} color={colors.success} />
            <Text style={st.doneText}>
              {done}
              {unit}까지 기록했어요. 즐거운 감상 되세요!
            </Text>
          </View>
        ) : (
          <>
            <Text style={st.ctaText}>
              {isLast
                ? '마지막까지 다 봤어요. 감상록으로 기억을 남겨 보세요!'
                : `복기한 내용을 바탕으로 ${recap.nextPosition}${unit}를 바로 이어서 감상해보세요!`}
            </Text>
            {isLast ? (
              <Button title="감상록 쓰기" onPress={() => navigation.navigate('ReviewWrite', { entryId })} />
            ) : (
              <Button
                title={`${recap.nextPosition}${unit}로 이동하기`}
                onPress={() => setModal(true)}
                disabled={!entry}
                icon={<Play size={16} color="#fff" fill="#fff" />}
              />
            )}
          </>
        )}
      </View>

      <ProgressModal
        visible={modal}
        entry={entry}
        initialPosition={recap.nextPosition}
        onClose={() => setModal(false)}
        onSaved={(e) => {
          setEntry(e);
          setDone(e.position);
        }}
      />
    </SafeAreaView>
  );
}

function SummaryTab({ recap, onTab }: { recap: RecapReply; onTab: (t: TabKey) => void }) {
  return (
    <>
      <Card tint style={{ marginTop: spacing.lg }}>
        <Text style={st.cardTitle}>
          {recap.position}
          {recap.unitLabel}까지의 주요 내용 요약
        </Text>
        <Text style={st.summary}>{recap.summary || '요약할 내용이 아직 없어요.'}</Text>
      </Card>

      {recap.mustKnow.length > 0 ? (
        <>
          <SectionHeader title="다음 화 전에 꼭 알아야 할 것" />
          <Card>
            {recap.mustKnow.map((m, i) => (
              <View key={i} style={[st.mustRow, i > 0 && { marginTop: 10 }]}>
                <View style={st.mustNum}>
                  <Text style={st.mustNumText}>{i + 1}</Text>
                </View>
                <Text style={st.mustText}>{m}</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionHeader title="인물 관계도" actionLabel="전체 보기" onAction={() => onTab('map')} />
      <Card>
        <RelationMap characters={recap.characters} relations={recap.relations} />
      </Card>

      <SectionHeader title="사건 타임라인" actionLabel="전체 보기" onAction={() => onTab('timeline')} />
      <Card style={{ paddingHorizontal: 0 }}>
        <HorizontalTimeline recap={recap} />
      </Card>
    </>
  );
}

function MapTab({ recap }: { recap: RecapReply }) {
  return (
    <>
      <Card style={{ marginTop: spacing.lg }}>
        <RelationMap characters={recap.characters} relations={recap.relations} />
      </Card>
      {recap.characters.length > 0 ? (
        <>
          <SectionHeader title="등장인물" />
          <Card style={{ paddingVertical: 4 }}>
            {recap.characters.map((c, i) => (
              <View key={c.name + i} style={[st.charRow, i > 0 && st.divider]}>
                <View style={st.charAvatar}>
                  <Text style={st.charAvatarText}>{c.name.charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.charName}>
                    {c.name} <Text style={st.charRole}>{c.role}</Text>
                  </Text>
                  {c.note ? <Text style={st.charNote}>{c.note}</Text> : null}
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}
      {recap.relations.length > 0 ? (
        <>
          <SectionHeader title="관계" />
          <Card style={{ paddingVertical: 4 }}>
            {recap.relations.map((r, i) => (
              <View key={i} style={[st.relRow, i > 0 && st.divider]}>
                <View style={[st.relDot, { backgroundColor: colors.relation[r.kind] ?? colors.relation.etc }]} />
                <Text style={st.relText}>
                  {r.from} <Text style={{ color: colors.textMuted }}>-</Text> {r.to}
                </Text>
                <Tag
                  label={r.label || RELATION_LABEL[r.kind]}
                  style={{ backgroundColor: (colors.relation[r.kind] ?? colors.relation.etc) + '1A' }}
                  textStyle={{ color: colors.relation[r.kind] ?? colors.relation.etc }}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

function HorizontalTimeline({ recap, selected, onSelect }: { recap: RecapReply; selected?: number; onSelect?: (i: number) => void }) {
  if (recap.timeline.length === 0) {
    return <Text style={st.emptyText}>기록된 사건이 아직 없어요.</Text>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      {recap.timeline.map((ev, i) => {
        const active = selected === i;
        return (
          <Pressable key={i} style={st.tlItem} onPress={() => onSelect?.(i)}>
            <View style={st.tlLineRow}>
              <View style={[st.tlLine, i === 0 && { backgroundColor: 'transparent' }]} />
              <View style={[st.tlDot, active && st.tlDotActive]}>
                <Text style={[st.tlDotText, active && { color: '#fff' }]}>{ev.position}</Text>
              </View>
              <View style={[st.tlLine, i === recap.timeline.length - 1 && { backgroundColor: 'transparent' }]} />
            </View>
            <Text style={[st.tlTitle, active && { color: colors.brand }]} numberOfLines={2}>
              {ev.title}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function TimelineTab({ recap }: { recap: RecapReply }) {
  const [sel, setSel] = useState(Math.max(0, recap.timeline.length - 1));
  const cur = recap.timeline[sel];
  return (
    <>
      <Card style={{ marginTop: spacing.lg, paddingHorizontal: 0 }}>
        <HorizontalTimeline recap={recap} selected={sel} onSelect={setSel} />
        {cur ? (
          <View style={st.tlDetail}>
            <Text style={st.tlDetailHead}>
              {cur.position}
              {recap.unitLabel} · {cur.title}
            </Text>
            <Text style={st.tlDetailBody}>{cur.detail || '상세 내용이 없어요.'}</Text>
          </View>
        ) : null}
      </Card>
      {recap.timeline.length > 0 ? (
        <>
          <SectionHeader title="전체 사건" />
          <Card>
            {recap.timeline.map((ev, i) => (
              <Pressable key={i} onPress={() => setSel(i)} style={st.listRow}>
                <View style={st.listRail}>
                  <View style={[st.listDot, sel === i && { backgroundColor: colors.brand }]} />
                  {i < recap.timeline.length - 1 ? <View style={st.listLine} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 16 }}>
                  <Text style={st.listPos}>
                    {ev.position}
                    {recap.unitLabel}
                  </Text>
                  <Text style={st.listTitle}>{ev.title}</Text>
                  {ev.detail ? <Text style={st.listDetail}>{ev.detail}</Text> : null}
                </View>
              </Pressable>
            ))}
          </Card>
        </>
      ) : null}
    </>
  );
}

function KeywordsTab({ recap }: { recap: RecapReply }) {
  return (
    <Card style={{ marginTop: spacing.lg }}>
      <Text style={st.cardTitle}>핵심 키워드</Text>
      {recap.keywords.length === 0 ? (
        <Text style={st.emptyText}>키워드가 아직 없어요.</Text>
      ) : (
        <View style={st.kwWrap}>
          {recap.keywords.map((k, i) => {
            const big = i < 3;
            return (
              <View key={k + i} style={[st.kw, big && st.kwBig]}>
                <Text style={[st.kwText, big && st.kwTextBig]}>#{k}</Text>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const st = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lavenderStrong,
    padding: spacing.lg,
  },
  noticeTitle: { fontSize: 14, fontWeight: '800', color: colors.brand },
  noticeSub: { fontSize: 12, color: colors.textSub, marginTop: 4 },
  tabs: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8 },
  tabText: { fontSize: 13, color: colors.textSub, fontWeight: '600', paddingBottom: 8 },
  tabTextActive: { color: colors.brand, fontWeight: '800' },
  tabBar: { height: 2, alignSelf: 'stretch', backgroundColor: 'transparent', marginBottom: -1 },
  tabBarActive: { backgroundColor: colors.brand },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 8 },
  summary: { fontSize: 14, lineHeight: 23, color: colors.text },
  mustRow: { flexDirection: 'row', alignItems: 'flex-start' },
  mustNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  mustNumText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  mustText: { flex: 1, fontSize: 14, lineHeight: 21, color: colors.text },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  charRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  charAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  charAvatarText: { color: colors.brand, fontWeight: '800', fontSize: 15 },
  charName: { fontSize: 14, fontWeight: '800', color: colors.text },
  charRole: { fontSize: 12, fontWeight: '500', color: colors.textMuted },
  charNote: { fontSize: 12, color: colors.textSub, marginTop: 2, lineHeight: 17 },
  relRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 10 },
  relDot: { width: 8, height: 8, borderRadius: 4 },
  relText: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '600' },
  emptyText: { color: colors.textMuted, fontSize: 13, paddingVertical: 12, paddingHorizontal: spacing.lg },
  tlItem: { width: 84, alignItems: 'center' },
  tlLineRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  tlLine: { flex: 1, height: 2, backgroundColor: colors.lavenderStrong },
  tlDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: colors.brand,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlDotActive: { backgroundColor: colors.brand },
  tlDotText: { fontSize: 12, fontWeight: '800', color: colors.brand },
  tlTitle: { marginTop: 8, fontSize: 11, color: colors.text, textAlign: 'center', paddingHorizontal: 4, lineHeight: 15 },
  tlDetail: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    backgroundColor: colors.lavender,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  tlDetailHead: { fontSize: 13, fontWeight: '800', color: colors.brand },
  tlDetailBody: { fontSize: 13, color: colors.text, marginTop: 4, lineHeight: 20 },
  listRow: { flexDirection: 'row' },
  listRail: { width: 22, alignItems: 'center' },
  listDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lavenderStrong, marginTop: 4 },
  listLine: { flex: 1, width: 2, backgroundColor: colors.lavender, marginTop: 2 },
  listPos: { fontSize: 11, color: colors.brand, fontWeight: '700' },
  listTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 1 },
  listDetail: { fontSize: 13, color: colors.textSub, marginTop: 3, lineHeight: 19 },
  kwWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  kw: { backgroundColor: colors.lavender, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  kwBig: { backgroundColor: colors.brand },
  kwText: { fontSize: 13, color: colors.brand, fontWeight: '700' },
  kwTextBig: { color: '#fff', fontSize: 15 },
  meta: { marginTop: spacing.lg, fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  cta: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bgMuted,
    padding: spacing.lg,
    gap: 10,
  },
  ctaText: { fontSize: 13, color: colors.brand, fontWeight: '700', textAlign: 'center' },
  doneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  doneText: { fontSize: 14, color: colors.text, fontWeight: '700' },
});
