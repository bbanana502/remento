import React, { useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

export interface BarDatum {
  label: string;
  value: number;
}

/** 가로 막대 차트 (라벨 + 값) */
export function HBarChart({ data, unit = '' }: { data: BarDatum[]; unit?: string }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...data.map((d) => d.value));
  const labelW = 64;
  const valueW = 36;
  const rowH = 30;
  const barH = 12;
  if (data.length === 0) return <Text style={styles.empty}>아직 데이터가 없어요.</Text>;
  const barMax = Math.max(10, width - labelW - valueW);
  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={data.length * rowH}>
          {data.map((d, i) => {
            const y = i * rowH;
            const w = Math.max(3, (d.value / max) * barMax);
            return (
              <React.Fragment key={d.label + i}>
                <SvgText x={0} y={y + rowH / 2 + 4} fontSize={12} fill={colors.textSub}>
                  {d.label.length > 6 ? d.label.slice(0, 6) + '…' : d.label}
                </SvgText>
                <Rect x={labelW} y={y + (rowH - barH) / 2} width={barMax} height={barH} rx={6} fill={colors.lavender} />
                <Rect
                  x={labelW}
                  y={y + (rowH - barH) / 2}
                  width={w}
                  height={barH}
                  rx={6}
                  fill={i === 0 ? colors.brand : colors.brandSoft}
                />
                <SvgText x={width} y={y + rowH / 2 + 4} fontSize={12} fontWeight="700" fill={colors.text} textAnchor="end">
                  {`${d.value}${unit}`}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      ) : (
        <View style={{ height: data.length * rowH }} />
      )}
    </View>
  );
}

/** 시간대별 활동 (24칸 세로 막대) */
export function HourHistogram({ hours }: { hours: number[] }) {
  const [width, setWidth] = useState(0);
  const values = Array.from({ length: 24 }, (_, i) => hours[i] ?? 0);
  const max = Math.max(1, ...values);
  const h = 120;
  const axisH = 18;
  const peak = values.indexOf(Math.max(...values));
  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={h + axisH}>
          <Line x1={0} y1={h} x2={width} y2={h} stroke={colors.border} strokeWidth={1} />
          {values.map((v, i) => {
            const slot = width / 24;
            const bw = Math.max(3, slot - 3);
            const bh = v > 0 ? Math.max(3, (v / max) * (h - 8)) : 0;
            return (
              <React.Fragment key={i}>
                <Rect
                  x={i * slot + (slot - bw) / 2}
                  y={h - bh}
                  width={bw}
                  height={bh}
                  rx={2}
                  fill={i === peak && v > 0 ? colors.brand : colors.brandSoft}
                  opacity={i === peak ? 1 : 0.7}
                />
                {i % 6 === 0 ? (
                  <SvgText x={i * slot + slot / 2} y={h + 14} fontSize={10} fill={colors.textMuted} textAnchor="middle">
                    {`${i}시`}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
      ) : (
        <View style={{ height: h + axisH }} />
      )}
      {Math.max(...values) > 0 ? (
        <Text style={styles.note}>
          가장 활발한 시간대는 <Text style={{ color: colors.brand, fontWeight: '700' }}>{peak}시</Text>예요.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { color: colors.textMuted, fontSize: 13, paddingVertical: 12 },
  note: { fontSize: 12, color: colors.textSub, marginTop: 8 },
});
