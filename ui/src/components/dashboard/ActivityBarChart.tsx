import { useEffect, useRef } from 'react'
import {
  scaleBand,
  scaleLinear,
  select,
  ticks as d3Ticks,
} from 'd3'
import type { WeekPoint } from '../../lib/stats'

interface ActivityBarChartProps {
  data: WeekPoint[]
}

const WIDTH = 640
const HEIGHT = 250
const MARGIN = { top: 20, right: 14, bottom: 36, left: 34 }

export function ActivityBarChart({ data }: ActivityBarChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)

  const total = data.reduce((sum, point) => sum + point.count, 0)

  useEffect(() => {
    const svgElement = svgRef.current
    if (!svgElement) return

    const innerWidth = WIDTH - MARGIN.left - MARGIN.right
    const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom
    const peak = Math.max(...data.map((point) => point.count), 0)
    const yMax = Math.max(4, Math.ceil(peak / 4) * 4)

    const x = scaleBand<string>()
      .domain(data.map((point) => point.label))
      .range([MARGIN.left, MARGIN.left + innerWidth])
      .paddingInner(0.46)
      .paddingOuter(0.23)

    const y = scaleLinear()
      .domain([0, yMax])
      .range([MARGIN.top + innerHeight, MARGIN.top])

    const barWidth = Math.min(38, x.bandwidth())

    const svg = select(svgElement)
      .attr('viewBox', `0 0 ${WIDTH} ${HEIGHT}`)

    const defs = svg
      .selectAll<SVGDefsElement, null>('defs')
      .data([null])
      .join('defs')

    const gradient = defs
      .selectAll<SVGLinearGradientElement, null>('#activity-bar-gradient')
      .data([null])
      .join('linearGradient')
      .attr('id', 'activity-bar-gradient')
      .attr('x1', 0)
      .attr('y1', 0)
      .attr('x2', 0)
      .attr('y2', 1)

    gradient
      .selectAll('stop')
      .data([
        { offset: '0%', opacity: 0.95 },
        { offset: '100%', opacity: 0.5 },
      ])
      .join('stop')
      .attr('offset', (stop) => stop.offset)
      .attr('stop-color', 'var(--primary)')
      .attr('stop-opacity', (stop) => stop.opacity)

    const grid = svg
      .selectAll<SVGGElement, null>('g.chart-grid-lines')
      .data([null])
      .join('g')
      .attr('class', 'chart-grid-lines')

    const ticks = d3Ticks(0, yMax, 4)

    grid
      .selectAll<SVGLineElement, number>('line')
      .data(ticks)
      .join('line')
      .attr('class', 'chart-grid')
      .attr('x1', MARGIN.left)
      .attr('x2', WIDTH - MARGIN.right)
      .attr('y1', (tick) => y(tick))
      .attr('y2', (tick) => y(tick))

    grid
      .selectAll<SVGTextElement, number>('text.chart-axis')
      .data(ticks)
      .join('text')
      .attr('class', 'chart-axis')
      .attr('x', MARGIN.left - 10)
      .attr('y', (tick) => y(tick) + 4)
      .attr('text-anchor', 'end')
      .text((tick) => tick)

    const groups = svg
      .selectAll<SVGGElement, WeekPoint>('g.bar-group')
      .data(data, (point) => point.label)
      .join('g')
      .attr('class', 'bar-group')

    groups
      .selectAll<SVGRectElement, WeekPoint>('rect.bar-rect')
      .data((point) => (point.count > 0 ? [point] : []))
      .join('rect')
      .attr('class', 'bar-rect')
      .attr('x', (point) => (x(point.label) ?? 0) + (x.bandwidth() - barWidth) / 2)
      .attr('y', (point) => y(point.count))
      .attr('width', barWidth)
      .attr('height', (point) => y(0) - y(point.count))
      .attr('rx', Math.min(6, barWidth / 2))
      .style(
        'animation-delay',
        (point) => `${data.findIndex((item) => item.label === point.label) * 45}ms`,
      )
      .selectAll<SVGTitleElement, WeekPoint>('title')
      .data((point) => [point])
      .join('title')
      .text(
        (point) =>
          `${point.range}: ${point.count} application${point.count === 1 ? '' : 's'}`,
      )

    groups
      .selectAll<SVGTextElement, WeekPoint>('text.bar-value')
      .data((point) => (point.count > 0 ? [point] : []))
      .join('text')
      .attr('class', 'bar-value')
      .attr('x', (point) => (x(point.label) ?? 0) + x.bandwidth() / 2)
      .attr('y', (point) => y(point.count) - 7)
      .attr('text-anchor', 'middle')
      .text((point) => point.count)

    groups
      .selectAll<SVGTextElement, WeekPoint>('text.bar-label')
      .data((point) => [point])
      .join('text')
      .attr('class', 'chart-axis bar-label')
      .attr('x', (point) => (x(point.label) ?? 0) + x.bandwidth() / 2)
      .attr('y', HEIGHT - 13)
      .attr('text-anchor', 'middle')
      .text((point) => point.label)
  }, [data])

  return (
    <div className="bar-chart-wrap">
      <svg
        ref={svgRef}
        className="bar-chart"
        role="img"
        aria-label={`${total} applications across the last ${data.length} weeks`}
      />
    </div>
  )
}
