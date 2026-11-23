/* Scene "failing": the three failing tests and the two findings. The totals show from frame one; rows come in from 1.5 s. */
/* The AppMap mark, stamped in the corner of every graphic. */
function Mark({ x, y, s }: { x: number; y: number; s: number }) {
  const k = s / 40;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <circle cx={20} cy={20} r={20} fill="#FF07AA" />
      <path d="M27.09 22.88L21.05 10.11L20 8.03L19 10.11L10.05 28.93H12.36L13.48 26.45L14.61 23.99L17.58 17.25L20 12.21L25.32 23.99L25.88 25.18L27.62 28.93H29.95L27.09 22.88Z" fill="white" stroke="white" />
    </g>
  );
}

const ROWS = [
  { test: "the vendor repeats its cursor", finding: "#1  proof gets copies" },
  { test: "the same, one page at a time", finding: "#2  picker gets copies" },
  { test: "the user picker, one page at a time", finding: "#2  picker gets copies" },
];

export default function FailingTests() {
  return (
    <div className="h-full w-full" style={{ background: "var(--card)" }}>
      <style>{`@keyframes ft-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}} .ft-row{opacity:0;animation:ft-in .45s ease-out forwards}`}</style>
      <svg viewBox="0 0 1200 700" className="h-full w-full" style={{ fontFamily: "var(--font-body)" }} preserveAspectRatio="xMidYMid meet">
        <text x={70} y={120} fill="var(--foreground)" fontSize={44} fontWeight={800}>253 pass</text>
        <text x={330} y={120} fill="var(--primary)" fontSize={44} fontWeight={800}>3 fail</text>
        <text x={70} y={170} fill="var(--muted-foreground)" fontSize={24}>each failing test is proven by its trace</text>
        {ROWS.map((r, i) => (
          <g key={i} className="ft-row" style={{ animationDelay: `${1.5 + i * 0.6}s` }}>
            <rect x={70} y={220 + i * 100} width={1060} height={78} rx={14} fill="var(--secondary)" stroke="var(--primary)" strokeWidth={1.5} />
            <text x={100} y={268 + i * 100} fill="var(--foreground)" fontSize={26}>{r.test}</text>
            <text x={1100} y={268 + i * 100} textAnchor="end" fill="var(--primary)" fontSize={26} fontWeight={700}>{r.finding}</text>
          </g>
        ))}
        <Mark x={1112} y={632} s={52} />
      </svg>
    </div>
  );
}
