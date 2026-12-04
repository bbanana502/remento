import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import type { Character, Relation } from '../api/types';
import { RELATION_LABEL } from '../api/types';
import { colors } from '../theme';

const NODE_R = 24;
const PALETTE = ['#5B3FD6', '#E0559B', '#2E9E6A', '#E8A13A', '#3B82C4', '#8B5CF6', '#D9534F', '#14A3A3'];

function textWidth(s: string, size: number) {
  // 한글은 거의 정사각형, 영문/숫자는 절반 정도
  let w = 0;
  for (const ch of s) w += /[ -~]/.test(ch) ? size * 0.58 : size * 1.0;
  return w;
}

/** 인물 관계도: 연결이 가장 많은 인물을 가운데, 나머지는 원형으로 배치 */
export function RelationMap({ characters, relations }: { characters: Character[]; relations: Relation[] }) {
  const [width, setWidth] = useState(0);

  const nodes = useMemo(() => {
    const names: string[] = [];
    const roles = new Map<string, string>();
    for (const c of characters) {
      if (!names.includes(c.name)) names.push(c.name);
      roles.set(c.name, c.role);
    }
    for (const r of relations) {
      if (r.from && !names.includes(r.from)) names.push(r.from);
      if (r.to && !names.includes(r.to)) names.push(r.to);
    }
    const degree = new Map<string, number>();
    for (const r of relations) {
      degree.set(r.from, (degree.get(r.from) ?? 0) + 1);
      degree.set(r.to, (degree.get(r.to) ?? 0) + 1);
    }
    const sorted = [...names].sort((a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0));
    return { center: sorted[0], others: sorted.slice(1), roles, all: names };
  }, [characters, relations]);

  const count = nodes.all.length;
  const height = count <= 1 ? 160 : count <= 4 ? 280 : count <= 7 ? 340 : 380;

  const positions = useMemo(() => {
    const pos = new Map<string, { x: number; y: number }>();
    if (!width || !nodes.center) return pos;
    const cx = width / 2;
    const cy = height / 2 - 6;
    pos.set(nodes.center, { x: cx, y: cy });
    const n = nodes.others.length;
    const rx = Math.max(60, width / 2 - NODE_R - 30);
    const ry = Math.max(60, height / 2 - NODE_R - 26);
    nodes.others.forEach((name, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(n, 1) + (n % 2 === 0 ? Math.PI / n : 0);
      pos.set(name, { x: cx + rx * Math.cos(angle), y: cy + ry * Math.sin(angle) });
    });
    return pos;
  }, [width, height, nodes]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (count === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>아직 기록된 인물 관계가 없어요. 감상록에 인물과 관계를 남겨 보세요.</Text>
      </View>
    );
  }

  return (
    <View onLayout={onLayout}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {relations.map((r, i) => {
            const a = positions.get(r.from);
            const b = positions.get(r.to);
            if (!a || !b) return null;
            const color = colors.relation[r.kind] ?? colors.relation.etc;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const label = r.label || RELATION_LABEL[r.kind] || '';
            const lw = textWidth(label, 10) + 12;
            return (
              <G key={`e${i}`}>
                <Line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={color}
                  strokeWidth={r.kind === 'love' || r.kind === 'family' ? 2 : 1.5}
                  strokeDasharray={r.kind === 'rival' ? '5,4' : r.kind === 'etc' ? '2,4' : undefined}
                  strokeOpacity={0.75}
                />
                {label ? (
                  <G>
                    <Rect x={mx - lw / 2} y={my - 9} width={lw} height={18} rx={9} fill="#fff" stroke={color} strokeOpacity={0.4} />
                    <SvgText x={mx} y={my + 3.5} fontSize={10} fontWeight="600" fill={color} textAnchor="middle">
                      {label}
                    </SvgText>
                  </G>
                ) : null}
              </G>
            );
          })}
          {nodes.all.map((name, i) => {
            const p = positions.get(name);
            if (!p) return null;
            const isCenter = name === nodes.center;
            const r = isCenter ? NODE_R + 6 : NODE_R;
            const color = PALETTE[i % PALETTE.length];
            const role = nodes.roles.get(name) ?? '';
            return (
              <G key={`n${name}`}>
                <Circle cx={p.x} cy={p.y} r={r + 3} fill="#fff" />
                <Circle cx={p.x} cy={p.y} r={r} fill={isCenter ? colors.brand : colors.lavender} stroke={color} strokeWidth={2} />
                <SvgText
                  x={p.x}
                  y={p.y + (isCenter ? 6 : 5)}
                  fontSize={isCenter ? 17 : 15}
                  fontWeight="800"
                  fill={isCenter ? '#fff' : colors.brand}
                  textAnchor="middle"
                >
                  {name.charAt(0)}
                </SvgText>
                <SvgText x={p.x} y={p.y + r + 15} fontSize={12} fontWeight="700" fill={colors.text} textAnchor="middle">
                  {name}
                </SvgText>
                {role ? (
                  <SvgText x={p.x} y={p.y + r + 28} fontSize={10} fill={colors.textMuted} textAnchor="middle">
                    {role.length > 10 ? role.slice(0, 10) + '…' : role}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      <View style={styles.legend}>
        {(['ally', 'love', 'family', 'rival', 'etc'] as const).map((k) => (
          <View key={k} style={styles.legendItem}>
            <View
              style={[
                styles.legendLine,
                { backgroundColor: colors.relation[k] },
                k === 'rival' || k === 'etc' ? { opacity: 0.6 } : null,
              ]}
            />
            <Text style={styles.legendText}>{RELATION_LABEL[k]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { paddingVertical: 32, alignItems: 'center' },
  emptyText: { color: colors.textSub, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendLine: { width: 14, height: 3, borderRadius: 2 },
  legendText: { fontSize: 11, color: colors.textSub },
});
