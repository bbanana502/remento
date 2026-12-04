import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, ChartColumn, ChartPie, ChevronRight, PenLine, Sparkles, Star, Sprout } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import { useRefreshOnFocus } from '../api/useRefreshOnFocus';
import type { LibraryEntry, Review } from '../api/types';
import { Card, Cover, Empty, ErrorView, Loading, ProgressBar, SectionHeader, Tag } from '../components/ui';
import { Grass } from '../components/Grass';
import { CptiBadge } from '../components/CptiBadge';
import { ProgressModal } from '../components/ProgressModal';
import { colors, radius, spacing, typeLabel } from '../theme';
import type { TabScreenProps } from '../navigation/types';

export default function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const { data, loading, error, reload } = useApi('home.get', {});
  const { width } = useWindowDimensions();
  const [progressEntry, setProgressEntry] = useState<LibraryEntry | null>(null);
  useRefreshOnFocus(reload);

  if (!data && loading) return <SafeAreaView style={st.safe}><Loading /></SafeAreaView>;
  if (!data) return <SafeAreaView style={st.safe}><ErrorView message={error ?? ''} onRetry={reload} /></SafeAreaView>;

  const { user, activity, continueWatching, recentReviews, cpti, points } = data;
  const main = continueWatching[0];
  const rest = continueWatching.slice(1);
  // 카드 안쪽 너비에서 12열 셀 크기 계산
  const gridW = width - spacing.lg * 2 - spacing.lg * 2 - 18;
  const gap = 4;
  const cell = Math.max(10, Math.floor((gridW - gap * 11) / 12));

  const quick = [
    { label: '감상록 작성', sub: '기록하고 정리하기', icon: <PenLine size={22} color={colors.brand} />, go: () => navigation.navigate('ReviewWrite') },
    { label: '대시보드', sub: '활동 기록 확인', icon: <ChartColumn size={22} color={colors.success} />, go: () => navigation.navigate('Dashboard') },
    { label: 'CPTI 분석', sub: '나의 취향 분석', icon: <ChartPie size={22} color="#3B82C4" />, go: () => navigation.navigate('Cpti') },
    { label: '추천 콘텐츠', sub: '맞춤 콘텐츠', icon: <Star size={22} color="#E0559B" />, go: () => navigation.navigate('Recommend') },
  ];

  return (
    <SafeAreaView style={st.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={st.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.brand} />}
      >
        {/* 헤더 */}
        <View style={st.header}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={st.logo}>Remento</Text>
              <Sparkles size={16} color={colors.brandSoft} />
            </View>
            <Text style={st.logoSub}>기억을 다시, 콘텐츠를 이어가요</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => navigation.navigate('Shop')} style={st.pointPill}>
              <Text style={st.pointText}>{points.balance.toLocaleString()}P</Text>
            </Pressable>
            <Bell size={20} color={colors.text} />
            <Pressable onPress={() => navigation.navigate('My')} style={st.avatar}>
              <Text style={st.avatarText}>{user.nickname.charAt(0)}</Text>
            </Pressable>
          </View>
        </View>

        <Text style={st.greet}>안녕하세요, {user.nickname}님!</Text>
        <Text style={st.greetSub}>오늘도 콘텐츠와 함께 좋은 하루 보내세요.</Text>

        {/* 연속 활동 + 잔디 */}
        <Card tint style={{ marginTop: spacing.lg }} onPress={() => navigation.navigate('Dashboard')}>
          <View style={st.streakRow}>
            <View style={st.sprout}>
              <Sprout size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={st.streakNum}>
                {activity.currentStreak}
                <Text style={st.streakUnit}>일 연속 활동 중</Text>
              </Text>
              <Text style={st.streakSub}>
                이번 주 {activity.thisWeek}회 · 최장 {activity.longestStreak}일 · 누적 {activity.total}회
              </Text>
            </View>
          </View>
          <View style={{ marginTop: spacing.md }}>
            <Grass days={activity.days} weeks={12} cell={cell} gap={gap} />
          </View>
        </Card>

        {/* 오늘 이어볼 콘텐츠 */}
        <SectionHeader title="오늘 이어볼 콘텐츠" actionLabel="전체 보기" onAction={() => navigation.navigate('Library')} />
        {main ? (
          <ContinueCard
            entry={main}
            onRecap={() => navigation.navigate('Recap', { entryId: main.id, title: main.item.title })}
            onProgress={() => setProgressEntry(main)}
          />
        ) : (
          <Card>
            <Empty title="감상 중인 콘텐츠가 없어요" desc="기록 탭에서 작품을 추가하고 감상을 시작해 보세요." />
          </Card>
        )}
        {rest.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.md }}>
            {rest.map((e) => (
              <Card
                key={e.id}
                style={st.miniCard}
                onPress={() => navigation.navigate('Recap', { entryId: e.id, title: e.item.title })}
              >
                <Cover title={e.item.title} color={e.item.coverColor} width={40} height={54} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={st.miniTitle} numberOfLines={1}>{e.item.title}</Text>
                  <Text style={st.miniSub}>
                    {e.position}{e.item.unitLabel}까지 · {e.daysSinceLast}일 전
                  </Text>
                  <ProgressBar value={e.item.totalUnits ? e.position / e.item.totalUnits : 0} height={4} style={{ marginTop: 6 }} />
                </View>
              </Card>
            ))}
          </ScrollView>
        ) : null}

        {/* 퀵 메뉴 */}
        <View style={st.quickRow}>
          {quick.map((q) => (
            <Pressable key={q.label} style={({ pressed }) => [st.quick, pressed && { opacity: 0.8 }]} onPress={q.go}>
              {q.icon}
              <Text style={st.quickLabel}>{q.label}</Text>
              <Text style={st.quickSub}>{q.sub}</Text>
            </Pressable>
          ))}
        </View>

        {/* CPTI */}
        <SectionHeader title="나의 CPTI 유형" actionLabel="자세히 보기" onAction={() => navigation.navigate('Cpti')} />
        <Card onPress={() => navigation.navigate('Cpti')}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <CptiBadge code={cpti.code} size={88} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={st.cptiTitle}>{cpti.title || '분석 준비 중'}</Text>
              <Text style={st.cptiDesc} numberOfLines={3}>
                {cpti.enoughData ? cpti.description : '감상록을 조금 더 쓰면 정확한 유형을 알려드릴게요.'}
              </Text>
              <View style={st.kwRow}>
                {cpti.keywords.slice(0, 3).map((k) => (
                  <Tag key={k} label={`#${k}`} />
                ))}
              </View>
            </View>
          </View>
        </Card>

        {/* 최근 기록 */}
        <SectionHeader title="최근 기록" actionLabel="전체 보기" onAction={() => navigation.navigate('Library')} />
        <Card style={{ paddingVertical: 4 }}>
          {recentReviews.length === 0 ? (
            <Empty title="아직 감상록이 없어요" desc="감상록을 쓰면 AI 복기가 더 정확해져요." />
          ) : (
            recentReviews.map((r, i) => <ReviewRow key={r.id} review={r} last={i === recentReviews.length - 1} />)
          )}
        </Card>
        <View style={{ height: 24 }} />
      </ScrollView>
      <ProgressModal
        visible={!!progressEntry}
        entry={progressEntry}
        onClose={() => setProgressEntry(null)}
        onSaved={() => reload()}
      />
    </SafeAreaView>
  );
}

function ContinueCard({ entry, onRecap, onProgress }: { entry: LibraryEntry; onRecap: () => void; onProgress: () => void }) {
  const { item } = entry;
  const pct = item.totalUnits ? entry.position / item.totalUnits : 0;
  return (
    <Card>
      <View style={{ flexDirection: 'row' }}>
        <Pressable onPress={onProgress}>
          <Cover title={item.title} color={item.coverColor} width={68} height={92} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={st.cTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={st.cMeta} numberOfLines={1}>
            {typeLabel(item.type)} · {item.creator}
          </Text>
          <Tag label={`${entry.position}${item.unitLabel}까지 감상`} style={{ marginTop: 6 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}>
            <ProgressBar value={pct} style={{ flex: 1 }} />
            <Text style={st.pct}>{Math.round(pct * 100)}%</Text>
          </View>
          <Text style={st.cNext}>
            {entry.daysSinceLast > 0 ? `${entry.daysSinceLast}일 전 감상 · ` : '오늘 감상 · '}
            다음: {Math.min(entry.position + 1, item.totalUnits || entry.position + 1)}
            {item.unitLabel}
          </Text>
        </View>
      </View>
      <Pressable style={({ pressed }) => [st.recapBtn, pressed && { opacity: 0.85 }]} onPress={onRecap}>
        <Sparkles size={18} color="#fff" />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={st.recapTitle}>AI 복기하기</Text>
          <Text style={st.recapSub}>
            {entry.position}{item.unitLabel}까지 내용을 스포일러 없이 요약해 드려요
          </Text>
        </View>
        <ChevronRight size={18} color="#fff" />
      </Pressable>
    </Card>
  );
}

function ReviewRow({ review, last }: { review: Review; last: boolean }) {
  return (
    <View style={[st.revRow, !last && st.revDivider]}>
      <View style={st.revIcon}>
        <PenLine size={16} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={st.revTitle} numberOfLines={1}>{review.itemTitle}</Text>
        <Text style={st.revMeta} numberOfLines={1}>
          {typeLabel(review.itemType)} · {review.position}{review.unitLabel}까지 · {review.reviewText || '감상록 작성 완료'}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Star size={12} color={colors.warning} fill={colors.warning} />
          <Text style={st.revRating}>{review.rating}</Text>
        </View>
        <Text style={st.revDate}>{review.createdAt.slice(0, 10).replace(/-/g, '.')}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontSize: 24, fontWeight: '900', color: colors.brand, letterSpacing: -0.4 },
  logoSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },
  pointPill: { backgroundColor: colors.lavender, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pointText: { color: colors.brand, fontWeight: '800', fontSize: 12 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.lavenderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.brand, fontWeight: '800' },
  greet: { marginTop: spacing.xl, fontSize: 20, fontWeight: '800', color: colors.text },
  greetSub: { marginTop: 4, fontSize: 13, color: colors.textSub },
  streakRow: { flexDirection: 'row', alignItems: 'center' },
  sprout: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  streakNum: { fontSize: 28, fontWeight: '900', color: colors.brand },
  streakUnit: { fontSize: 14, fontWeight: '700', color: colors.text },
  streakSub: { fontSize: 12, color: colors.textSub, marginTop: 2 },
  cTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  cMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  pct: { fontSize: 12, color: colors.textSub, fontWeight: '700' },
  cNext: { fontSize: 12, color: colors.textSub, marginTop: 6 },
  recapBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.brand,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recapTitle: { color: '#fff', fontWeight: '800', fontSize: 15 },
  recapSub: { color: '#DCD3FF', fontSize: 12, marginTop: 2 },
  miniCard: { width: 230, marginRight: spacing.md, flexDirection: 'row', alignItems: 'center', padding: spacing.md },
  miniTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  miniSub: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  quick: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: 4,
  },
  quickLabel: { marginTop: 8, fontSize: 12, fontWeight: '700', color: colors.text },
  quickSub: { marginTop: 2, fontSize: 10, color: colors.textMuted, textAlign: 'center' },
  cptiTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  cptiDesc: { fontSize: 12, color: colors.textSub, marginTop: 4, lineHeight: 18 },
  kwRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 },
  revRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, gap: spacing.md },
  revDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  revIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  revMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  revRating: { fontSize: 12, fontWeight: '700', color: colors.text },
  revDate: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
