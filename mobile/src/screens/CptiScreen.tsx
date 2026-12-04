import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Info } from 'lucide-react-native';
import { useApi } from '../api/useApi';
import type { CptiAxis } from '../api/types';
import { Button, Card, ErrorView, Loading, SectionHeader } from '../components/ui';
import { CptiBadge } from '../components/CptiBadge';
import { colors, radius, spacing } from '../theme';
import type { MainScreenProps } from '../navigation/types';

export default function CptiScreen({ navigation }: MainScreenProps<'Cpti'>) {
  const { data, loading, error, reload } = useApi('cpti.get', {});
  if (!data && loading) return <Loading label="취향을 분석하고 있어요" />;
  if (!data) return <ErrorView message={error ?? ''} onRetry={reload} />;

  return (
    <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
      <Card tint style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
        <Text style={st.kicker}>나의 콘텐츠 취향 유형</Text>
        <View style={{ marginTop: spacing.md }}>
          <CptiBadge code={data.code} size={140} />
        </View>
        <Text style={st.code}>{data.code}</Text>
        <Text style={st.title}>{data.title}</Text>
        <Text style={st.desc}>{data.description}</Text>
        <View style={st.kwRow}>
          {data.keywords.map((k) => (
            <View key={k} style={st.kw}>
              <Text style={st.kwText}>#{k}</Text>
            </View>
          ))}
        </View>
      </Card>

      {!data.enoughData ? (
        <View style={st.notice}>
          <Info size={16} color={colors.brand} />
          <Text style={st.noticeText}>아직 기록이 적어서 결과가 바뀔 수 있어요. 감상록을 더 쓰면 정확해져요.</Text>
        </View>
      ) : null}

      <SectionHeader title="4가지 성향 축" />
      <Card>
        {data.axes.map((ax, i) => (
          <AxisBar key={ax.key} axis={ax} last={i === data.axes.length - 1} />
        ))}
      </Card>

      <Button title="이 유형에 맞는 콘텐츠 추천 받기" style={{ marginTop: spacing.xl }} onPress={() => navigation.navigate('Recommend')} />
    </ScrollView>
  );
}

function AxisBar({ axis, last }: { axis: CptiAxis; last: boolean }) {
  const total = axis.leftScore + axis.rightScore;
  const leftPct = total > 0 ? axis.leftScore / total : 0.5;
  const leftPicked = axis.picked === axis.left;
  return (
    <View style={{ marginBottom: last ? 0 : spacing.xl }}>
      <View style={st.axisLabels}>
        <Text style={[st.axisSide, leftPicked && st.axisPicked]}>
          {axis.left} · {axis.leftLabel}
        </Text>
        <Text style={[st.axisSide, !leftPicked && st.axisPicked]}>
          {axis.rightLabel} · {axis.right}
        </Text>
      </View>
      <View style={st.axisTrack}>
        <View style={{ flex: Math.max(leftPct, 0.001), backgroundColor: leftPicked ? colors.brand : colors.lavenderStrong }} />
        <View style={{ flex: Math.max(1 - leftPct, 0.001), backgroundColor: leftPicked ? colors.lavenderStrong : colors.brand }} />
      </View>
      <View style={st.axisLabels}>
        <Text style={st.axisPct}>{Math.round(leftPct * 100)}%</Text>
        <Text style={st.axisPct}>{Math.round((1 - leftPct) * 100)}%</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  kicker: { fontSize: 13, color: colors.textSub, fontWeight: '600' },
  code: { fontSize: 30, fontWeight: '900', color: colors.brand, marginTop: spacing.md, letterSpacing: 2 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 4 },
  desc: { fontSize: 14, color: colors.textSub, marginTop: spacing.md, textAlign: 'center', lineHeight: 21 },
  kwRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: spacing.lg },
  kw: { backgroundColor: '#fff', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  kwText: { fontSize: 12, color: colors.brand, fontWeight: '700' },
  notice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lavenderStrong,
  },
  noticeText: { flex: 1, fontSize: 12, color: colors.textSub, lineHeight: 18 },
  axisLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  axisSide: { fontSize: 13, color: colors.textMuted, fontWeight: '600' },
  axisPicked: { color: colors.brand, fontWeight: '800' },
  axisTrack: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginVertical: 6 },
  axisPct: { fontSize: 11, color: colors.textMuted },
});
