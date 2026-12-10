import { useEffect, useRef } from 'react'
import { arc, pie, select } from 'd3'
import type { PieArcDatum } from 'd3'
import type { ApplicationStatus } from '../../types'
import { APPLICATION_STATUSES, STATUS_META } from '../../types'
import { EmptyState } from '../ui/Feedback'

interface StatusDonutProps {
  counts: Record<ApplicationStatus, number>
}

interface Segment {
  status: ApplicationStatus
  value: number
  fraction: number
}

const SIZE = 190
const STROKE = 22
const OUTER_RADIUS = (SIZE - STROKE) / 2 + STROKE / 2
const INNER_RADIUS = OUTER_RADIUS - STROKE

export function StatusDonut({ counts }: StatusDonutProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)

  const total = APPLICATION_STATUSES.reduce(
    (sum, status) => sum + counts[status],
    0,
  )

  useEffect(() => {
    const svgElement = svgRef.current
    if (!svgElement || total === 0) return

    const segments: Segment[] = APPLICATION_STATUSES.map((status) => ({
      status,
      value: counts[status],
      fraction: counts[status] / total,
    })).filter((segment) => segment.value > 0)

    const arcPath = arc<PieArcDatum<Segment>>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(OUTER_RADIUS)
      .cornerRadius(2)
      .padAngle(0.04)

    const arcs = pie<Segment>()
      .value((segment) => segment.value)
      .sort(null)(segments)

    const svg = select(svgElement).attr('viewBox', `0 0 ${SIZE} ${SIZE}`)

    svg
      .selectAll<SVGGElement, null>('g.donut-arcs')
      .data([null])
      .join('g')
      .attr('class', 'donut-arcs')
      .attr('transform', `translate(${SIZE / 2}, ${SIZE / 2})`)
      .selectAll<SVGPathElement, PieArcDatum<Segment>>('path.donut-segment')
      .data(arcs, (segment) => segment.data.status)
      .join('path')
      .attr('class', 'donut-segment')
      .attr('fill', (segment) => STATUS_META[segment.data.status].color)
      .attr('d', arcPath)
      .selectAll<SVGTitleElement, PieArcDatum<Segment>>('title')
      .data((segment) => [segment])
      .join('title')
      .text(
        (segment) =>
          `${STATUS_META[segment.data.status].label}: ${segment.data.value}`,
      )

    const labels = svg
      .selectAll<SVGGElement, null>('g.donut-labels')
      .data([null])
      .join('g')
      .attr('class', 'donut-labels')

    labels
      .selectAll<SVGTextElement, null>('text.donut-total')
      .data([null])
      .join('text')
      .attr('class', 'donut-total')
      .attr('x', SIZE / 2)
      .attr('y', SIZE * 0.47)
      .attr('text-anchor', 'middle')
      .text(total)

    labels
      .selectAll<SVGTextElement, null>('text.donut-caption')
      .data([null])
      .join('text')
      .attr('class', 'donut-caption')
      .attr('x', SIZE / 2)
      .attr('y', SIZE * 0.59)
      .attr('text-anchor', 'middle')
      .text('applications')
  }, [counts, total])

  if (total === 0) {
    return (
      <EmptyState icon="dashboard" title="No data yet" compact>
        Add applications to see how your pipeline breaks down.
      </EmptyState>
    )
  }

  const legend = APPLICATION_STATUSES.map((status) => ({
    status,
    value: counts[status],
    fraction: counts[status] / total,
  })).filter((segment) => segment.value > 0)

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: SIZE, height: SIZE }}>
        <svg
          ref={svgRef}
          role="img"
          aria-label={`Status distribution across ${total} applications`}
        />
      </div>

      <ul className="donut-legend">
        {legend.map((segment) => (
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
