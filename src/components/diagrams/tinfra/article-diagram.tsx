import { useId, type ReactNode } from 'react'
import { tinfraDiagramSources, tinfraRevision, type TinfraDiagramKind } from '../../../data/tinfra-diagram-sources'
import { ExternalLink } from '../../shared/external-link'
import { DiagramCanvas, DiagramNode, DiagramWire } from '../diagram-primitives'
import { FlowDiagram, FlowOptions } from '../flow-diagram'

const logo = '/images/tinfra/icon.webp'
const postgres = 'https://svgl.app/library/postgresql.svg'
const dockerLogo = 'https://svgl.app/library/docker.svg'

function LifecycleDiagram() {
  return <DiagramCanvas title="Resources start in dependency order and are released in reverse" description="The database starts first. When it is ready its URL is given to the API. When the API is ready the test runs. Afterwards the API is released before the database." desktopHeight={250} mobileHeight={500}>{({ mobile, arrowId }) => {
    const [db, api, test] = mobile ? [{ x: 180, y: 55 }, { x: 180, y: 225 }, { x: 180, y: 395 }] : [{ x: 120, y: 65 }, { x: 450, y: 65 }, { x: 780, y: 65 }]
    return <>
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 165 152 V 194' : 'M 170 65 H 400'} label="ready → url" x={mobile ? 115 : 285} y={mobile ? 177 : 49} />
      <DiagramWire arrowId={arrowId} d={mobile ? 'M 165 322 V 364' : 'M 500 65 H 730'} label="ready → url" x={mobile ? 115 : 615} y={mobile ? 347 : 49} />
      <DiagramWire arrowId={arrowId} dashed d={mobile ? 'M 195 364 V 322' : 'M 780 170 C 780 215 465 215 465 172'} label="1. release" x={mobile ? 240 : 622} y={mobile ? 347 : 228} />
      <DiagramWire arrowId={arrowId} dashed d={mobile ? 'M 195 194 V 152' : 'M 435 170 C 435 215 120 215 120 172'} label="2. release" x={mobile ? 240 : 278} y={mobile ? 177 : 228} />
      <DiagramNode {...db} logos={[postgres]} label="db" detail={['PostgreSQL container', 'accepts connections']} />
      <DiagramNode {...api} icon="server" label="api" detail={['your service', '/health answers']} />
      <DiagramNode {...test} icon="code" label="Your test" detail={['asks only for api', 'pass or fail']} />
    </>
  }}</DiagramCanvas>
}

const diagrams: Record<TinfraDiagramKind, { caption: string; diagram: ReactNode }> = {
  adoption: {
    caption: 'Levels of use · your service is the same one every time.',
    diagram: <FlowOptions label="Level of use" options={[
      {
        name: 'Only a client',
        note: 'No configuration file and nothing to manage. You add one import to a test you already have.',
        title: 'A test calls a running service with a Tinfra client',
        description: 'An existing test uses the Tinfra HTTP client to call a service that is already running. Tinfra manages nothing else.',
        nodes: [
          { label: 'Your test', detail: ['in the runner', 'you already use'], icon: 'code' },
          { label: 'http.client()', detail: ['just a base URL', 'no config file'], logo },
          { label: 'Your service', detail: ['you started it', 'code unchanged'], icon: 'server' },
        ],
        wires: ['call', 'HTTP'],
      },
      {
        name: 'Borrow',
        note: 'Declare something that already exists, such as a shared test server. Tests can ask for it by name, and Tinfra never stops it.',
        title: 'A test uses a service that Tinfra borrows',
        description: 'The configuration declares an external URL. Tests ask for it by name and Tinfra does not start or stop the service.',
        nodes: [
          { label: 'Your test', detail: ['asks for it', 'by name'], icon: 'code' },
          { label: 'external()', detail: ['hands over', 'the URL'], logo },
          { label: 'Your service', detail: ['still running', 'after the tests'], icon: 'server' },
        ],
        wires: ['needs', 'borrows'],
      },
      {
        name: 'Start it',
        note: 'Tinfra runs the command you already use, together with what the service depends on, and cleans up at the end. A contract is not required.',
        title: 'Tinfra starts and stops the service for the test',
        description: 'The configuration declares the command, port and readiness check of the service. Tinfra starts it, waits for it and releases it after the tests.',
        nodes: [
          { label: 'Your test', detail: ['asks for it', 'by name'], icon: 'code' },
          { label: 'service()', detail: ['command, port', 'and readiness'], logo },
          { label: 'Your service', detail: ['started, then', 'released'], icon: 'server' },
        ],
        wires: ['needs', 'manages'],
      },
      {
        name: 'Add a contract',
        note: 'Write it by hand for one operation, or generate it from the code or from OpenAPI. Everything outside the contract still works with fetch.',
        title: 'A contract adds a typed client to the same service',
        description: 'A handwritten or generated contract gives the test a typed client that validates requests and replies of the same unchanged service.',
        nodes: [
          { label: 'Your test', detail: ['calls typed', 'operations'], icon: 'code' },
          { label: 'Contract', detail: ['by hand or', 'generated'], logo },
          { label: 'Your service', detail: ['checked replies', 'code unchanged'], icon: 'server' },
        ],
        wires: ['client', 'validates'],
      },
    ]} />,
  },
  lifecycle: {
    caption: 'The life of a session · dependents always go away before what they depend on.',
    diagram: <LifecycleDiagram />,
  },
  processes: {
    caption: 'Sharing across workers · values cross the process boundary, connections do not.',
    diagram: <FlowDiagram
      title="One process owns the resources and workers attach to them"
      description="The tinfra test process starts every shared resource and passes plain text outputs to the test workers. Each worker rebuilds its clients and does not start or stop the shared resources."
      nodes={[
        { label: 'tinfra test', detail: ['starts resources', 'and releases them'], logo },
        { label: 'Outputs', detail: ['URLs and ports', 'plain text only'], icon: 'file' },
      ]}
      wires={['when ready']}
      branches={[
        { label: 'Worker A', detail: ['its own clients', 'same database server'], icon: 'code' },
        { label: 'Worker B', detail: ['its own clients', 'same database server'], icon: 'code' },
      ]}
    />,
  },
  isolation: {
    caption: 'Isolation per test · the server is shared, the data and its services are not.',
    diagram: <FlowDiagram
      title="Each test gets a copy of a migrated template database"
      description="One PostgreSQL server runs for the session. Migrations run once on a template database. Each test receives a private copy and its own instance of the services that use it."
      nodes={[
        { label: 'PostgreSQL', detail: ['one container', 'for the session'], logo: postgres },
        { label: 'Template', detail: ['migrated once', 'no test uses it'], icon: 'storage' },
      ]}
      wires={['migrate']}
      branches={[
        { label: 'Test A', detail: ['private database', 'and its own api'], icon: 'snapshot' },
        { label: 'Test B', detail: ['private database', 'and its own api'], icon: 'snapshot' },
      ]}
    />,
  },
  engines: {
    caption: 'Container engines · the test asks for a resource and never knows which engine started it.',
    diagram: <FlowOptions label="Container engine" options={[
      {
        name: 'docker()',
        note: 'The default engine. It uses the docker command, or the Engine API with via: \'api\'. It also starts the helper that cleans up after a crash.',
        title: 'The Docker engine starts a resource',
        description: 'A resource declares its image, port and readiness check. The Docker engine starts the container and the test receives its URL once the check passes.',
        nodes: [
          { label: 'postgres()', detail: ['image, port', 'readiness check'], logo: postgres },
          { label: 'docker()', detail: ['docker command', 'or Engine API'], logo: dockerLogo },
          { label: 'Container', detail: ['random port', 'on 127.0.0.1'], icon: 'storage' },
          { label: 'Your test', detail: ['receives a URL', 'when it is ready'], icon: 'code' },
        ],
        wires: ['declare', 'start', 'ready → url'],
      },
      {
        name: 'testcontainers()',
        note: 'The same resource with another engine. Only the line that registers it changes.',
        title: 'The Testcontainers engine starts the same resource',
        description: 'The same resource declaration is started through the Testcontainers library, and the test receives the same kind of URL.',
        nodes: [
          { label: 'postgres()', detail: ['same resource', 'same options'], logo: postgres },
          { label: 'testcontainers()', detail: ['the library', 'starts it'], icon: 'snapshot' },
          { label: 'Container', detail: ['random port', 'on 127.0.0.1'], icon: 'storage' },
          { label: 'Your test', detail: ['receives a URL', 'when it is ready'], icon: 'code' },
        ],
        wires: ['declare', 'start', 'ready → url'],
      },
      {
        name: 'compose()',
        note: 'Here the resources come from your file. Services of one session share a stack, and it is removed with its volumes when the last one is released.',
        title: 'An existing Compose file becomes the resources of a test',
        description: 'Tinfra reads the service names and ports of a Compose file. The real docker compose starts the stack under a project name for the session, and the test receives the host and port.',
        nodes: [
          { label: 'compose.yaml', detail: ['services you', 'already describe'], icon: 'file' },
          { label: 'compose()', detail: ['reads names', 'and ports'], logo },
          { label: 'docker compose', detail: ['one stack', 'per session'], logo: dockerLogo },
          { label: 'Your test', detail: ['receives a host', 'and random port'], icon: 'code' },
        ],
        wires: ['read', 'up --wait', 'host, port'],
      },
    ]} />,
  },
  sources: {
    caption: 'Where a contract comes from · four kinds of evidence, one format at the end.',
    diagram: <FlowOptions label="Contract source" options={[
      {
        name: 'Gin and Fiber',
        note: 'Go types carry a lot: field names, which are required and, with Gin, limits such as min and max. This analysis needs Go installed.',
        title: 'Go services are read with the Go type checker',
        description: 'A helper written in Go loads the package with its types, finds the selected routes and turns their structs into schemas.',
        nodes: [
          { label: 'Go code', detail: ['routes, structs', 'and tags'], icon: 'code' },
          { label: 'Go helper', detail: ['uses the Go', 'type checker'], icon: 'terminal' },
          { label: 'Contract', detail: ['routes, inputs', 'and replies'], icon: 'file' },
        ],
        wires: ['load types', 'convert'],
      },
      {
        name: 'Fastify',
        note: 'Fastify routes already declare their schemas, so Tinfra reads those and does not need to understand the handler.',
        title: 'Fastify routes already declare schemas',
        description: 'Tinfra finds the selected route in the TypeScript or JavaScript source and reads the JSON Schemas declared for its inputs and replies.',
        nodes: [
          { label: 'Fastify route', detail: ['with its', 'declared schema'], icon: 'code' },
          { label: 'Tinfra', detail: ['ignores the', 'handler body'], logo },
          { label: 'Contract', detail: ['routes, inputs', 'and replies'], icon: 'file' },
        ],
        wires: ['find route', 'copy'],
      },
      {
        name: 'Express',
        note: 'There is no schema to read, so the handler itself is the evidence. A field counts only if the code rejects a wrong value before using it.',
        title: 'Express handlers are read for what they check',
        description: 'Tinfra reads the handler of the selected route, the checks that reject a bad request and the replies it sends.',
        nodes: [
          { label: 'Express handler', detail: ['early checks', 'and res.json'], icon: 'code' },
          { label: 'Tinfra', detail: ['follows checks', 'and replies'], logo },
          { label: 'Contract', detail: ['only what the', 'code proves'], icon: 'file' },
        ],
        wires: ['find route', 'prove'],
      },
      {
        name: 'OpenAPI',
        note: 'It works for a service in any language. Here the evidence is the document, not the code, so it is as accurate as the document is.',
        title: 'OpenAPI documents become the same kind of contract',
        description: 'Tinfra reads one or more OpenAPI 3.1 documents, rejects what it cannot represent and joins them into one contract.',
        nodes: [
          { label: 'OpenAPI 3.1', detail: ['one or more', 'documents'], icon: 'file' },
          { label: 'Tinfra', detail: ['resolves refs', 'joins the files'], logo },
          { label: 'Contract', detail: ['routes, inputs', 'and replies'], icon: 'file' },
        ],
        wires: ['import', 'merge'],
      },
    ]} />,
  },
  clients: {
    caption: 'From a description to a client · what is generated depends on what is being called.',
    diagram: <FlowOptions label="Client type" options={[
      {
        name: 'HTTP',
        note: 'The file holds types and schemas. The functions are built when the service is up and its URL is known.',
        title: 'An HTTP contract becomes one function per operation',
        description: 'The generated contract file is combined with the service URL to build a client that validates requests and replies.',
        nodes: [
          { label: 'Contract', detail: ['from code or', 'from OpenAPI'], icon: 'file' },
          { label: 'contract.ts', detail: ['types, schemas', 'and operations'], icon: 'code' },
          { label: 'Typed client', detail: ['a function per', 'operation'], logo },
          { label: 'Your service', detail: ['real requests', 'checked replies'], icon: 'server' },
        ],
        wires: ['generate', 'add the URL', 'HTTP'],
      },
      {
        name: 'gRPC',
        note: 'Protobuf already describes the service exactly, so there is no code to analyze.',
        title: 'A Protobuf descriptor becomes a gRPC client',
        description: 'Tinfra reads a compiled descriptor set, generates message types and a client file, and the client calls the real service.',
        nodes: [
          { label: 'Descriptor', detail: ['compiled', 'Protobuf'], icon: 'file' },
          { label: 'client.ts', detail: ['methods and', 'message types'], icon: 'code' },
          { label: 'gRPC client', detail: ['unary calls', 'and streams'], logo },
          { label: 'Your service', detail: ['real calls', 'and status'], icon: 'server' },
        ],
        wires: ['generate', 'add address', 'gRPC'],
      },
      {
        name: 'Database',
        note: 'This one does need a running database, so it is a separate command and never part of generate.',
        title: 'A migrated database becomes a typed client',
        description: 'Tinfra starts the database, runs the migrations, reads its tables and writes a schema file that types a small client.',
        nodes: [
          { label: 'Database', detail: ['started, then', 'migrated'], logo: postgres },
          { label: 'schema.ts', detail: ['tables, columns', 'and keys'], icon: 'code' },
          { label: 'Typed client', detail: ['get, find', 'count, insert'], logo },
          { label: 'Your test', detail: ['checks what', 'was saved'], icon: 'app' },
        ],
        wires: ['introspect', 'bind', 'rows'],
      },
    ]} />,
  },
  contracts: {
    caption: 'Generated contracts · the same discovery writes the file and checks it later.',
    diagram: <FlowOptions label="Contract command" options={[
      {
        name: 'generate',
        note: 'Reads the source without starting the service. Tinfra refuses to overwrite a file you wrote by hand.',
        title: 'Generation turns service source into a typed client',
        description: 'Tinfra discovers the routes and types of a service in its source, writes a contract file and gives tests a client typed by it.',
        nodes: [
          { label: 'Service source', detail: ['Express, Fastify', 'Fiber, Gin, OpenAPI'], icon: 'code' },
          { label: 'Tinfra', detail: ['discovers routes', 'inputs, responses'], logo },
          { label: 'contract.ts', detail: ['you review it', 'and commit it'], icon: 'file' },
          { label: 'Typed client', detail: ['checked inputs', 'validated replies'], icon: 'app' },
        ],
        wires: ['read', 'write', 'use in tests'],
      },
      {
        name: 'generate --check',
        note: 'If the service changed and the contract did not, the command fails and names the file. tinfra test makes the same check before starting any resource.',
        title: 'The check compares a fresh contract with the committed one',
        description: 'Tinfra discovers the contract again and compares it with the committed file. Nothing is written and no service is started.',
        nodes: [
          { label: 'Service source', detail: ['as it is now', 'after your change'], icon: 'code' },
          { label: 'Tinfra', detail: ['same discovery', 'writes nothing'], logo },
          { label: 'contract.ts', detail: ['as committed', 'maybe out of date'], icon: 'file' },
          { label: 'Result', detail: ['passes, or names', 'the stale file'], icon: 'terminal' },
        ],
        wires: ['read', 'compare', 'report'],
      },
    ]} />,
  },
  network: {
    caption: 'A bad network on purpose · each attempt breaks one call and then runs your check.',
    diagram: <FlowOptions label="What goes wrong" options={[
      {
        name: 'Reply lost',
        note: 'The dangerous one. The charge exists, but the shop does not know. If it simply tries again, the customer pays twice.',
        title: 'The bank completes the call but its reply never arrives',
        description: 'The network delivers the charge to the bank, discards the reply and closes the connection to the shop.',
        nodes: [
          { label: 'Your shop', detail: ['gets no answer', 'may try again'], icon: 'app' },
          { label: 'Tinfra network', detail: ['delivers the call', 'drops the reply'], logo },
          { label: 'Bank', detail: ['already charged', 'and answered'], icon: 'server' },
        ],
        wires: ['POST /charges', 'delivered'],
      },
      {
        name: 'Unreachable',
        note: 'From the shop this looks the same as a lost reply: a closed connection. The difference is that nothing was charged, so trying again is the right thing to do.',
        title: 'The call never reaches the bank',
        description: 'The network closes the connection without contacting the bank, so no charge happens.',
        nodes: [
          { label: 'Your shop', detail: ['gets no answer', 'may try again'], icon: 'app' },
          { label: 'Tinfra network', detail: ['closes the', 'connection'], logo },
          { label: 'Bank', detail: ['never sees it', 'nothing charged'], icon: 'server', muted: true },
        ],
        wires: ['POST /charges', 'not sent'],
      },
      {
        name: 'Error 503',
        note: 'A clear refusal. The bank never received the call, and the shop knows it failed.',
        title: 'The network answers 503 in place of the bank',
        description: 'The network returns status 503 to the shop without contacting the bank.',
        nodes: [
          { label: 'Your shop', detail: ['receives a 503', 'may try again'], icon: 'app' },
          { label: 'Tinfra network', detail: ['answers 503', 'by itself'], logo },
          { label: 'Bank', detail: ['never sees it', 'nothing charged'], icon: 'server', muted: true },
        ],
        wires: ['POST /charges', 'not sent'],
      },
      {
        name: 'Twice at once',
        note: 'Nothing is broken here. Two clients send the same purchase together, like a double click, and the network holds their calls briefly so that they meet.',
        title: 'Two clients make the same purchase at the same time',
        description: 'Two clients act with the same identifier. The network makes their matching calls coincide before passing them to the bank.',
        nodes: [
          { label: 'Your shop', detail: ['two clients', 'one purchase ID'], icon: 'app' },
          { label: 'Tinfra network', detail: ['holds both calls', 'until they meet'], logo },
          { label: 'Bank', detail: ['should charge', 'only once'], icon: 'server' },
        ],
        wires: ['2 × POST /charges', 'together'],
      },
    ]} />,
  },
  recovery: {
    caption: 'Crash cleanup · it depends on a closed connection, not on code that has to run.',
    diagram: <FlowDiagram
      title="A helper removes containers when the Tinfra process dies"
      description="The Tinfra process keeps a connection open to a reaper container. When the process dies the operating system closes the connection, and the reaper removes the containers labelled with that process."
      nodes={[
        { label: 'Tinfra process', detail: ['killed before', 'it could clean up'], logo },
        { label: 'Reaper', detail: ['its own container', 'started first'], icon: 'clock' },
        { label: 'Test containers', detail: ['labelled with', 'their process'], icon: 'storage' },
      ]}
      wires={['connection closes', 'remove']}
    />,
  },
}

export function TinfraArticleDiagram({ kind }: { kind: TinfraDiagramKind }) {
  const id = useId()
  const { caption, diagram } = diagrams[kind]
  return <figure data-tinfra-diagram={kind} aria-labelledby={id} className="my-[32px] border-y border-line py-[26px] max-[641px]:my-[26px] max-[641px]:py-[20px]">
    {diagram}
    <figcaption id={id} className="mt-[18px] text-[11px] leading-[1.8] text-muted">{caption}</figcaption>
    <details className="mt-[10px] text-[10px] leading-[1.8] text-muted"><summary className="w-fit cursor-pointer hover:text-heading">Implementation on main</summary><div className="mt-[10px] flex flex-wrap gap-x-[18px] gap-y-[7px]">{tinfraDiagramSources[kind].map(source => <ExternalLink key={`${source.path}:${source.line}`} href={`https://github.com/Luqueee/tinfra/blob/${tinfraRevision}/${source.path}#L${source.line}-L${source.endLine}`}>{source.label} ↗</ExternalLink>)}</div></details>
  </figure>
}
