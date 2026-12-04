import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DayCount } from '../api/types';
import { colors } from '../theme';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

function parse(d: string): number {
  const [y, m, day] = d.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, day || 1);
}
function fmt(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}
const DAY = 86400000;

export function level(count: number): number {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

/**
 * 잔디 그리드. 열 = 주(월요일 시작), 행 = 요일.
 * days 의 마지막 날짜가 들어 있는 주가 가장 오른쪽 열.
 */
export function Grass({
  days,
  weeks,
  cell = 12,
  gap = 3,
  showWeekdays = true,
}: {
  days: DayCount[];
  weeks: number;
  cell?: number;
  gap?: number;
  showWeekdays?: boolean;
}) {
  const columns = useMemo(() => {
    const map = new Map<string, number>();
    let last = 0;
    for (const d of days) {
      map.set(d.date.slice(0, 10), d.count);
      last = Math.max(last, parse(d.date));
    }
    if (!last) {
      const now = new Date();
      last = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    }
    const lastDow = (new Date(last).getUTCDay() + 6) % 7; // 월=0
    const lastMonday = last - lastDow * DAY;
    const start = lastMonday - (weeks - 1) * 7 * DAY;
    const cols: { key: string; count: number; future: boolean }[][] = [];
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let r = 0; r < 7; r++) {
        const t = start + (w * 7 + r) * DAY;
        const key = fmt(t);
        col.push({ key, count: map.get(key) ?? 0, future: t > last });
      }
      cols.push(col);
    }
    return cols;
  }, [days, weeks]);

  return (
    <View style={{ flexDirection: 'row' }}>
      {showWeekdays ? (
        <View style={{ marginRight: 4 }}>
          {WEEKDAYS.map((w, i) => (
            <Text key={w} style={[styles.wd, { height: cell, marginBottom: i < 6 ? gap : 0, lineHeight: cell }]}>
              {i % 2 === 0 ? w : ''}
            </Text>
          ))}
        </View>
      ) : null}
      {columns.map((col, ci) => (
        <View key={ci} style={{ marginRight: ci < columns.length - 1 ? gap : 0 }}>
          {col.map((c, ri) => (
            <View
              key={c.key}
              style={{
                width: cell,
                height: cell,
                borderRadius: Math.max(2, cell / 4),
                marginBottom: ri < 6 ? gap : 0,
                backgroundColor: c.future ? 'transparent' : colors.grass[level(c.count)],
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export function GrassLegend() {
  return (
    <View style={styles.legend}>
      <Text style={styles.legendText}>적음</Text>
      {colors.grass.map((c) => (
        <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />
      ))}
      <Text style={styles.legendText}>많음</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wd: { fontSize: 9, color: colors.textMuted, width: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 10, alignSelf: 'flex-end' },
  legendCell: { width: 10, height: 10, borderRadius: 3 },
  legendText: { fontSize: 10, color: colors.textMuted, marginHorizontal: 2 },
});
