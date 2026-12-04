/** CPTI 코드 4글자를 육각형 위에 배치한 배지 */
export function CptiHex({ code, title, size = 140 }: { code: string; title?: string; size?: number }) {
  const letters = (code || "????").padEnd(4, "?").slice(0, 4).split("");
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return `${50 + Math.cos(a) * 44},${50 + Math.sin(a) * 44}`;
  }).join(" ");
  const inner = Array.from({ length: 6 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    return `${50 + Math.cos(a) * 30},${50 + Math.sin(a) * 30}`;
  }).join(" ");
  // 위-왼, 위-오른, 아래-왼, 아래-오른 꼭짓점 근처에 축 글자
  const pos = [
    [24, 30],
    [76, 30],
    [24, 74],
    [76, 74],
  ];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`CPTI ${code}`}>
      <defs>
        <linearGradient id="hexg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--primary)" />
        </linearGradient>
      </defs>
      <polygon points={pts} fill="url(#hexg)" />
      <polygon points={inner} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.8" />
      {letters.map((l, i) => (
        <text key={i} x={pos[i][0]} y={pos[i][1]} textAnchor="middle" fontSize="7" fontWeight="700" fill="#fff" opacity="0.9">
          {l}
        </text>
      ))}
      <circle cx="50" cy="52" r="17" fill="#fff" />
      <text x="50" y={title ? 52 : 55} textAnchor="middle" fontSize="8" fontWeight="800" fill="var(--primary)">
        {code || "-"}
      </text>
      {title && (
        <text x="50" y="60" textAnchor="middle" fontSize="4.6" fontWeight="600" fill="var(--primary)">
          {title.length > 8 ? title.slice(0, 8) : title}
        </text>
      )}
    </svg>
  );
}
