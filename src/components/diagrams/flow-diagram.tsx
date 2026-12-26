import { useState, type ReactNode } from 'react'
import { DiagramCanvas, DiagramNode, DiagramWire } from './diagram-primitives'

export type FlowNode = { label: string; detail: string | string[]; icon?: string; logo?: string; muted?: boolean }
export type Flow = {
  title: string
  description: string
  /** Two to four steps, or two to three when the flow ends in `branches`. */
  nodes: FlowNode[]
  /** One label per connection between consecutive steps. */
  wires: string[]
  branches?: [FlowNode, FlowNode]
  /** Label of a wire from the last of four steps back to the first. */
  back?: string
}

type Point = { x: number; y: number }

const desktopColumns: Record<number, number[]> = { 3: [120, 450, 780], 4: [100, 333, 567, 800] }

function mobilePoints(count: number, branched: boolean): Point[] {
  const third = branched || count === 3 ? 180 : 285
  return [{ x: 75, y: 55 }, { x: 285, y: 55 }, { x: third, y: 235 }, { x: 75, y: 235 }].slice(0, count)
}

function FlowStep({ node: { logo, ...node }, at }: { node: FlowNode; at: Point }) {
  return <DiagramNode {...node} {...at} logos={logo ? [logo] : undefined} />
}

function mobileWire(from: Point, to: Point) {
  if (from.y === to.y) return from.x < to.x ? `M ${from.x + 44} ${from.y} H ${to.x - 44}` : `M ${from.x - 44} ${from.y} H ${to.x + 44}`
  const top = from.y + 97
  const bottom = to.y - 31
  return from.x === to.x ? `M ${from.x} ${top} V ${bottom}` : `M ${from.x} ${top} C ${from.x} ${top + 40} ${to.x} ${bottom - 40} ${to.x} ${bottom}`
}

/** Left-to-right steps on desktop, a two-column path on mobile. */
export function FlowDiagram({ title, description, nodes, wires, branches, back }: Flow) {
  const columns = desktopColumns[nodes.length + (branches ? 1 : 0)]
  const mobileRows = nodes.length > 2 ? 235 : 55
  return <DiagramCanvas title={title} description={description} desktopHeight={branches ? 325 : back ? 245 : 180} mobileHeight={branches ? mobileRows + 290 : 340}>{({ mobile, arrowId }) => {
    const points = mobile ? mobilePoints(nodes.length, !!branches) : nodes.map((_, index) => ({ x: columns[index], y: branches ? 130 : 65 }))
    const last = points[points.length - 1]
    const ends = mobile
      ? [{ x: 75, y: last.y + 185 }, { x: 285, y: last.y + 185 }]
      : [{ x: columns[nodes.length], y: 50 }, { x: columns[nodes.length], y: 215 }]
    return <>
      {wires.map((label, index) => {
        const from = points[index]
        const to = points[index + 1]
        const turns = mobile && from.y !== to.y
        return <DiagramWire
          key={index}
          arrowId={arrowId}
          d={mobile ? mobileWire(from, to) : `M ${from.x + 50} ${from.y} H ${to.x - 50}`}
          label={label}
          x={turns ? (from.x === to.x ? 215 : 155) : (from.x + to.x) / 2}
          y={turns ? 183 : from.y - 16}
          active={!nodes[index + 1].muted}
          dashed={nodes[index + 1].muted}
        />
      })}
      {branches && ends.map((end, index) => <DiagramWire
        key={index}
        arrowId={arrowId}
        d={mobile ? mobileWire(last, end) : `M ${last.x + 50} ${last.y} C ${last.x + 120} ${last.y} ${end.x - 120} ${end.y} ${end.x - 50} ${end.y}`}
      />)}
      {back && <DiagramWire
        arrowId={arrowId}
        d={mobile ? 'M 75 204 V 160' : `M ${last.x} 170 C ${last.x} 222 ${points[0].x} 222 ${points[0].x} 172`}
        label={back}
        x={mobile ? 125 : 450}
        y={mobile ? 187 : 232}
        dashed
      />}
      {nodes.map((node, index) => <FlowStep key={index} node={node} at={points[index]} />)}
      {branches?.map((node, index) => <FlowStep key={index} node={node} at={ends[index]} />)}
    </>
  }}</DiagramCanvas>
}

/** The same drawing for several cases, with a sentence that explains the selected one. */
export function FlowOptions({ label, options }: { label: string; options: (Flow & { name: string; note: ReactNode })[] }) {
  const [selected, setSelected] = useState(0)
  const { name: _, note, ...flow } = options[selected]
  return <div>
    <div role="group" aria-label={label} className="mb-5 flex flex-wrap justify-center gap-2">{options.map(({ name }, index) => <button key={name} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)} className={`cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors ${selected === index ? 'border-accent/40 bg-soft text-heading' : 'border-line text-muted hover:text-heading'}`}>{name}</button>)}</div>
    <FlowDiagram {...flow} />
    <p aria-live="polite" className="mx-auto mt-3 mb-0 max-w-[620px] text-center text-xs leading-relaxed text-muted">{note}</p>
  </div>
}
