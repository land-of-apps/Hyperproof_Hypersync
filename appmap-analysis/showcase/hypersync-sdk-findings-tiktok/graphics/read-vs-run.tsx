/* Scene "why": reading the paging loop vs running it. The left panel shows from frame one; the right comes in at 2.5 s. */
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

export default function ReadVsRun() {
  return (
    <div className="h-full w-full" style={{ background: "var(--card)" }}>
      <style>{`@keyframes rvr-in{from{opacity:0}to{opacity:1}} .rvr-late{opacity:0;animation:rvr-in .6s ease-out 2.5s forwards}`}</style>
      <svg viewBox="0 0 1200 700" className="h-full w-full" style={{ fontFamily: "var(--font-body)" }} preserveAspectRatio="xMidYMid meet">
        <rect x={60} y={90} width={510} height={500} rx={20} fill="var(--secondary)" stroke="var(--border)" strokeWidth={1.5} />
        <text x={100} y={160} fill="var(--muted-foreground)" fontSize={26} fontWeight={700}>READING THE CODE</text>
        <text x={100} y={240} fill="var(--foreground)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">do {"{"}</text>
        <text x={130} y={284} fill="var(--foreground)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">ask for a page</text>
        <text x={100} y={328} fill="var(--foreground)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">{"}"} while (cursor)</text>
        <text x={100} y={420} fill="var(--muted-foreground)" fontSize={26}>"Stops when the vendor</text>
        <text x={100} y={458} fill="var(--muted-foreground)" fontSize={26}>sends no cursor."</text>
        <text x={100} y={530} fill="var(--accent)" fontSize={26} fontWeight={700}>But what if it never does?</text>
        <g className="rvr-late">
          <rect x={630} y={90} width={510} height={500} rx={20} fill="var(--secondary)" stroke="var(--primary)" strokeWidth={2.5} />
          <text x={670} y={160} fill="var(--primary)" fontSize={26} fontWeight={700}>RUNNING IT WITH APPMAP</text>
          <text x={670} y={240} fill="var(--foreground)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">GET /users  → next: page2</text>
          <text x={670} y={290} fill="var(--accent)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">GET page2   → next: page2</text>
          <text x={670} y={340} fill="var(--accent)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">GET page2   → next: page2</text>
          <text x={670} y={390} fill="var(--muted-foreground)" fontSize={24} fontFamily="ui-monospace, Menlo, monospace">… 25 requests</text>
          <text x={670} y={480} fill="var(--foreground)" fontSize={26} fontWeight={700}>Proof: Ada, Ada, Ada…</text>
        </g>
        <Mark x={1112} y={632} s={52} />
      </svg>
    </div>
  );
}
