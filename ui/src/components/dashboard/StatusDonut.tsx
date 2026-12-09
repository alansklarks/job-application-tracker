import type { ApplicationStatus } from '../../types'
import { APPLICATION_STATUSES, STATUS_META } from '../../types'
import { EmptyState } from '../ui/Feedback'

interface StatusDonutProps {
  counts: Record<ApplicationStatus, number>
}

const SIZE = 190
const STROKE = 22
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function StatusDonut({ counts }: StatusDonutProps) {
  const total = APPLICATION_STATUSES.reduce(
    (sum, status) => sum + counts[status],
    0,
  )

  if (total === 0) {
    return (
      <EmptyState icon="dashboard" title="No data yet" compact>
        Add applications to see how your pipeline breaks down.
      </EmptyState>
    )
  }

  const fractions = APPLICATION_STATUSES.map(
    (status) => counts[status] / total,
  )
  const segments = APPLICATION_STATUSES.map((status, index) => ({
    status,
    value: counts[status],
    fraction: fractions[index],
    offset: fractions
      .slice(0, index)
      .reduce((sum, fraction) => sum + fraction, 0),
  })).filter((segment) => segment.value > 0)

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: SIZE, height: SIZE }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Status distribution across ${total} applications`}
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--surface-3)"
            strokeWidth={STROKE}
          />
          {segments.map((segment) => {
            const length = segment.fraction * CIRCUMFERENCE
            const dash = Math.max(length - 4, 1)
            return (
              <circle
                key={segment.status}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={STATUS_META[segment.status].color}
                strokeWidth={STROKE}
                strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                strokeDashoffset={-segment.offset * CIRCUMFERENCE}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                className="donut-segment"
              >
                <title>
                  {STATUS_META[segment.status].label}: {segment.value}
                </title>
              </circle>
            )
          })}
          <text x="50%" y="47%" textAnchor="middle" className="donut-total">
            {total}
          </text>
          <text x="50%" y="59%" textAnchor="middle" className="donut-caption">
            applications
          </text>
        </svg>
      </div>

      <ul className="donut-legend">
        {segments.map((segment) => (
          <li key={segment.status}>
            <span
              className="legend-dot"
              style={{ background: STATUS_META[segment.status].color }}
            />
            <span className="legend-label">
              {STATUS_META[segment.status].label}
            </span>
            <span className="legend-count">{segment.value}</span>
            <span className="legend-pct">
              {Math.round(segment.fraction * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
