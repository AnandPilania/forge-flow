import React, { useState, useRef, useCallback } from 'react';
import type { DiagramNode, Port } from '../types';
import { useDiagramStore } from '../store/diagramStore';
import { getPortOffset as _getPortOffset } from '../utils/geometry';
export { getPortOffset } from '../utils/geometry';

const getPortOffset = _getPortOffset;

interface NodeProps {
  node: DiagramNode;
}

const PORT_SIZE = 14;

function PortHandle({ port, node }: { port: Port; node: DiagramNode }) {
  const store = useDiagramStore();
  const offset = getPortOffset(port, node.size);
  const isConnecting = !!store.connectionDraft;
  const isDraggingFrom = store.connectionDraft?.sourceNodeId === node.id && store.connectionDraft?.sourcePortId === port.id;
  const isSource = port.type === 'source' || port.type === 'both';

  const handleMouseDown = (e: React.MouseEvent) => {
    if (store.settings.readonly) return;
    e.stopPropagation();
    e.preventDefault();
    if (store.connectionDraft) { store.cancelConnection(); return; }
    if (port.type === 'target') return;
    const canvasX = node.position.x + offset.x;
    const canvasY = node.position.y + offset.y;
    store.startConnection(node.id, port.id, canvasX, canvasY);
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const draft = store.connectionDraft;
    if (!draft || draft.sourceNodeId === node.id) return;
    store.finishConnection(node.id, port.id);
  };

  return (
    <div
      className={`port-handle port-${port.position} ${isConnecting ? 'connecting' : ''}`}
      data-port-id={port.id}
      style={{
        position: 'absolute',
        left: offset.x - PORT_SIZE / 2,
        top: offset.y - PORT_SIZE / 2,
        width: PORT_SIZE,
        height: PORT_SIZE,
        borderRadius: '50%',
        background: isDraggingFrom ? '#f59e0b' : isSource ? '#6366f1' : '#10b981',
        border: `2.5px solid ${isDraggingFrom ? '#fde68a' : 'rgba(255,255,255,0.95)'}`,
        cursor: port.type === 'target' && !isConnecting ? 'cell' : 'crosshair',
        zIndex: 20,
        transition: 'transform 0.15s, box-shadow 0.15s, opacity 0.15s',
        boxShadow: isDraggingFrom ? '0 0 0 4px rgba(245,158,11,0.4)' : isConnecting ? '0 0 0 3px rgba(16,185,129,0.4)' : undefined,
        opacity: isConnecting ? 1 : undefined,
      }}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      title={`${port.type}: ${port.label ?? port.id}`}
    />
  );
}

function NodeShape({ node }: { node: DiagramNode }) {
  const color = (node.data.color as string) ?? '#334155';
  const sel = node.selected;

  switch (node.type) {
    case 'decision':
      return (
        <svg width={node.size.width} height={node.size.height}
          style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', overflow: 'visible' }}>
          <polygon
            points={`${node.size.width/2},4 ${node.size.width-4},${node.size.height/2} ${node.size.width/2},${node.size.height-4} 4,${node.size.height/2}`}
            fill={color} stroke={sel ? '#818cf8' : 'rgba(255,255,255,0.2)'} strokeWidth={sel ? 2.5 : 1.5} />
        </svg>
      );
    case 'database':
      return (
        <svg width={node.size.width} height={node.size.height}
          style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', overflow: 'visible' }}>
          <ellipse cx={node.size.width/2} cy={14} rx={node.size.width/2-4} ry={10} fill={color} stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"/>
          <rect x={4} y={14} width={node.size.width-8} height={node.size.height-24} fill={color}/>
          <ellipse cx={node.size.width/2} cy={node.size.height-10} rx={node.size.width/2-4} ry={10} fill={color} stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"/>
          <line x1={4} y1={14} x2={4} y2={node.size.height-10} stroke="rgba(255,255,255,0.12)" strokeWidth="1.5"/>
          <line x1={node.size.width-4} y1={14} x2={node.size.width-4} y2={node.size.height-10} stroke="rgba(255,255,255,0.12)" strokeWidth="1.5"/>
          {sel && <rect x={2} y={2} width={node.size.width-4} height={node.size.height-4} rx={4} fill="none" stroke="#818cf8" strokeWidth="2" strokeDasharray="4 2"/>}
        </svg>
      );
    case 'cloud':
      return (
        <svg width={node.size.width} height={node.size.height}
          style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', overflow: 'visible' }}>
          <path d={`M${node.size.width*.22} ${node.size.height*.78}
            Q${node.size.width*.07} ${node.size.height*.78} ${node.size.width*.07} ${node.size.height*.55}
            Q${node.size.width*.07} ${node.size.height*.30} ${node.size.width*.27} ${node.size.height*.27}
            Q${node.size.width*.27} ${node.size.height*.07} ${node.size.width*.5} ${node.size.height*.07}
            Q${node.size.width*.72} ${node.size.height*.07} ${node.size.width*.75} ${node.size.height*.27}
            Q${node.size.width*.95} ${node.size.height*.27} ${node.size.width*.93} ${node.size.height*.55}
            Q${node.size.width*.93} ${node.size.height*.78} ${node.size.width*.78} ${node.size.height*.78}Z`}
            fill={color} stroke={sel ? '#818cf8' : 'rgba(255,255,255,0.2)'} strokeWidth={sel ? 2.5 : 1.5}/>
        </svg>
      );
    case 'note':
      return (
        <svg width={node.size.width} height={node.size.height}
          style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', overflow: 'visible' }}>
          <polygon points={`0,0 ${node.size.width-22},0 ${node.size.width},22 ${node.size.width},${node.size.height} 0,${node.size.height}`}
            fill="#fef9c3" stroke={sel ? '#818cf8' : '#d97706'} strokeWidth={sel ? 2 : 1}/>
          <polygon points={`${node.size.width-22},0 ${node.size.width},22 ${node.size.width-22},22`} fill="#fde047" stroke="#d97706" strokeWidth="1"/>
        </svg>
      );
    default:
      return null;
  }
}

export function NodeComponent({ node }: NodeProps) {
  const { selectNode, moveNode, setHoveredNode, settings, connectionDraft, finishConnection, updateNode } = useDiagramStore();
  const dragRef = useRef<{ active: boolean; startX: number; startY: number } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('.port-handle')) return;
    if (settings.readonly || isEditing) return;
    e.stopPropagation();

    // Drop connection on node
    if (connectionDraft && connectionDraft.sourceNodeId !== node.id) {
      const targetPort = node.ports.find(p => p.type === 'target' || p.type === 'both');
      if (targetPort) finishConnection(node.id, targetPort.id);
      return;
    }

    const multi = e.shiftKey || e.ctrlKey || e.metaKey;
    dragRef.current = { active: false, startX: e.clientX, startY: e.clientY };

    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const d = Math.hypot(ev.clientX - dragRef.current.startX, ev.clientY - dragRef.current.startY);
      if (!dragRef.current.active && d > 4) {
        dragRef.current.active = true;
        if (!node.selected) selectNode(node.id, false);
      }
      if (dragRef.current.active && !node.locked) {
        const zoom = useDiagramStore.getState().model.viewport.zoom;
        useDiagramStore.getState().model.nodes.filter(n => n.selected && !n.locked).forEach(n => {
          moveNode(n.id, { x: n.position.x + ev.movementX / zoom, y: n.position.y + ev.movementY / zoom });
        });
      }
    };

    const onUp = () => {
      if (dragRef.current && !dragRef.current.active) {
        selectNode(node.id, multi);
      } else if (dragRef.current?.active) {
        useDiagramStore.getState().saveHistory('Move nodes');
      }
      dragRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [settings.readonly, node, selectNode, moveNode, connectionDraft, finishConnection, isEditing]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.port-handle')) return;
    e.stopPropagation();
    if (settings.readonly) return;
    setEditLabel(node.data.label as string ?? '');
    setIsEditing(true);
    setTimeout(() => inputRef.current?.select(), 30);
  };

  const commitEdit = () => {
    setIsEditing(false);
    if (editLabel.trim()) updateNode(node.id, { data: { ...node.data, label: editLabel } });
  };

  const color = (node.data.color as string) ?? '#334155';
  const isSpecial = ['decision', 'database', 'cloud', 'note'].includes(node.type);
  const textColor = node.type === 'note' ? '#78350f' : 'white';

  return (
    <div
      className={`diagram-node ${node.selected ? 'selected' : ''} ${node.locked ? 'locked' : ''}`}
      style={{
        position: 'absolute',
        left: node.position.x,
        top: node.position.y,
        width: node.size.width,
        height: node.size.height,
        cursor: node.locked ? 'not-allowed' : connectionDraft ? 'cell' : 'grab',
        userSelect: 'none',
        zIndex: node.selected ? node.zIndex + 100 : node.zIndex,
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => setHoveredNode(node.id)}
      onMouseLeave={() => setHoveredNode(null)}
    >
      {isSpecial ? (
        <NodeShape node={node} />
      ) : (
        <div style={{
          position: 'absolute', inset: 0,
          borderRadius: (node.type === 'input' || node.type === 'output') ? 999 : 10,
          background: `linear-gradient(145deg, ${color}f2, ${color}a8)`,
          border: node.selected ? '2px solid #818cf8' : '1.5px solid rgba(255,255,255,0.18)',
          boxShadow: node.selected
            ? '0 0 0 3px rgba(129,140,248,0.25), 0 8px 32px rgba(0,0,0,0.5)'
            : '0 4px 16px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)',
        }} />
      )}

      {node.locked && (
        <div style={{ position: 'absolute', top: 4, right: 7, fontSize: 9, opacity: 0.55, zIndex: 5, pointerEvents: 'none' }}>🔒</div>
      )}

      <div style={{
        position: 'absolute', inset: 0, zIndex: 5,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '6px 14px', pointerEvents: 'none',
      }}>
        {isEditing ? (
          <input
            ref={inputRef}
            value={editLabel}
            onChange={e => setEditLabel(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={e => { if (e.key === 'Enter') commitEdit(); if (e.key === 'Escape') setIsEditing(false); }}
            style={{
              background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.35)',
              outline: 'none', color: textColor, fontSize: 12, fontWeight: 600,
              textAlign: 'center', width: '90%', borderRadius: 4, padding: '2px 6px',
              fontFamily: 'inherit', pointerEvents: 'all',
            }}
            autoFocus
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <span style={{ color: textColor, fontSize: 12, fontWeight: 600, textAlign: 'center', lineHeight: 1.35, wordBreak: 'break-word' }}>
            {node.data.label as string ?? 'Node'}
          </span>
        )}
        {node.data.description && !isEditing && (
          <span style={{ color: textColor, fontSize: 10, opacity: 0.6, textAlign: 'center', marginTop: 2, lineHeight: 1.2 }}>
            {node.data.description as string}
          </span>
        )}
      </div>

      {node.ports.map(port => (
        <PortHandle key={port.id} port={port} node={node} />
      ))}
    </div>
  );
}
