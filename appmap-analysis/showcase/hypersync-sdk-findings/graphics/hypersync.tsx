/* Scene "target": what a Hypersync, a proof and a cursor are, for someone new to all three.
 * The vendor and the SDK show from frame one; the proof comes in at 2 s, the cursor line at 3.5 s. */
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

export default function Hypersync() {
  return (
    <div className="h-full w-full" style={{ background: "var(--card)" }}>
      <style>{`@keyframes hs-in{from{opacity:0}to{opacity:1}} .hs-late{opacity:0;animation:hs-in .6s ease-out 2s forwards} .hs-later{opacity:0;animation:hs-in .6s ease-out 3.5s forwards}`}</style>
      <svg viewBox="0 0 1200 700" className="h-full w-full" style={{ fontFamily: "var(--font-body)" }} preserveAspectRatio="xMidYMid meet">
        <rect x={60} y={170} width={300} height={220} rx={20} fill="var(--secondary)" stroke="var(--accent)" strokeWidth={2.5} />
        <text x={210} y={255} textAnchor="middle" fill="var(--accent)" fontSize={30} fontWeight={700}>Vendor service</text>
        <text x={210} y={298} textAnchor="middle" fill="var(--foreground)" fontSize={24}>e.g. your identity</text>
        <text x={210} y={330} textAnchor="middle" fill="var(--foreground)" fontSize={24}>provider</text>
        <line x1={360} y1={280} x2={440} y2={280} stroke="var(--primary)" strokeWidth={4} />
        <rect x={440} y={170} width={330} height={220} rx={20} fill="var(--secondary)" stroke="var(--primary)" strokeWidth={2.5} />
        <text x={605} y={250} textAnchor="middle" fill="var(--primary)" fontSize={30} fontWeight={700}>Hypersync SDK</text>
        <text x={605} y={294} textAnchor="middle" fill="var(--foreground)" fontSize={24}>fetches users,</text>
        <text x={605} y={326} textAnchor="middle" fill="var(--foreground)" fontSize={24}>page by page</text>
        <g className="hs-late">
          <line x1={770} y1={280} x2={850} y2={280} stroke="var(--primary)" strokeWidth={4} />
          <rect x={850} y={170} width={290} height={220} rx={20} fill="var(--secondary)" stroke="var(--foreground)" strokeWidth={2.5} />
          <text x={995} y={250} textAnchor="middle" fill="var(--foreground)" fontSize={30} fontWeight={700}>Proof</text>
          <text x={995} y={294} textAnchor="middle" fill="var(--muted-foreground)" fontSize={24}>dated evidence</text>
          <text x={995} y={326} textAnchor="middle" fill="var(--muted-foreground)" fontSize={24}>for an auditor</text>
        </g>
        <g className="hs-later">
          <rect x={60} y={450} width={1080} height={110} rx={16} fill="var(--muted)" />
          <text x={100} y={500} fill="var(--primary)" fontSize={26} fontWeight={700}>Cursor:</text>
          <text x={210} y={500} fill="var(--foreground)" fontSize={26}>the token at the end of each page that says "ask for this next".</text>
          <text x={100} y={538} fill="var(--muted-foreground)" fontSize={24}>No cursor means the list is done.</text>
        </g>
        <Mark x={1112} y={632} s={52} />
      </svg>
    </div>
  );
}
