import React, { useMemo } from 'react';
import type { DiagramEdge } from '../types';
import { useDiagramStore } from '../store/diagramStore';
import { getEdgePath } from '../utils/geometry';

function getPortCanvasPos(
  nodeId: string,
  portId: string,
  nodes: ReturnType<typeof useDiagramStore.getState>['model']['nodes']
) {
  const node = nodes.find(n => n.id === nodeId);
  if (!node) return null;
  const port = node.ports.find(p => p.id === portId);
  if (!port) return null;
  // Use the same offset function as the port handle
  const off = (() => {
    switch (port.position) {
      case 'top':    return { x: node.size.width / 2, y: 0 };
      case 'right':  return { x: node.size.width,     y: node.size.height / 2 };
      case 'bottom': return { x: node.size.width / 2, y: node.size.height };
      case 'left':   return { x: 0,                   y: node.size.height / 2 };
    }
  })();
  return { x: node.position.x + off.x, y: node.position.y + off.y, portPos: port.position };
}

function Marker({ id, color, type }: { id: string; color: string; type: string }) {
  if (type === 'none') return null;
  if (type === 'dot') return (
    <marker id={id} markerWidth="8" markerHeight="8" refX="4" refY="4">
      <circle cx="4" cy="4" r="3" fill={color} />
    </marker>
  );
  if (type === 'diamond') return (
    <marker id={id} markerWidth="12" markerHeight="12" refX="6" refY="6" orient="auto">
      <polygon points="6,2 10,6 6,10 2,6" fill={color} />
    </marker>
  );
  const filled = type === 'arrowclosed';
  return (
    <marker id={id} markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth">
      <path d="M0,0 L0,6 L9,3 z" fill={filled ? color : 'none'} stroke={color} strokeWidth={filled ? 0 : 1} />
    </marker>
  );
}

function EdgeMidpoint({ path }: { path: string }) {
  // Estimate midpoint from SVG path (simple average for bezier)
  const match = path.match(/M ([\d.-]+) ([\d.-]+).*?([\d.-]+) ([\d.-]+)$/);
  if (!match) return null;
  return { x: (parseFloat(match[1]) + parseFloat(match[3])) / 2, y: (parseFloat(match[2]) + parseFloat(match[4])) / 2 };
}

function getMidpoint(path: string): { x: number; y: number } {
  try {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const el = document.createElementNS(ns, 'path');
    el.setAttribute('d', path);
    svg.style.cssText = 'position:absolute;opacity:0;pointer-events:none';
    svg.appendChild(el);
    document.body.appendChild(svg);
    const len = el.getTotalLength();
    const pt = el.getPointAtLength(len / 2);
    document.body.removeChild(svg);
    return { x: pt.x, y: pt.y };
  } catch {
    const m = EdgeMidpoint({ path });
    return m ?? { x: 0, y: 0 };
  }
}

export function EdgeComponent({ edge }: { edge: DiagramEdge }) {
  const { model, selectEdge, setHoveredEdge, hoveredEdgeId, removeEdge, settings } = useDiagramStore();

  const pathData = useMemo(() => {
    const src = getPortCanvasPos(edge.source, edge.sourcePort, model.nodes);
    const tgt = getPortCanvasPos(edge.target, edge.targetPort, model.nodes);
    if (!src || !tgt) return '';
    return getEdgePath(edge.routing, src, tgt, src.portPos, tgt.portPos);
  }, [edge, model.nodes]);

  if (!pathData || edge.hidden) return null;

  const isHovered = hoveredEdgeId === edge.id;
  const edgeColor = (edge.data.color as string) ?? (edge.selected ? '#818cf8' : isHovered ? '#a5b4fc' : '#94a3b8');
  const strokeW = edge.selected ? 2.5 : isHovered ? 2 : 1.5;
  const markEndId = `me-${edge.id}`;
  const markStartId = `ms-${edge.id}`;

  const mid = useMemo(() => getMidpoint(pathData), [pathData]);

  return (
    <g>
      <defs>
        <Marker id={markEndId} color={edgeColor} type={edge.markerEnd} />
        <Marker id={markStartId} color={edgeColor} type={edge.markerStart} />
      </defs>

      {/* Wide invisible hit zone */}
      <path d={pathData} fill="none" stroke="transparent" strokeWidth={20}
        style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
        onClick={e => { e.stopPropagation(); if (!settings.readonly) selectEdge(edge.id, e.shiftKey || e.ctrlKey); }}
        onMouseEnter={() => setHoveredEdge(edge.id)}
        onMouseLeave={() => setHoveredEdge(null)} />

      {/* Visible path */}
      <path
        d={pathData} fill="none"
        stroke={edgeColor} strokeWidth={strokeW}
        strokeDasharray={edge.data.animated ? '10 5' : undefined}
        markerEnd={edge.markerEnd !== 'none' ? `url(#${markEndId})` : undefined}
        markerStart={edge.markerStart !== 'none' ? `url(#${markStartId})` : undefined}
        style={{
          pointerEvents: 'none',
          transition: 'stroke 0.2s, stroke-width 0.2s',
          animation: edge.data.animated ? 'flowDash 0.8s linear infinite' : undefined,
        }}
      />

      {/* Label */}
      {edge.data.label && mid && (
        <g transform={`translate(${mid.x},${mid.y})`} style={{ pointerEvents: 'none' }}>
          <rect x={-28} y={-11} width={56} height={22} rx={5}
            fill="#1e293b" stroke={edgeColor} strokeWidth={1} opacity={0.95} />
          <text textAnchor="middle" dominantBaseline="middle"
            fill="white" fontSize={10} fontFamily="monospace" fontWeight={600}>
            {edge.data.label as string}
          </text>
        </g>
      )}

      {/* Delete button (hover) */}
      {isHovered && !settings.readonly && mid && (
        <g transform={`translate(${mid.x + 32},${mid.y - 16})`}
          style={{ cursor: 'pointer' }}
          onClick={e => { e.stopPropagation(); removeEdge(edge.id); }}>
          <circle r={9} fill="#ef4444" />
          <text textAnchor="middle" dominantBaseline="middle" fill="white" fontSize={13} fontWeight={700}>×</text>
        </g>
      )}
    </g>
  );
}

export function ConnectionLine() {
  const { connectionDraft, model } = useDiagramStore();
  if (!connectionDraft) return null;

  const src = getPortCanvasPos(connectionDraft.sourceNodeId, connectionDraft.sourcePortId, model.nodes);
  if (!src) return null;

  const tgt = { x: connectionDraft.currentX, y: connectionDraft.currentY };
  const path = getEdgePath('bezier', src, tgt, src.portPos, 'left');

  return (
    <g style={{ pointerEvents: 'none' }}>
      <path d={path} fill="none" stroke="#818cf8" strokeWidth={2}
        strokeDasharray="8 4" opacity={0.85} />
      <circle cx={tgt.x} cy={tgt.y} r={5} fill="#818cf8" opacity={0.8} />
      <circle cx={src.x} cy={src.y} r={4} fill="#f59e0b" />
    </g>
  );
}
