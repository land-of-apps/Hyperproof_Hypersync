/* Scene "tests": the seven new tests. The list shows from frame one; the mock vendor comes in at 2 s. */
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

const TESTS = [
  "builds a proof from a two-page list",
  "the vendor repeats its cursor",
  "the same, one page at a time",
  "the user picker, one page at a time",
  "the vendor says slow down (429)",
  "the vendor rejects the token (401)",
  "the vendor sends a reply that is not data",
];

export default function ScenarioTests() {
  return (
    <div className="h-full w-full" style={{ background: "var(--card)" }}>
      <style>{`@keyframes st-in{from{opacity:0}to{opacity:1}} .st-late{opacity:0;animation:st-in .6s ease-out 2s forwards}`}</style>
      <svg viewBox="0 0 1200 700" className="h-full w-full" style={{ fontFamily: "var(--font-body)" }} preserveAspectRatio="xMidYMid meet">
        <text x={70} y={100} fill="var(--foreground)" fontSize={40} fontWeight={800}>7 new tests</text>
        {TESTS.map((t, i) => (
          <g key={i}>
            <rect x={70} y={130 + i * 70} width={640} height={56} rx={12} fill="var(--secondary)" stroke="var(--border)" strokeWidth={1.2} />
            <text x={96} y={166 + i * 70} fill="var(--foreground)" fontSize={24}>{t}</text>
          </g>
        ))}
        <g className="st-late">
          <line x1={710} y1={360} x2={800} y2={360} stroke="var(--primary)" strokeWidth={4} />
          <rect x={800} y={250} width={330} height={220} rx={20} fill="var(--secondary)" stroke="var(--accent)" strokeWidth={2.5} />
          <text x={965} y={335} textAnchor="middle" fill="var(--accent)" fontSize={30} fontWeight={700}>Mock vendor</text>
          <text x={965} y={378} textAnchor="middle" fill="var(--foreground)" fontSize={24}>real web requests,</text>
          <text x={965} y={410} textAnchor="middle" fill="var(--foreground)" fontSize={24}>same machine</text>
        </g>
        <Mark x={1112} y={632} s={52} />
      </svg>
    </div>
  );
}
