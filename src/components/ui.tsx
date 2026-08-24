/** Shared UI primitives. */
import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  SENTIMENT_COLORS,
  SENTIMENT_LABELS,
} from "../core/types";
import type { FeedbackCategory, Sentiment } from "../core/types";

export function CategoryBadge({ category }: { category: FeedbackCategory }) {
  const color = CATEGORY_COLORS[category];
  return (
    <span className="badge" style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      <span className="dot" style={{ background: color }} />
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function SentimentBadge({ sentiment }: { sentiment: Sentiment }) {
  const color = SENTIMENT_COLORS[sentiment];
  return (
    <span className="badge" style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      <span className="dot" style={{ background: color }} />
      {SENTIMENT_LABELS[sentiment]}
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.8 ? "var(--ok)" : value >= 0.6 ? "var(--warn)" : "var(--danger)";
  return (
    <span className="confidence" title={`Confidence ${pct}%`}>
      <span className="confidence-track">
        <span className="confidence-fill" style={{ width: `${pct}%`, background: color }} />
      </span>
      <span className="confidence-num">{pct}%</span>
    </span>
  );
}

/** Animated number that counts up when scrolled into view. */
export function Counter({
  value,
  format,
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!inView || reduced) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const t = Math.min((now - start) / 900, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced, value]);

  const shown = format ? format(display) : Math.round(display).toString();
  return <span ref={ref}>{shown}</span>;
}

/** SVG donut chart for category distribution. */
export function CategoryDonut({
  data,
}: {
  data: { category: FeedbackCategory; count: number }[];
}) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  const size = 132;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Category distribution">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--bg-2)" strokeWidth={stroke} />
        {data.map(({ category, count }) => {
          const frac = count / total;
          const dash = frac * c;
          const el = (
            <circle
              key={category}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              style={{ stroke: CATEGORY_COLORS[category] }}
              strokeWidth={stroke}
              strokeDasharray={`${Math.max(dash - 2, 0)} ${c - dash + 2}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
        <text
          x="50%"
          y="47%"
          textAnchor="middle"
          fontFamily="Manrope Variable, sans-serif"
          fontWeight="700"
          fontSize="22"
          fill="var(--text-hi)"
        >
          {total}
        </text>
        <text
          x="50%"
          y="61%"
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize="8.5"
          letterSpacing="1"
          fill="var(--text-low)"
        >
          ITEMS
        </text>
      </svg>
      <div className="donut-legend">
        {data.map(({ category, count }) => (
          <div className="legend-item" key={category}>
            <span className="legend-swatch" style={{ background: CATEGORY_COLORS[category] }} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {CATEGORY_LABELS[category]}
            </span>
            <span className="legend-num">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  tag,
  children,
}: {
  title: string;
  tag?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card">
      <h2 className="card-title">
        {title}
        {tag ? <span className="mono-tag">{tag}</span> : null}
      </h2>
      {children}
    </section>
  );
}
