import { useId, type ReactNode } from 'react'
import { nestletDiagramSources, nestletRevision, type NestletDiagramKind } from '../../../data/nestlet-diagram-sources'
import { ExternalLink } from '../../shared/external-link'
import { DiagramCanvas, DiagramNode, DiagramWire } from '../diagram-primitives'
import { FlowDiagram, FlowOptions } from '../flow-diagram'

const logo = '/images/nestlet/icon.svg'

function ContractDiagram() {
  return <DiagramCanvas title="FFI and gRPC lead to the same machine service" description="An SDK encodes protobuf messages. By default it passes them through a C interface to the runtime in its own process. With a socket it sends them over gRPC to nestletd. Both reach the same Rust service, which controls the guest agent over a second gRPC connection on virtio-serial." desktopHeight={325} mobileHeight={715}>{({ mobile, arrowId }) => {
    const [sdk, ffi, grpc, service, agent] = mobile
      ? [{ x: 180, y: 50 }, { x: 75, y: 235 }, { x: 285, y: 235 }, { x: 180, y: 420 }, { x: 180, y: 605 }]
      : [{ x: 90, y: 130 }, { x: 330, y: 50 }, { x: 330, y: 215 }, { x: 580, y: 130 }, { x: 810, y: 130 }]
    return <>
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 180 147 C 180 187 75 164 75 204' : 'M 140 130 C 210 130 210 50 280 50'} label="by default" x={mobile ? 65 : 190} y={mobile ? 172 : 66} />
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 180 147 C 180 187 285 164 285 204' : 'M 140 130 C 210 130 210 215 280 215'} label="with a socket" x={mobile ? 295 : 192} y={mobile ? 172 : 212} />
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 75 332 C 75 372 180 349 180 389' : 'M 380 50 C 455 50 455 130 530 130'} />
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 285 332 C 285 372 180 349 180 389' : 'M 380 215 C 455 215 455 130 530 130'} />
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 180 517 V 574' : 'M 630 130 H 760'} label="internal gRPC" x={mobile ? 235 : 695} y={mobile ? 548 : 114} />
      <DiagramNode {...sdk} logos={[logo]} label="Nestlet SDK" detail={['encodes protobuf', 'messages']} />
      <DiagramNode {...ffi} icon="code" label="C interface" detail={['same process', 'no server']} />
      <DiagramNode {...grpc} icon="server" label="nestletd" detail={['gRPC, Unix socket', 'can be shared']} />
      <DiagramNode {...service} icon="config" label="Machine service" detail={['one Rust', 'implementation']} />
      <DiagramNode {...agent} icon="agent" label="Guest agent" detail={['over virtio-serial', 'no network']} />
    </>
  }}</DiagramCanvas>
}

const diagrams: Record<NestletDiagramKind, { caption: string; diagram: ReactNode }> = {
  goal: {
    caption: 'The reason for the project · isolated environments for what Tinfra starts.',
    diagram: <FlowOptions label="Goal and current state" options={[
      {
        name: 'The goal',
        note: 'Each environment gets its own kernel and its own Docker engine, away from the ones on your computer. Not supported yet.',
        title: 'Each test environment is a machine with its own containers',
        description: 'Tinfra asks Nestlet for an environment. Nestlet boots a machine with its own Docker engine, which runs the containers of that environment.',
        nodes: [
          { label: 'Tinfra', detail: ['asks for an', 'environment'], logo: '/images/tinfra/icon.webp' },
          { label: 'Nestlet', detail: ['creates it', 'and removes it'], logo },
          { label: 'Linux machine', detail: ['its own kernel', 'its own Docker'], icon: 'server' },
          { label: 'Containers', detail: ['api, database', 'and cache'], icon: 'snapshot' },
        ],
        wires: ['from a test', 'boot', 'run inside'],
      },
      {
        name: 'What works today',
        note: 'One HTTP service per machine. Nestlet uses its image as the filesystem and forwards its port to localhost, so the test only sees a URL.',
        title: 'Tinfra runs one service image in a Nestlet machine',
        description: 'Tinfra asks Nestlet for a service. Nestlet boots a machine from the service image and forwards its port to the loopback address of the host.',
        nodes: [
          { label: 'Tinfra', detail: ['asks for one', 'HTTP service'], logo: '/images/tinfra/icon.webp' },
          { label: 'Nestlet', detail: ['boots its image', 'without Docker'], logo },
          { label: 'Linux machine', detail: ['its own kernel', 'one service'], icon: 'server' },
          { label: 'Your test', detail: ['receives a URL', 'on localhost'], icon: 'code' },
        ],
        wires: ['from a test', 'boot', 'forward port'],
      },
    ]} />,
  },
  contract: {
    caption: 'The core of the design · the transport changes, the contract and its implementation do not.',
    diagram: <ContractDiagram />,
  },
  bindings: {
    caption: 'Three languages, one C interface · each uses the tool that is natural for it.',
    diagram: <FlowOptions label="SDK language" options={[
      {
        name: 'TypeScript',
        note: 'A native addon turns each call into promises. It is loaded only after its SHA-256 has been checked.',
        title: 'TypeScript reaches the runtime through a Node-API addon',
        description: 'The TypeScript SDK calls a Node-API addon, which calls the C interface of the Rust runtime.',
        nodes: [
          { label: 'TypeScript', detail: ['promises', 'await using'], icon: 'code' },
          { label: 'Node-API addon', detail: ['native module', 'in its own package'], icon: 'config' },
          { label: 'C interface', detail: ['same for all', 'protobuf bytes'], icon: 'merge' },
          { label: 'Rust runtime', detail: ['same process', 'same service'], logo },
        ],
        wires: ['call', 'C call', 'dispatch'],
      },
      {
        name: 'Python',
        note: 'There is no compiled extension to write: ctypes loads the shared library, and asyncio waits on the file descriptors that it offers.',
        title: 'Python reaches the runtime through ctypes',
        description: 'The Python SDK loads the shared library with ctypes and calls the C interface of the Rust runtime.',
        nodes: [
          { label: 'Python', detail: ['asyncio', 'async with'], icon: 'code' },
          { label: 'ctypes', detail: ['shared library', 'inside the wheel'], icon: 'config' },
          { label: 'C interface', detail: ['same for all', 'protobuf bytes'], icon: 'merge' },
          { label: 'Rust runtime', detail: ['same process', 'same service'], logo },
        ],
        wires: ['call', 'C call', 'dispatch'],
      },
      {
        name: 'Go',
        note: 'The runtime is linked into your binary and the engine is embedded in it, so you deploy a single file. The binary grows accordingly.',
        title: 'Go links the runtime into the application',
        description: 'The Go SDK uses cgo to call the C interface of a statically linked Rust runtime.',
        nodes: [
          { label: 'Go', detail: ['contexts', 'and errors'], icon: 'code' },
          { label: 'cgo', detail: ['static library', 'in your binary'], icon: 'config' },
          { label: 'C interface', detail: ['same for all', 'protobuf bytes'], icon: 'merge' },
          { label: 'Rust runtime', detail: ['same process', 'same service'], logo },
        ],
        wires: ['call', 'C call', 'dispatch'],
      },
    ]} />,
  },
  run: {
    caption: 'One command from the CLI · two gRPC connections, one on each side of the host.',
    diagram: <FlowDiagram
      title="A command travels from the terminal to a process inside a guest"
      description="The CLI connects to the Nestlet host over a Unix socket. The host boots a Linux guest and reaches its agent over virtio-serial. The agent starts the command, and its output and exit status return to the terminal."
      nodes={[
        { label: 'Your terminal', detail: 'nestlet run', icon: 'terminal' },
        { label: 'Nestlet host', detail: ['owns the machine', 'starts QEMU'], logo },
        { label: 'Linux guest', detail: ['its own kernel', 'agent inside'], icon: 'server' },
        { label: 'Your command', detail: ['uses the image', 'filesystem'], icon: 'code' },
      ]}
      wires={['gRPC, socket', 'gRPC, serial', 'start']}
      back="output"
    />,
  },
  disk: {
    caption: 'Image preparation · the expensive step happens once, and writes stay private.',
    diagram: <FlowDiagram
      title="An OCI image becomes a reusable disk with one overlay per machine"
      description="A preparation virtual machine applies the image layers to a disk. The disk is stored read-only with a checksum and reused. Each machine writes to its own overlay."
      nodes={[
        { label: 'OCI image', detail: ['compressed layers', 'and configuration'], icon: 'download' },
        { label: 'Preparation VM', detail: ['applies the layers', 'away from the host'], icon: 'server' },
        { label: 'Prepared disk', detail: ['read-only', 'verified on reuse'], icon: 'storage' },
      ]}
      wires={['unpack', 'publish']}
      branches={[
        { label: 'Machine A', detail: ['its own overlay', 'deleted with it'], icon: 'snapshot' },
        { label: 'Machine B', detail: ['its own overlay', 'cannot see A'], icon: 'snapshot' },
      ]}
    />,
  },
  copies: {
    caption: 'Three copies · decide whether you need the files or the running processes.',
    diagram: <FlowOptions label="Kind of copy" options={[
      {
        name: 'Fork',
        note: 'A second machine, right now. Files written before the fork are there; running processes are not. The source keeps running, and destroying either one leaves the other alone.',
        title: 'A fork boots a new machine from a live copy of the disk',
        description: 'The disk of a running machine is captured without stopping it, and a new machine boots from the captured files.',
        nodes: [
          { label: 'Running machine', detail: ['keeps running', 'meanwhile'], icon: 'server' },
          { label: 'Disk, right now', detail: ['files only', 'no name to manage'], icon: 'storage' },
          { label: 'New machine', detail: ['boots from cold', 'no network by default'], icon: 'server' },
        ],
        wires: ['capture', 'boot'],
      },
      {
        name: 'Disk snapshot',
        note: 'A named starting point. It stays on disk until you remove it, so another program can start from it tomorrow with Machine.start({ snapshot: "ready" }), even if the image has been deleted.',
        title: 'A disk snapshot keeps the files under a name',
        description: 'The disk of a running machine is saved under a name. Machines started later boot from those files with their own resources.',
        nodes: [
          { label: 'Running machine', detail: ['keeps running', 'meanwhile'], icon: 'server' },
          { label: 'Named snapshot', detail: ['files only', 'stays until removed'], icon: 'storage' },
          { label: 'New machine', detail: ['boots from cold', 'any later run'], icon: 'server' },
        ],
        wires: ['save', 'boot'],
      },
      {
        name: 'Memory snapshot',
        note: 'Processes continue exactly where they were. The restored machine has no network and shares its machine ID and SSH host keys with the source. It lasts only as long as the runtime or host that took it.',
        title: 'A memory snapshot continues the running processes',
        description: 'The disk and memory of a system-disk machine are saved together. A restore continues its processes instead of booting.',
        nodes: [
          { label: 'Running machine', detail: ['system disk', 'without a network'], icon: 'server' },
          { label: 'Disk + memory', detail: ['processes included', 'secrets included'], icon: 'snapshot' },
          { label: 'Restored machine', detail: ['does not boot', 'shared identity'], icon: 'server' },
        ],
        wires: ['save', 'continue'],
      },
    ]} />,
  },
  ownership: {
    caption: 'Ownership on a shared host · a broken connection is enough to trigger cleanup.',
    diagram: <FlowDiagram
      title="A machine is reclaimed after its owner disappears"
      description="The program holds an owner stream open. When the process dies the stream ends, a grace period starts, and the host stops the virtual machine before releasing its disks and network."
      nodes={[
        { label: 'Your program', detail: ['holds a stream', 'for each machine'], icon: 'code' },
        { label: 'Nestlet host', detail: ['sees the stream end', 'no client timer'], logo },
        { label: 'Grace period', detail: ['3 s by default', 'then it expires'], icon: 'clock' },
        { label: 'Reclaimed', detail: ['stop the VM first', 'then free its disks'], icon: 'storage' },
      ]}
      wires={['process dies', 'no owner', 'clean up']}
    />,
  },
}

export function NestletArticleDiagram({ kind }: { kind: NestletDiagramKind }) {
  const id = useId()
  const { caption, diagram } = diagrams[kind]
  return <figure data-nestlet-diagram={kind} aria-labelledby={id} className="my-[32px] border-y border-line py-[26px] max-[641px]:my-[26px] max-[641px]:py-[20px]">
    {diagram}
    <figcaption id={id} className="mt-[18px] text-[11px] leading-[1.8] text-muted">{caption}</figcaption>
    <details className="mt-[10px] text-[10px] leading-[1.8] text-muted"><summary className="w-fit cursor-pointer hover:text-heading">{kind === 'goal' ? 'Plans in the repository' : 'Implementation on main'}</summary><div className="mt-[10px] flex flex-wrap gap-x-[18px] gap-y-[7px]">{nestletDiagramSources[kind].map(source => <ExternalLink key={`${source.path}:${source.line}`} href={`https://github.com/Luqueee/nestlet/blob/${nestletRevision}/${source.path}#L${source.line}-L${source.endLine}`}>{source.label} ↗</ExternalLink>)}</div></details>
  </figure>
}
