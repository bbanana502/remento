import React, { useCallback, useRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookOpen, CircleCheck, Clock, Flame, PenLine, Trophy } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { useRefreshOnFocus } from '../api/useRefreshOnFocus';
import type { KeyCount } from '../api/types';
import { Card, ErrorView, Loading, SectionHeader } from '../components/ui';
import { Grass, GrassLegend } from '../components/Grass';
import { HBarChart, HourHistogram } from '../components/Charts';
import { colors, radius, spacing, typeLabel } from '../theme';

const FORMAT_LABEL: Record<string, string> = { text: '텍스트', video: '영상' };
const FOCUS_LABEL: Record<string, string> = { story: '스토리', visual: '연출 · 작화' };
const WORLD_LABEL: Record<string, string> = { series: '시리즈', standalone: '단편 · 단권' };

export default function DashboardScreen() {
  const activity = useApi('activity.get', { days: 182 });
  const stats = useApi('stats.get', {});
  const scrollRef = useRef<ScrollView>(null);

  const reloadAll = useCallback(() => {
    void activity.reload();
    void stats.reload();
  }, [activity.reload, stats.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  useRefreshOnFocus(reloadAll);

  const loading = activity.loading || stats.loading;
  if ((!activity.data || !stats.data) && loading) return <SafeAreaView style={st.safe}><Loading /></SafeAreaView>;
  if (!activity.data || !stats.data) {
    return (
      <SafeAreaView style={st.safe}>
        <ErrorView message={activity.error ?? stats.error ?? ''} onRetry={reloadAll} />
      </SafeAreaView>
    );
  }
  const a = activity.data;
  const s = stats.data;
  const typeData = [...s.typeCounts].sort((x, y) => y.count - x.count).map((d) => ({ label: typeLabel(d.key), value: d.count }));
  const genreData = [...s.genreCounts]
    .sort((x, y) => y.count - x.count)
    .slice(0, 6)
    .map((d) => ({ label: d.key, value: d.count }));
  const hours = Math.floor(s.totalMinutes / 60);
  const mins = s.totalMinutes % 60;

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reloadAll} tintColor={colors.brand} />}
      >
        <Text style={st.title}>활동 대시보드</Text>
        <Text style={st.sub}>최근 6개월 동안의 감상 · 감상록 · AI 복기 활동이에요.</Text>

        <View style={st.streakRow}>
          <StreakTile icon={<Flame size={18} color="#F2704B" />} value={`${a.currentStreak}일`} label="연속 활동" />
          <StreakTile icon={<Trophy size={18} color={colors.warning} />} value={`${a.longestStreak}일`} label="최장 연속" />
          <StreakTile icon={<PenLine size={18} color={colors.brand} />} value={`${a.total}`} label="총 활동" />
          <StreakTile icon={<CircleCheck size={18} color={colors.success} />} value={`${a.thisWeek}`} label="이번 주" />
        </View>

        <SectionHeader title="활동 잔디" />
        <Card>
          <ScrollView
            horizontal
            ref={scrollRef}
            showsHorizontalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            <Grass days={a.days} weeks={26} cell={13} gap={3} />
          </ScrollView>
          <GrassLegend />
        </Card>

        <View style={st.tileRow}>
          <InfoTile icon={<Clock size={16} color={colors.brand} />} value={hours > 0 ? `${hours}시간 ${mins}분` : `${mins}분`} label="총 감상 시간" />
          <InfoTile icon={<PenLine size={16} color={colors.brand} />} value={`${s.reviewCount}개`} label="감상록" />
        </View>
        <View style={st.tileRow}>
          <InfoTile icon={<BookOpen size={16} color={colors.brand} />} value={`${s.libraryCount}편`} label="서재 작품" />
          <InfoTile icon={<CircleCheck size={16} color={colors.brand} />} value={`${s.doneCount}편`} label="완주" />
        </View>

        <SectionHeader title="콘텐츠 유형" />
        <Card>
          <HBarChart data={typeData} unit="편" />
        </Card>

        <SectionHeader title="많이 본 장르" />
        <Card>
          <HBarChart data={genreData} />
        </Card>

        <SectionHeader title="시간대별 활동" />
        <Card>
          <HourHistogram hours={s.hourHistogram} />
        </Card>

        <SectionHeader title="감상 성향" />
        <Card>
          <SplitBar title="형식" counts={s.formatCounts} labels={FORMAT_LABEL} />
          <SplitBar title="세계관" counts={s.worldCounts} labels={WORLD_LABEL} />
          <SplitBar title="감상 초점" counts={s.focusCounts} labels={FOCUS_LABEL} last />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function StreakTile({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <View style={st.streakTile}>
      {icon}
      <Text style={st.streakValue}>{value}</Text>
      <Text style={st.streakLabel}>{label}</Text>
    </View>
  );
}

function InfoTile({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <Card style={{ flex: 1, padding: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon}
        <Text style={st.infoLabel}>{label}</Text>
      </View>
      <Text style={st.infoValue}>{value}</Text>
    </Card>
  );
}

function SplitBar({ title, counts, labels, last }: { title: string; counts: KeyCount[]; labels: Record<string, string>; last?: boolean }) {
  const total = counts.reduce((acc, c) => acc + c.count, 0);
  const palette = [colors.brand, colors.brandSoft, colors.lavenderStrong, '#C9C3E3'];
  return (
    <View style={{ marginBottom: last ? 0 : spacing.lg }}>
      <Text style={st.splitTitle}>{title}</Text>
      {total === 0 ? (
        <Text style={st.splitEmpty}>데이터가 아직 없어요.</Text>
      ) : (
        <>
          <View style={st.splitBar}>
            {counts.map((c, i) =>
              c.count > 0 ? (
                <View key={c.key} style={{ flex: c.count, backgroundColor: palette[i % palette.length] }} />
              ) : null,
            )}
          </View>
          <View style={st.splitLegend}>
            {counts.map((c, i) => (
              <View key={c.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={[st.dot, { backgroundColor: palette[i % palette.length] }]} />
                <Text style={st.splitLabel}>
                  {labels[c.key] ?? c.key} {Math.round((c.count / total) * 100)}%
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  sub: { fontSize: 13, color: colors.textSub, marginTop: 4 },
  streakRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  streakTile: {
    flex: 1,
    backgroundColor: colors.lavender,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  streakValue: { fontSize: 18, fontWeight: '900', color: colors.text, marginTop: 6 },
  streakLabel: { fontSize: 11, color: colors.textSub, marginTop: 2 },
  tileRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  infoLabel: { fontSize: 12, color: colors.textSub },
  infoValue: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 6 },
  splitTitle: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
  splitEmpty: { fontSize: 12, color: colors.textMuted },
  splitBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.lavender },
  splitLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  splitLabel: { fontSize: 12, color: colors.textSub },
});
