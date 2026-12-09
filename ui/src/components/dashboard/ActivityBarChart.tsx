import type { WeekPoint } from '../../lib/stats'

interface ActivityBarChartProps {
  data: WeekPoint[]
}

const WIDTH = 640
const HEIGHT = 250
const MARGIN = { top: 20, right: 14, bottom: 36, left: 34 }

export function ActivityBarChart({ data }: ActivityBarChartProps) {
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const peak = Math.max(...data.map((point) => point.count), 0)
  const yMax = Math.max(4, Math.ceil(peak / 4) * 4)
  const ticks = [0, yMax / 4, yMax / 2, (yMax * 3) / 4, yMax]
  const slot = innerWidth / data.length
  const barWidth = Math.min(38, slot * 0.54)
  const total = data.reduce((sum, point) => sum + point.count, 0)

  const yPosition = (value: number) =>
    MARGIN.top + innerHeight - (value / yMax) * innerHeight

  return (
    <div className="bar-chart-wrap">
      <svg
        className="bar-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${total} applications across the last ${data.length} weeks`}
      >
        <defs>
          <linearGradient id="activity-bar-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={yPosition(tick)}
              y2={yPosition(tick)}
              className="chart-grid"
            />
            <text
              x={MARGIN.left - 10}
              y={yPosition(tick) + 4}
              textAnchor="end"
              className="chart-axis"
            >
              {tick}
            </text>
          </g>
        ))}

        {data.map((point, index) => {
          const x = MARGIN.left + slot * index + (slot - barWidth) / 2
          const barHeight = (point.count / yMax) * innerHeight
          const y = MARGIN.top + innerHeight - barHeight

          return (
            <g key={point.label}>
              {point.count > 0 ? (
                <>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={Math.min(6, barWidth / 2)}
                    className="bar-rect"
                    style={{ animationDelay: `${index * 45}ms` }}
                  >
                    <title>
                      {point.range}: {point.count} application
                      {point.count === 1 ? '' : 's'}
                    </title>
                  </rect>
                  <text
                    x={x + barWidth / 2}
                    y={y - 7}
                    textAnchor="middle"
                    className="bar-value"
                  >
                    {point.count}
                  </text>
                </>
              ) : null}
              <text
                x={x + barWidth / 2}
                y={HEIGHT - 13}
                textAnchor="middle"
                className="chart-axis"
              >
                {point.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
