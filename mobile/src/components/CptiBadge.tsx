import React from 'react';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';

/** 육각형 CPTI 코드 배지 */
export function CptiBadge({ code, size = 96 }: { code: string; size?: number }) {
  const r = size / 2;
  const pts = (rr: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      return `${r + rr * Math.cos(a)},${r + rr * Math.sin(a)}`;
    }).join(' ');
  return (
    <Svg width={size} height={size}>
      <Polygon points={pts(r - 1)} fill={colors.brandSoft} opacity={0.35} />
      <Polygon points={pts(r * 0.82)} fill={colors.brand} />
      <Polygon points={pts(r * 0.5)} fill="#fff" />
      <SvgText x={r} y={r + size * 0.06} fontSize={size * 0.16} fontWeight="900" fill={colors.brand} textAnchor="middle">
        {code || '----'}
      </SvgText>
    </Svg>
  );
}
