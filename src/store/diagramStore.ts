import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type {
    DiagramModel,
    DiagramNode,
    DiagramEdge,
    DiagramGroup,
    DiagramSettings,
    Viewport,
    ConnectionDraft,
    HistoryEntry,
    Position,
    NodeType,
} from '../types';
import { DEMO_MODEL, createNode, createEdge } from '../utils/defaults';
import { snapToGrid, fitViewport, generateId, getNodeBounds } from '../utils/geometry';
import { DEFAULT_PORTS } from '../utils/defaults';

const MAX_HISTORY = 50;

interface DiagramStore {
    // State
    model: DiagramModel;
    settings: DiagramSettings;
    connectionDraft: ConnectionDraft | null;
    history: HistoryEntry[];
    historyIndex: number;
    selectionBox: { startX: number; startY: number; endX: number; endY: number } | null;
    hoveredNodeId: string | null;
    hoveredEdgeId: string | null;
    containerRef: React.RefObject<HTMLDivElement> | null;
    clipboard: { nodes: DiagramNode[]; edges: DiagramEdge[] } | null;
    searchQuery: string;

    // Viewport
    setViewport: (viewport: Viewport) => void;
    panBy: (dx: number, dy: number) => void;
    zoomTo: (zoom: number, center?: Position) => void;
    zoomIn: () => void;
    zoomOut: () => void;
    fitView: () => void;
    resetView: () => void;

    // Nodes
    addNode: (type: NodeType, position: Position, data?: DiagramNode['data']) => DiagramNode;
    updateNode: (id: string, updates: Partial<DiagramNode>) => void;
    moveNode: (id: string, position: Position) => void;
    removeNode: (id: string) => void;
    removeSelected: () => void;
    duplicateSelected: () => void;
    selectNode: (id: string, multi?: boolean) => void;
    selectAll: () => void;
    deselectAll: () => void;
    setHoveredNode: (id: string | null) => void;
    lockNode: (id: string, locked: boolean) => void;
    toggleNodeVisibility: (id: string) => void;
    resizeNode: (id: string, size: { width: number; height: number }) => void;

    // Edges
    addEdge: (sourceNodeId: string, sourcePortId: string, targetNodeId: string, targetPortId: string) => void;
    updateEdge: (id: string, updates: Partial<DiagramEdge>) => void;
    removeEdge: (id: string) => void;
    selectEdge: (id: string, multi?: boolean) => void;
    setHoveredEdge: (id: string | null) => void;

    // Connection
    startConnection: (sourceNodeId: string, sourcePortId: string, x: number, y: number) => void;
    updateConnectionDraft: (x: number, y: number) => void;
    finishConnection: (targetNodeId: string, targetPortId: string) => void;
    cancelConnection: () => void;

    // Groups
    groupSelected: () => void;
    ungroupNodes: (groupId: string) => void;
    toggleGroupCollapse: (groupId: string) => void;

    // Selection box
    startSelectionBox: (x: number, y: number) => void;
    updateSelectionBox: (x: number, y: number) => void;
    finishSelectionBox: () => void;

    // Clipboard
    copy: () => void;
    paste: () => void;
    cut: () => void;

    // History
    undo: () => void;
    redo: () => void;
    saveHistory: (description: string) => void;

    // Settings
    updateSettings: (updates: Partial<DiagramSettings>) => void;

    // Layout
    autoLayout: (algorithm: 'dagre' | 'grid' | 'tree') => void;

    // Search
    setSearchQuery: (q: string) => void;

    // Import/Export
    exportJSON: () => string;
    importJSON: (json: string) => void;
    exportSVG: () => string;

    // Misc
    setContainerRef: (ref: React.RefObject<HTMLDivElement>) => void;
}

const defaultSettings: DiagramSettings = {
    snapToGrid: true,
    gridSize: 20,
    showGrid: true,
    showMinimap: true,
    multiSelectKey: 'shift',
    edgeRouting: 'bezier',
    theme: 'dark',
    readonly: false,
    showNodeLabels: true,
    showPortLabels: false,
    connectionLineStyle: 'bezier',
    snapToNodes: false,
    autoLayout: false,
};

export const useDiagramStore = create<DiagramStore>()(
    immer((set, get) => ({
        model: structuredClone(DEMO_MODEL),
        settings: defaultSettings,
        connectionDraft: null,
        history: [],
        historyIndex: -1,
        selectionBox: null,
        hoveredNodeId: null,
        hoveredEdgeId: null,
        containerRef: null,
        clipboard: null,
        searchQuery: '',

        setContainerRef: (ref) => set({ containerRef: ref }),

        // Viewport
        setViewport: (viewport) => set((s) => { s.model.viewport = viewport; }),
        panBy: (dx, dy) => set((s) => {
            s.model.viewport.x += dx;
            s.model.viewport.y += dy;
        }),
        zoomTo: (zoom, center) => set((s) => {
            const oldZoom = s.model.viewport.zoom;
            const newZoom = Math.max(0.1, Math.min(3, zoom));
            if (center) {
                s.model.viewport.x = center.x - (center.x - s.model.viewport.x) * (newZoom / oldZoom);
                s.model.viewport.y = center.y - (center.y - s.model.viewport.y) * (newZoom / oldZoom);
            }
            s.model.viewport.zoom = newZoom;
        }),
        zoomIn: () => get().zoomTo(get().model.viewport.zoom * 1.2),
        zoomOut: () => get().zoomTo(get().model.viewport.zoom / 1.2),
        fitView: () => {
            const { model } = get();
            const containerRef = get().containerRef;
            if (!containerRef?.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const vp = fitViewport(model.nodes.filter(n => !n.hidden), { width: rect.width, height: rect.height });
            set((s) => { s.model.viewport = vp; });
        },
        resetView: () => set((s) => { s.model.viewport = { x: 0, y: 0, zoom: 1 }; }),

        // Nodes
        addNode: (type, position, data = {}) => {
            const { settings } = get();
            const snapped = settings.snapToGrid
                ? { x: snapToGrid(position.x, settings.gridSize), y: snapToGrid(position.y, settings.gridSize) }
                : position;
            const node = createNode(type, snapped, data);
            set((s) => { s.model.nodes.push(node as any); });
            get().saveHistory('Add node');
            return node;
        },
        updateNode: (id, updates) => {
            set((s) => {
                const node = s.model.nodes.find(n => n.id === id);
                if (node) Object.assign(node, updates);
            });
        },
        moveNode: (id, position) => {
            const { settings } = get();
            const snapped = settings.snapToGrid
                ? { x: snapToGrid(position.x, settings.gridSize), y: snapToGrid(position.y, settings.gridSize) }
                : position;
            set((s) => {
                const node = s.model.nodes.find(n => n.id === id);
                if (node && !node.locked) node.position = snapped;
            });
        },
        removeNode: (id) => {
            set((s) => {
                s.model.nodes = s.model.nodes.filter(n => n.id !== id);
                s.model.edges = s.model.edges.filter(e => e.source !== id && e.target !== id);
            });
            get().saveHistory('Remove node');
        },
        removeSelected: () => {
            const { model } = get();
            const selectedNodeIds = new Set(model.nodes.filter(n => n.selected).map(n => n.id));
            const selectedEdgeIds = new Set(model.edges.filter(e => e.selected).map(e => e.id));
            if (!selectedNodeIds.size && !selectedEdgeIds.size) return;
            set((s) => {
                s.model.nodes = s.model.nodes.filter(n => !n.selected || n.locked);
                s.model.edges = s.model.edges.filter(e => {
                    if (e.selected) return false;
                    if (selectedNodeIds.has(e.source) || selectedNodeIds.has(e.target)) return false;
                    return true;
                });
            });
            get().saveHistory('Delete selected');
        },
        duplicateSelected: () => {
            const { model } = get();
            const offset = { x: 40, y: 40 };
            const newNodes: DiagramNode[] = [];
            const idMap = new Map<string, string>();
            model.nodes.filter(n => n.selected).forEach(n => {
                const newId = generateId();
                idMap.set(n.id, newId);
                newNodes.push({ ...structuredClone(n), id: newId, position: { x: n.position.x + offset.x, y: n.position.y + offset.y }, selected: true });
            });
            const newEdges: DiagramEdge[] = model.edges.filter(e => {
                return idMap.has(e.source) && idMap.has(e.target);
            }).map(e => ({ ...structuredClone(e), id: generateId(), source: idMap.get(e.source)!, target: idMap.get(e.target)! }));
            set((s) => {
                s.model.nodes.forEach(n => { n.selected = false; });
                s.model.edges.forEach(e => { e.selected = false; });
                s.model.nodes.push(...newNodes as any);
                s.model.edges.push(...newEdges as any);
            });
            get().saveHistory('Duplicate');
        },
        selectNode: (id, multi = false) => set((s) => {
            if (!multi) {
                s.model.nodes.forEach(n => { n.selected = n.id === id; });
                s.model.edges.forEach(e => { e.selected = false; });
            } else {
                const node = s.model.nodes.find(n => n.id === id);
                if (node) node.selected = !node.selected;
            }
        }),
        selectAll: () => set((s) => {
            s.model.nodes.forEach(n => { n.selected = true; });
            s.model.edges.forEach(e => { e.selected = true; });
        }),
        deselectAll: () => set((s) => {
            s.model.nodes.forEach(n => { n.selected = false; });
            s.model.edges.forEach(e => { e.selected = false; });
        }),
        setHoveredNode: (id) => set({ hoveredNodeId: id }),
        lockNode: (id, locked) => set((s) => {
            const node = s.model.nodes.find(n => n.id === id);
            if (node) node.locked = locked;
        }),
        toggleNodeVisibility: (id) => set((s) => {
            const node = s.model.nodes.find(n => n.id === id);
            if (node) node.hidden = !node.hidden;
        }),
        resizeNode: (id, size) => set((s) => {
            const node = s.model.nodes.find(n => n.id === id);
            if (node) node.size = size;
        }),

        // Edges
        addEdge: (src, srcPort, tgt, tgtPort) => {
            const { model } = get();
            const exists = model.edges.some(e => e.source === src && e.sourcePort === srcPort && e.target === tgt && e.targetPort === tgtPort);
            if (exists || src === tgt) return;
            const edge = createEdge(src, srcPort, tgt, tgtPort);
            set((s) => { s.model.edges.push(edge as any); });
            get().saveHistory('Add edge');
        },
        updateEdge: (id, updates) => set((s) => {
            const edge = s.model.edges.find(e => e.id === id);
            if (edge) Object.assign(edge, updates);
        }),
        removeEdge: (id) => {
            set((s) => { s.model.edges = s.model.edges.filter(e => e.id !== id); });
            get().saveHistory('Remove edge');
        },
        selectEdge: (id, multi = false) => set((s) => {
            if (!multi) {
                s.model.nodes.forEach(n => { n.selected = false; });
                s.model.edges.forEach(e => { e.selected = e.id === id; });
            } else {
                const edge = s.model.edges.find(e => e.id === id);
                if (edge) edge.selected = !edge.selected;
            }
        }),
        setHoveredEdge: (id) => set({ hoveredEdgeId: id }),

        // Connection
        startConnection: (sourceNodeId, sourcePortId, x, y) => {
            document.body.classList.add('is-connecting');
            set({ connectionDraft: { sourceNodeId, sourcePortId, currentX: x, currentY: y } });
        },
        updateConnectionDraft: (x, y) => set((s) => {
            if (s.connectionDraft) {
                s.connectionDraft.currentX = x;
                s.connectionDraft.currentY = y;
            }
        }),
        finishConnection: (targetNodeId, targetPortId) => {
            const { connectionDraft } = get();
            if (connectionDraft) get().addEdge(connectionDraft.sourceNodeId, connectionDraft.sourcePortId, targetNodeId, targetPortId);
            document.body.classList.remove('is-connecting');
            set({ connectionDraft: null });
        },
        cancelConnection: () => {
            document.body.classList.remove('is-connecting');
            set({ connectionDraft: null });
        },

        // Groups
        groupSelected: () => {
            const { model } = get();
            const selected = model.nodes.filter(n => n.selected);
            if (selected.length < 2) return;
            const groupId = generateId();
            set((s) => {
                const group = {
                    id: groupId,
                    label: 'Group',
                    color: '#6366f1',
                    nodeIds: selected.map(n => n.id),
                    collapsed: false,
                };
                s.model.groups.push(group);
                selected.forEach(n => {
                    const node = s.model.nodes.find(nd => nd.id === n.id);
                    if (node) node.groupId = groupId;
                });
            });
            get().saveHistory('Group nodes');
        },
        ungroupNodes: (groupId) => {
            set((s) => {
                s.model.groups = s.model.groups.filter(g => g.id !== groupId);
                s.model.nodes.forEach(n => { if (n.groupId === groupId) n.groupId = undefined; });
            });
            get().saveHistory('Ungroup');
        },
        toggleGroupCollapse: (groupId) => set((s) => {
            const group = s.model.groups.find(g => g.id === groupId);
            if (group) {
                group.collapsed = !group.collapsed;
                s.model.nodes.forEach(n => {
                    if (n.groupId === groupId) n.hidden = group.collapsed;
                });
            }
        }),

        // Selection box
        startSelectionBox: (x, y) => set({ selectionBox: { startX: x, startY: y, endX: x, endY: y } }),
        updateSelectionBox: (x, y) => set((s) => {
            if (s.selectionBox) { s.selectionBox.endX = x; s.selectionBox.endY = y; }
        }),
        finishSelectionBox: () => {
            const { selectionBox, model } = get();
            if (selectionBox) {
                const minX = Math.min(selectionBox.startX, selectionBox.endX);
                const maxX = Math.max(selectionBox.startX, selectionBox.endX);
                const minY = Math.min(selectionBox.startY, selectionBox.endY);
                const maxY = Math.max(selectionBox.startY, selectionBox.endY);
                set((s) => {
                    s.model.nodes.forEach(n => {
                        const cx = n.position.x + n.size.width / 2;
                        const cy = n.position.y + n.size.height / 2;
                        n.selected = cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
                    });
                    s.selectionBox = null;
                });
            }
        },

        // Clipboard
        copy: () => {
            const { model } = get();
            const selectedNodes = model.nodes.filter(n => n.selected);
            const selectedEdges = model.edges.filter(e => {
                const srcSel = selectedNodes.some(n => n.id === e.source);
                const tgtSel = selectedNodes.some(n => n.id === e.target);
                return e.selected || (srcSel && tgtSel);
            });
            set({ clipboard: { nodes: structuredClone(selectedNodes), edges: structuredClone(selectedEdges) } });
        },
        paste: () => {
            const { clipboard } = get();
            if (!clipboard) return;
            const offset = { x: 40, y: 40 };
            const idMap = new Map<string, string>();
            const newNodes = clipboard.nodes.map(n => {
                const newId = generateId();
                idMap.set(n.id, newId);
                return { ...n, id: newId, position: { x: n.position.x + offset.x, y: n.position.y + offset.y }, selected: true };
            });
            const newEdges = clipboard.edges.map(e => ({
                ...e, id: generateId(),
                source: idMap.get(e.source) ?? e.source,
                target: idMap.get(e.target) ?? e.target,
            }));
            set((s) => {
                s.model.nodes.forEach(n => { n.selected = false; });
                s.model.nodes.push(...newNodes as any);
                s.model.edges.push(...newEdges as any);
            });
            get().saveHistory('Paste');
        },
        cut: () => {
            get().copy();
            get().removeSelected();
        },

        // History
        saveHistory: (description) => {
            const { model, history, historyIndex } = get();
            const entry: HistoryEntry = {
                nodes: structuredClone(model.nodes),
                edges: structuredClone(model.edges),
                groups: structuredClone(model.groups),
                description,
                timestamp: Date.now(),
            };
            const newHistory = history.slice(0, historyIndex + 1);
            newHistory.push(entry);
            if (newHistory.length > MAX_HISTORY) newHistory.shift();
            set({ history: newHistory, historyIndex: newHistory.length - 1 });
        },
        undo: () => {
            const { history, historyIndex } = get();
            if (historyIndex <= 0) return;
            const entry = history[historyIndex - 1];
            set((s) => {
                s.model.nodes = entry.nodes as any;
                s.model.edges = entry.edges as any;
                s.model.groups = entry.groups;
                s.historyIndex = historyIndex - 1;
            });
        },
        redo: () => {
            const { history, historyIndex } = get();
            if (historyIndex >= history.length - 1) return;
            const entry = history[historyIndex + 1];
            set((s) => {
                s.model.nodes = entry.nodes as any;
                s.model.edges = entry.edges as any;
                s.model.groups = entry.groups;
                s.historyIndex = historyIndex + 1;
            });
        },

        // Settings
        updateSettings: (updates) => set((s) => { Object.assign(s.settings, updates); }),

        // Auto layout
        autoLayout: (algorithm) => {
            const { model } = get();
            const nodes = model.nodes.filter(n => !n.hidden);
            if (algorithm === 'grid') {
                const cols = Math.ceil(Math.sqrt(nodes.length));
                const colW = 220, rowH = 140;
                set((s) => {
                    nodes.forEach((n, i) => {
                        const node = s.model.nodes.find(nd => nd.id === n.id);
                        if (node) {
                            node.position = { x: (i % cols) * colW + 80, y: Math.floor(i / cols) * rowH + 80 };
                        }
                    });
                });
            } else if (algorithm === 'dagre') {
                // Simple left-to-right layered layout
                const edges = model.edges;
                const inDegree = new Map<string, number>();
                nodes.forEach(n => inDegree.set(n.id, 0));
                edges.forEach(e => inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1));
                const layers: string[][] = [];
                let remaining = new Set(nodes.map(n => n.id));
                while (remaining.size > 0) {
                    const layer = [...remaining].filter(id => (inDegree.get(id) ?? 0) === 0);
                    if (!layer.length) { layers.push([...remaining]); break; }
                    layers.push(layer);
                    layer.forEach(id => {
                        remaining.delete(id);
                        edges.filter(e => e.source === id).forEach(e => inDegree.set(e.target, (inDegree.get(e.target) ?? 1) - 1));
                    });
                }
                set((s) => {
                    layers.forEach((layer, li) => {
                        layer.forEach((id, ni) => {
                            const node = s.model.nodes.find(n => n.id === id);
                            if (node) node.position = { x: li * 240 + 80, y: ni * 120 + 80 - (layer.length - 1) * 60 };
                        });
                    });
                });
            } else if (algorithm === 'tree') {
                const edges = model.edges;
                const roots = nodes.filter(n => !edges.some(e => e.target === n.id));
                const visited = new Set<string>();
                const positions = new Map<string, Position>();
                let x = 80;
                const place = (id: string, y: number) => {
                    if (visited.has(id)) return;
                    visited.add(id);
                    positions.set(id, { x, y });
                    x += 220;
                    edges.filter(e => e.source === id).forEach((e, i) => place(e.target, y + (i + 1) * 120));
                };
                roots.forEach((r, i) => place(r.id, i * 160 + 80));
                set((s) => {
                    positions.forEach((pos, id) => {
                        const node = s.model.nodes.find(n => n.id === id);
                        if (node) node.position = pos;
                    });
                });
            }
            get().saveHistory('Auto layout');
        },

        // Search
        setSearchQuery: (q) => set({ searchQuery: q }),

        // Export/Import
        exportJSON: () => JSON.stringify(get().model, null, 2),
        importJSON: (json) => {
            try {
                const model = JSON.parse(json) as DiagramModel;
                set((s) => { s.model = model; });
                get().saveHistory('Import');
            } catch { alert('Invalid JSON'); }
        },
        exportSVG: () => {
            const { model } = get();
            // Basic SVG export
            const bounds = getNodeBounds(model.nodes);
            const pad = 40;
            const w = bounds.maxX - bounds.minX + pad * 2;
            const h = bounds.maxY - bounds.minY + pad * 2;
            const ox = bounds.minX - pad;
            const oy = bounds.minY - pad;
            const nodesSVG = model.nodes.map(n => `
        <rect x="${n.position.x}" y="${n.position.y}" width="${n.size.width}" height="${n.size.height}" rx="8" fill="${n.data.color as string ?? '#334155'}" stroke="#64748b" stroke-width="1.5"/>
        <text x="${n.position.x + n.size.width / 2}" y="${n.position.y + n.size.height / 2 + 5}" text-anchor="middle" fill="white" font-family="sans-serif" font-size="13">${n.data.label ?? ''}</text>
      `).join('');
            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ox} ${oy} ${w} ${h}">
        <rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="#0f172a"/>
        ${nodesSVG}
      </svg>`;
        },
    }))
);
