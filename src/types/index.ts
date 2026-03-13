export type Position = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = Position & Size;

export type PortType = 'source' | 'target' | 'both';
export type PortPosition = 'top' | 'right' | 'bottom' | 'left';

export type EdgeRouting = 'bezier' | 'straight' | 'orthogonal' | 'smoothstep';
export type MarkerType = 'arrow' | 'arrowclosed' | 'dot' | 'diamond' | 'none';

export interface Port {
    id: string;
    type: PortType;
    position: PortPosition;
    label?: string;
}

export interface NodeData {
    label?: string;
    description?: string;
    color?: string;
    icon?: string;
    [key: string]: unknown;
}

export type NodeType =
    | 'default'
    | 'input'
    | 'output'
    | 'decision'
    | 'process'
    | 'database'
    | 'cloud'
    | 'group'
    | 'note'
    | 'custom';

export interface DiagramNode {
    id: string;
    type: NodeType;
    position: Position;
    size: Size;
    data: NodeData;
    ports: Port[];
    selected: boolean;
    locked: boolean;
    hidden: boolean;
    zIndex: number;
    rotation: number;
    groupId?: string;
    style?: React.CSSProperties;
}

export interface EdgeData {
    label?: string;
    animated?: boolean;
    color?: string;
    [key: string]: unknown;
}

export interface DiagramEdge {
    id: string;
    source: string;
    sourcePort: string;
    target: string;
    targetPort: string;
    data: EdgeData;
    routing: EdgeRouting;
    markerStart: MarkerType;
    markerEnd: MarkerType;
    selected: boolean;
    hidden: boolean;
    zIndex: number;
    style?: React.CSSProperties;
}

export interface DiagramGroup {
    id: string;
    label: string;
    color: string;
    nodeIds: string[];
    collapsed: boolean;
}

export interface Viewport {
    x: number;
    y: number;
    zoom: number;
}

export interface DiagramModel {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    groups: DiagramGroup[];
    viewport: Viewport;
}

export interface ConnectionDraft {
    sourceNodeId: string;
    sourcePortId: string;
    currentX: number;
    currentY: number;
}

export interface HistoryEntry {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    groups: DiagramGroup[];
    description: string;
    timestamp: number;
}

export interface DiagramSettings {
    snapToGrid: boolean;
    gridSize: number;
    showGrid: boolean;
    showMinimap: boolean;
    multiSelectKey: 'ctrl' | 'shift' | 'meta';
    edgeRouting: EdgeRouting;
    theme: 'light' | 'dark';
    readonly: boolean;
    showNodeLabels: boolean;
    showPortLabels: boolean;
    connectionLineStyle: EdgeRouting;
    snapToNodes: boolean;
    autoLayout: boolean;
}

export type LayoutAlgorithm = 'dagre' | 'force' | 'tree' | 'radial' | 'grid';

export interface PaletteItem {
    id: string;
    type: NodeType;
    label: string;
    icon: string;
    description: string;
    defaultData: NodeData;
    defaultSize: Size;
    defaultPorts: Port[];
}
