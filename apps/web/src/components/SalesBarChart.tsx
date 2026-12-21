interface Point {
  date: string;
  sales: number;
  invoices: number;
}

export default function SalesBarChart({ data }: { data: Point[] }) {
  const width = 560;
  const height = 220;
  const padLeft = 48;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const max = Math.max(1, ...data.map((d) => d.sales));
  const slot = data.length > 0 ? innerW / data.length : innerW;
  const barW = Math.max(10, slot * 0.55);
  const ticks = [0, 0.5, 1].map((fraction) => Math.round(max * fraction));

  return (
    <div className='chart-wrap'>
      <svg viewBox={`0 0 ${width} ${height}`} className='bar-chart' role='img' aria-label='Sales in the last 7 days'>
        {ticks.map((tick, index) => {
          const y = padTop + innerH - (tick / max) * innerH;
          return (
            <g key={index}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className='chart-grid' />
              <text x={padLeft - 6} y={y + 4} textAnchor='end' className='chart-axis'>
                ${tick}
              </text>
            </g>
          );
        })}
        {data.map((point, index) => {
          const barH = (point.sales / max) * innerH;
          const x = padLeft + index * slot + (slot - barW) / 2;
          const y = padTop + innerH - barH;
          const label = new Date(`${point.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
          return (
            <g key={point.date}>
              <rect x={x} y={y} width={barW} height={Math.max(1, barH)} rx={4} className='chart-bar'>
                <title>{`${point.date}: $${point.sales.toFixed(2)} (${point.invoices} invoices)`}</title>
              </rect>
              <text x={x + barW / 2} y={height - 12} textAnchor='middle' className='chart-axis'>
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
