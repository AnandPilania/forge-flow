import React, { useRef, useCallback, useEffect, useState } from 'react';
import { useDiagramStore } from '../store/diagramStore';
import { NodeComponent } from './NodeComponent';
import { EdgeComponent, ConnectionLine } from './EdgeComponent';
import { screenToCanvas } from '../utils/geometry';

function Minimap() {
  const { model } = useDiagramStore();
  const W = 180, H = 120, PAD = 20;
  const allNodes = model.nodes.filter(n => !n.hidden);
  if (!allNodes.length) return null;

  const minX = Math.min(...allNodes.map(n => n.position.x)) - PAD;
  const minY = Math.min(...allNodes.map(n => n.position.y)) - PAD;
  const maxX = Math.max(...allNodes.map(n => n.position.x + n.size.width)) + PAD;
  const maxY = Math.max(...allNodes.map(n => n.position.y + n.size.height)) + PAD;
  const scale = Math.min(W / (maxX - minX || 1), H / (maxY - minY || 1)) * 0.92;
  const ox = (W - (maxX - minX) * scale) / 2;
  const oy = (H - (maxY - minY) * scale) / 2;

  return (
    <div style={{
      position: 'absolute', bottom: 16, right: 16, width: W, height: H,
      background: 'rgba(15,23,42,0.92)', border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: 8, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
    }}>
      <svg width={W} height={H}>
        {allNodes.map(n => {
          const x = (n.position.x - minX) * scale + ox;
          const y = (n.position.y - minY) * scale + oy;
          return (
            <rect key={n.id} x={x} y={y}
              width={Math.max(4, n.size.width * scale)} height={Math.max(3, n.size.height * scale)}
              rx={2} fill={(n.data.color as string) ?? '#475569'} opacity={n.selected ? 1 : 0.65} />
          );
        })}
      </svg>
      <div style={{ position: 'absolute', bottom: 3, left: 6, fontSize: 9, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
        MINIMAP
      </div>
    </div>
  );
}

export function Canvas() {
  const store = useDiagramStore();
  const { model, settings, connectionDraft, selectionBox } = store;
  const containerRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const [isDragOver, setIsDragOver] = useState(false);

  // Give store a ref to container for fitView
  useEffect(() => {
    store.setContainerRef(containerRef as React.RefObject<HTMLDivElement>);
  }, []);

  // Global mouse move — for connection draft + panning + selection box
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (isPanning.current) {
        store.panBy(e.clientX - lastMouse.current.x, e.clientY - lastMouse.current.y);
        lastMouse.current = { x: e.clientX, y: e.clientY };
        return;
      }
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pos = screenToCanvas(e.clientX, e.clientY, store.model.viewport, rect);

      if (store.connectionDraft) {
        store.updateConnectionDraft(pos.x, pos.y);
      }
      if (store.selectionBox) {
        store.updateSelectionBox(pos.x, pos.y);
      }
    };

    const onUp = () => {
      if (isPanning.current) { isPanning.current = false; return; }
      if (store.selectionBox) store.finishSelectionBox();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  });

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Alt+drag or middle mouse = pan
    if (e.button === 1 || e.altKey) {
      isPanning.current = true;
      lastMouse.current = { x: e.clientX, y: e.clientY };
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;

    const target = e.target as HTMLElement;
    const isCanvas = target === e.currentTarget || target.classList.contains('canvas-svg') || target.classList.contains('canvas-inner');

    if (!isCanvas) return;

    if (connectionDraft) { store.cancelConnection(); return; }

    store.deselectAll();

    const rect = containerRef.current!.getBoundingClientRect();
    const pos = screenToCanvas(e.clientX, e.clientY, model.viewport, rect);
    store.startSelectionBox(pos.x, pos.y);
  }, [connectionDraft, model.viewport]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const rect = containerRef.current!.getBoundingClientRect();
    const center = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    store.zoomTo(model.viewport.zoom * (e.deltaY > 0 ? 0.9 : 1.1), center);
  }, [model.viewport.zoom]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragOver(true); e.dataTransfer.dropEffect = 'copy';
  };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragOver(false);
    const data = e.dataTransfer.getData('application/x-diagram-palette');
    if (!data) return;
    const item = JSON.parse(data);
    const rect = containerRef.current!.getBoundingClientRect();
    const pos = screenToCanvas(e.clientX, e.clientY, model.viewport, rect);
    pos.x -= (item.defaultSize?.width ?? 160) / 2;
    pos.y -= (item.defaultSize?.height ?? 60) / 2;
    store.addNode(item.type, pos, item.defaultData);
  };

  const { viewport } = model;
  const visibleNodes = model.nodes.filter(n => !n.hidden);
  const visibleEdges = model.edges.filter(e => !e.hidden);

  // Selection box rect in screen space
  const sbScreenRect = selectionBox ? (() => {
    const x1 = Math.min(selectionBox.startX, selectionBox.endX) * viewport.zoom + viewport.x;
    const y1 = Math.min(selectionBox.startY, selectionBox.endY) * viewport.zoom + viewport.y;
    const w = Math.abs(selectionBox.endX - selectionBox.startX) * viewport.zoom;
    const h = Math.abs(selectionBox.endY - selectionBox.startY) * viewport.zoom;
    return { x: x1, y: y1, w, h };
  })() : null;

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        position: 'relative',
        overflow: 'hidden',
        background: settings.theme === 'dark' ? '#0f172a' : '#f1f5f9',
        cursor: isPanning.current ? 'grabbing' : connectionDraft ? 'crosshair' : 'default',
        outline: isDragOver ? '2px dashed #818cf8' : 'none',
        outlineOffset: -2,
      }}
      onMouseDown={handleMouseDown}
      onWheel={handleWheel}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Grid dots */}
      {settings.showGrid && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)`,
          backgroundSize: `${settings.gridSize * viewport.zoom}px ${settings.gridSize * viewport.zoom}px`,
          backgroundPosition: `${viewport.x % (settings.gridSize * viewport.zoom)}px ${viewport.y % (settings.gridSize * viewport.zoom)}px`,
        }} />
      )}

      {/* ─── Canvas transform layer ─── */}
      <div
        className="canvas-inner"
        style={{
          position: 'absolute',
          top: 0, left: 0,
          transformOrigin: '0 0',
          transform: `translate(${viewport.x}px,${viewport.y}px) scale(${viewport.zoom})`,
        }}
      >
        {/* SVG: edges + connection line, full viewport in canvas space */}
        <svg
          className="canvas-svg"
          style={{
            position: 'absolute',
            top: 0, left: 0,
            // Make SVG huge enough to cover all content; overflow visible handles the rest
            width: 8000, height: 8000,
            marginLeft: -4000, marginTop: -4000,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
          viewBox="-4000 -4000 8000 8000"
        >
          <defs>
            <style>{`@keyframes flowDash { to { stroke-dashoffset: -30; } }`}</style>
          </defs>
          {/* Enable pointer events on SVG children only */}
          <g style={{ pointerEvents: 'all' }}>
            {visibleEdges.map(edge => <EdgeComponent key={edge.id} edge={edge} />)}
          </g>
          <ConnectionLine />
        </svg>

        {/* Nodes layer */}
        {visibleNodes.map(node => (
          <NodeComponent key={node.id} node={node} />
        ))}
      </div>

      {/* Selection box */}
      {sbScreenRect && (
        <div style={{
          position: 'absolute',
          left: sbScreenRect.x, top: sbScreenRect.y,
          width: sbScreenRect.w, height: sbScreenRect.h,
          border: '1.5px dashed #818cf8',
          background: 'rgba(129,140,248,0.07)',
          pointerEvents: 'none', zIndex: 1000,
        }} />
      )}

      {/* Minimap */}
      {settings.showMinimap && <Minimap />}

      {/* Zoom % */}
      <div style={{
        position: 'absolute',
        bottom: settings.showMinimap ? 148 : 16, right: 16,
        background: 'rgba(15,23,42,0.85)', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 6, padding: '3px 9px',
        fontSize: 10, color: 'rgba(255,255,255,0.4)', fontFamily: 'monospace',
        pointerEvents: 'none',
      }}>
        {Math.round(viewport.zoom * 100)}%
      </div>

      {/* Empty state */}
      {visibleNodes.length === 0 && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          color: 'rgba(255,255,255,0.15)',
        }}>
          <div style={{ fontSize: 52, marginBottom: 14 }}>◈</div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.02em' }}>Drop nodes to start</div>
          <div style={{ fontSize: 13, marginTop: 6, opacity: 0.7 }}>Drag from the palette on the left</div>
        </div>
      )}
    </div>
  );
}
