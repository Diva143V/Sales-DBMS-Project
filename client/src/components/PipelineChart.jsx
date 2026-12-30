import React, { useState } from 'react';

const SEGMENTS = [
  { key: 'booked', label: 'Booked', color: '#16A34A' },
  { key: 'open_inquiries', label: 'Open inquiries', color: '#1B6E86' },
  { key: 'follow_ups', label: 'Follow-ups', color: '#D99A00' },
  { key: 'lost', label: 'Lost', color: '#8D6E63' }
];

export function PipelineChart({ kpis, onSelectSegment }) {
  const [hovered, setHovered] = useState(null);

  if (!kpis) return null;

  const total = Math.max(kpis.total_contacts || 0, 1);
  const bookedRate = Math.round(((kpis.booked || 0) / total) * 100);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  const arcs = SEGMENTS.map((seg) => {
    const value = kpis[seg.key] || 0;
    const fraction = value / total;
    const length = fraction * circumference;
    const dashOffset = -offsetAcc;
    offsetAcc += length;
    return { ...seg, value, fraction, length, dashOffset };
  });

  const activeSeg = hovered ? arcs.find((a) => a.key === hovered) : null;

  return (
    <div className="chart-wrap">
      <div className="donut-box">
        <svg viewBox="0 0 148 148" className="donut-svg" role="img" aria-label="Pipeline status distribution chart">
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="#E2ECEA"
            strokeWidth="16"
          />
          {arcs.map((arc) => (
            arc.value > 0 && (
              <circle
                key={arc.key}
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={hovered === arc.key ? 19 : 16}
                strokeDasharray={`${arc.length} ${circumference}`}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                transform="rotate(-90 74 74)"
                className="donut-arc"
                onMouseEnter={() => setHovered(arc.key)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectSegment(arc.key)}
              />
            )
          ))}
        </svg>
        <div className="donut-center">
          <span className="donut-num">{activeSeg ? activeSeg.value : `${bookedRate}%`}</span>
          <span className="donut-cap">{activeSeg ? activeSeg.label : 'Booked rate'}</span>
        </div>
      </div>

      <div className="chart-legend">
        {arcs.map((arc) => (
          <button
            key={arc.key}
            type="button"
            className={`legend-row ${hovered === arc.key ? 'active' : ''}`}
            onMouseEnter={() => setHovered(arc.key)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onSelectSegment(arc.key)}
          >
            <span className="legend-dot" style={{ background: arc.color }} aria-hidden="true" />
            <span className="legend-label">{arc.label}</span>
            <span className="legend-val">{arc.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
