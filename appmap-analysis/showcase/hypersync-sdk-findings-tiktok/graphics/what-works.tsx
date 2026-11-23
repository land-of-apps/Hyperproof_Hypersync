/* Scene "works": what the traces show already working. The heading shows from frame one; rows come in from 1 s. */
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
  { what: "The vendor says slow down (429)", result: "a retry, with the wait time" },
  { what: "The vendor rejects the token (401)", result: "reported, token never shown" },
  { what: "The reply is not data", result: "reported as an error" },
];

export default function WhatWorks() {
  return (
    <div className="h-full w-full" style={{ background: "var(--card)" }}>
      <style>{`@keyframes ww-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}} .ww-row{opacity:0;animation:ww-in .45s ease-out forwards}`}</style>
      <svg viewBox="0 0 1200 700" className="h-full w-full" style={{ fontFamily: "var(--font-body)" }} preserveAspectRatio="xMidYMid meet">
        <text x={70} y={120} fill="var(--foreground)" fontSize={42} fontWeight={800}>Already working</text>
        <text x={70} y={170} fill="var(--muted-foreground)" fontSize={24}>kept as gold traces, to compare future changes against</text>
        {ROWS.map((r, i) => (
          <g key={i} className="ww-row" style={{ animationDelay: `${1 + i * 0.6}s` }}>
            <rect x={70} y={220 + i * 110} width={1060} height={86} rx={14} fill="var(--secondary)" stroke="var(--border)" strokeWidth={1.5} />
            <circle cx={115} cy={263 + i * 110} r={18} fill="#5fd39a" />
            <path d={`M106 ${263 + i * 110} l7 7 l12 -14`} stroke="var(--background)" strokeWidth={4} fill="none" />
            <text x={150} y={272 + i * 110} fill="var(--foreground)" fontSize={26}>{r.what}</text>
            <text x={1100} y={272 + i * 110} textAnchor="end" fill="var(--accent)" fontSize={24}>{r.result}</text>
          </g>
        ))}
        <Mark x={1112} y={632} s={52} />
      </svg>
    </div>
  );
}
