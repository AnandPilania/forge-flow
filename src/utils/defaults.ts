import { generateId } from '../utils/geometry';
import type { DiagramNode, DiagramEdge, PaletteItem, Port } from '../types';

export const DEFAULT_PORTS: Record<string, Port[]> = {
    default: [
        { id: 'port-left', type: 'target', position: 'left' },
        { id: 'port-right', type: 'source', position: 'right' },
        { id: 'port-top', type: 'both', position: 'top' },
        { id: 'port-bottom', type: 'both', position: 'bottom' },
    ],
    input: [
        { id: 'port-right', type: 'source', position: 'right' },
        { id: 'port-bottom', type: 'source', position: 'bottom' },
    ],
    output: [
        { id: 'port-left', type: 'target', position: 'left' },
        { id: 'port-top', type: 'target', position: 'top' },
    ],
    decision: [
        { id: 'port-top', type: 'target', position: 'top' },
        { id: 'port-right', type: 'source', position: 'right', label: 'Yes' },
        { id: 'port-bottom', type: 'source', position: 'bottom', label: 'No' },
        { id: 'port-left', type: 'source', position: 'left', label: 'Maybe' },
    ],
    process: [
        { id: 'port-left', type: 'target', position: 'left' },
        { id: 'port-right', type: 'source', position: 'right' },
    ],
    database: [
        { id: 'port-top', type: 'both', position: 'top' },
        { id: 'port-bottom', type: 'both', position: 'bottom' },
    ],
    cloud: [
        { id: 'port-left', type: 'both', position: 'left' },
        { id: 'port-right', type: 'both', position: 'right' },
        { id: 'port-bottom', type: 'both', position: 'bottom' },
    ],
    note: [],
    group: [],
};

export const PALETTE_ITEMS: PaletteItem[] = [
    {
        id: 'palette-default',
        type: 'default',
        label: 'Node',
        icon: '⬜',
        description: 'General purpose node',
        defaultData: { label: 'New Node' },
        defaultSize: { width: 160, height: 60 },
        defaultPorts: DEFAULT_PORTS.default,
    },
    {
        id: 'palette-input',
        type: 'input',
        label: 'Start',
        icon: '▶',
        description: 'Start / Input node',
        defaultData: { label: 'Start', color: '#22c55e' },
        defaultSize: { width: 140, height: 56 },
        defaultPorts: DEFAULT_PORTS.input,
    },
    {
        id: 'palette-output',
        type: 'output',
        label: 'End',
        icon: '⏹',
        description: 'End / Output node',
        defaultData: { label: 'End', color: '#ef4444' },
        defaultSize: { width: 140, height: 56 },
        defaultPorts: DEFAULT_PORTS.output,
    },
    {
        id: 'palette-decision',
        type: 'decision',
        label: 'Decision',
        icon: '◇',
        description: 'Decision / Conditional node',
        defaultData: { label: 'Decision?', color: '#f59e0b' },
        defaultSize: { width: 160, height: 80 },
        defaultPorts: DEFAULT_PORTS.decision,
    },
    {
        id: 'palette-process',
        type: 'process',
        label: 'Process',
        icon: '▭',
        description: 'Process / Action node',
        defaultData: { label: 'Process', color: '#6366f1' },
        defaultSize: { width: 160, height: 60 },
        defaultPorts: DEFAULT_PORTS.process,
    },
    {
        id: 'palette-database',
        type: 'database',
        label: 'Database',
        icon: '🗄',
        description: 'Data store node',
        defaultData: { label: 'Database', color: '#0ea5e9' },
        defaultSize: { width: 140, height: 80 },
        defaultPorts: DEFAULT_PORTS.database,
    },
    {
        id: 'palette-cloud',
        type: 'cloud',
        label: 'Cloud',
        icon: '☁',
        description: 'Cloud / External service',
        defaultData: { label: 'Cloud Service', color: '#64748b' },
        defaultSize: { width: 160, height: 80 },
        defaultPorts: DEFAULT_PORTS.cloud,
    },
    {
        id: 'palette-note',
        type: 'note',
        label: 'Note',
        icon: '📝',
        description: 'Annotation / Note',
        defaultData: { label: 'Note...', description: 'Add your annotation here' },
        defaultSize: { width: 160, height: 80 },
        defaultPorts: [],
    },
];

export function createNode(
    type: DiagramNode['type'],
    position: { x: number; y: number },
    data: DiagramNode['data'] = {},
    size = { width: 160, height: 60 }
): DiagramNode {
    return {
        id: generateId(),
        type,
        position,
        size,
        data: { label: 'New Node', ...data },
        ports: DEFAULT_PORTS[type] ?? DEFAULT_PORTS.default,
        selected: false,
        locked: false,
        hidden: false,
        zIndex: 1,
        rotation: 0,
    };
}

export function createEdge(
    source: string,
    sourcePort: string,
    target: string,
    targetPort: string
): DiagramEdge {
    return {
        id: generateId(),
        source,
        sourcePort,
        target,
        targetPort,
        data: { animated: false },
        routing: 'bezier',
        markerStart: 'none',
        markerEnd: 'arrowclosed',
        selected: false,
        hidden: false,
        zIndex: 0,
    };
}

export const DEMO_MODEL = {
    nodes: [
        createNode('input', { x: 80, y: 220 }, { label: 'Start', color: '#22c55e' }, { width: 140, height: 56 }),
        createNode('process', { x: 300, y: 120 }, { label: 'Validate Input', color: '#6366f1' }),
        createNode('decision', { x: 540, y: 200 }, { label: 'Valid?', color: '#f59e0b' }, { width: 160, height: 80 }),
        createNode('process', { x: 780, y: 120 }, { label: 'Process Data', color: '#6366f1' }),
        createNode('process', { x: 780, y: 340 }, { label: 'Handle Error', color: '#ef4444' }),
        createNode('database', { x: 1000, y: 120 }, { label: 'Save to DB', color: '#0ea5e9' }, { width: 140, height: 80 }),
        createNode('output', { x: 1200, y: 220 }, { label: 'End', color: '#ef4444' }, { width: 140, height: 56 }),
        createNode('note', { x: 300, y: 340 }, { label: 'Validates format and required fields', description: 'Check format' }, { width: 180, height: 80 }),
    ],
    edges: [] as DiagramEdge[],
    groups: [],
    viewport: { x: 40, y: 40, zoom: 1 },
};

// Wire up demo edges after nodes created
const n = DEMO_MODEL.nodes;
DEMO_MODEL.edges = [
    createEdge(n[0].id, 'port-right', n[1].id, 'port-left'),
    createEdge(n[1].id, 'port-right', n[2].id, 'port-left'),
    createEdge(n[2].id, 'port-right', n[3].id, 'port-left'),
    createEdge(n[2].id, 'port-bottom', n[4].id, 'port-top'),
    createEdge(n[3].id, 'port-right', n[5].id, 'port-top'),
    createEdge(n[4].id, 'port-right', n[6].id, 'port-left'),
    createEdge(n[5].id, 'port-bottom', n[6].id, 'port-top'),
];
DEMO_MODEL.edges[0].data = { ...DEMO_MODEL.edges[0].data, label: 'input data' };
DEMO_MODEL.edges[2].data = { ...DEMO_MODEL.edges[2].data, label: 'Yes', animated: true };
DEMO_MODEL.edges[3].data = { ...DEMO_MODEL.edges[3].data, label: 'No' };
