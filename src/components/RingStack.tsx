import type { ColorKey } from "../model";

export type RingProgress = { id: string; color: ColorKey; progress: number; label: string };

type Props = {
  rings: RingProgress[];
  size: number;
  stroke: number;
  gap: number;
  center?: React.ReactNode;
  title?: string;
};

/**
 * Concentric progress rings. Past 100%, a ring keeps going for a second lap,
 * drawn slightly darker so the overlap stays visible.
 */
export function RingStack({ rings, size, stroke, gap, center, title }: Props) {
  const half = size / 2;
  return (
    <div className="ring-stack" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label={title}>
        {title && <title>{title}</title>}
        <g transform={`rotate(-90 ${half} ${half})`}>
          {rings.map((ring, i) => {
            const r = half - stroke / 2 - i * (stroke + gap);
            if (r <= stroke / 2) return null;
            const c = 2 * Math.PI * r;
            const first = Math.min(Math.max(ring.progress, 0), 1);
            const lap = Math.min(Math.max(ring.progress - 1, 0), 1);
            const color = `var(--ring-${ring.color})`;
            return (
              <g key={ring.id}>
                <circle cx={half} cy={half} r={r} fill="none" stroke={color} strokeOpacity={0.16} strokeWidth={stroke} />
                {first > 0 && (
                  <circle
                    className="arc"
                    cx={half}
                    cy={half}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={`${c * first} ${c}`}
                  />
                )}
                {lap > 0 && (
                  <circle
                    className="arc lap"
                    cx={half}
                    cy={half}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={`${c * lap} ${c}`}
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>
      {center && <div className="ring-center">{center}</div>}
    </div>
  );
}
