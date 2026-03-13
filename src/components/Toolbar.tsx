import React, { useState } from 'react';
import { useDiagramStore } from '../store/diagramStore';

function ToolButton({
  onClick, title, children, active, danger
}: {
  onClick: () => void; title: string; children: React.ReactNode; active?: boolean; danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: 32, height: 32, borderRadius: 6,
        background: active ? 'rgba(99,102,241,0.3)' : danger ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.05)',
        border: active ? '1px solid rgba(99,102,241,0.6)' : danger ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(255,255,255,0.08)',
        color: active ? '#a5b4fc' : danger ? '#f87171' : 'rgba(255,255,255,0.7)',
        cursor: 'pointer',
        fontSize: 14,
        transition: 'all 0.15s ease',
        flexShrink: 0,
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)';
      }}
      onMouseLeave={e => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.background = danger ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.05)';
      }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 24, background: 'rgba(255,255,255,0.08)', flexShrink: 0 }} />;
}

function SelectTool({ label, value, options, onChange }: {
  label: string; value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      title={label}
      style={{
        background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
        color: 'rgba(255,255,255,0.8)', borderRadius: 6, padding: '4px 8px',
        fontSize: 11, cursor: 'pointer', outline: 'none', height: 32,
      }}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function Toolbar() {
  const {
    undo, redo, historyIndex, history,
    zoomIn, zoomOut, fitView, resetView,
    selectAll, deselectAll, removeSelected, duplicateSelected,
    copy, paste, cut, clipboard,
    groupSelected, autoLayout,
    settings, updateSettings,
    model, exportJSON, importJSON, exportSVG,
    model: { nodes, edges },
  } = useDiagramStore();

  const [showExport, setShowExport] = useState(false);
  const selectedCount = nodes.filter(n => n.selected).length + edges.filter(e => e.selected).length;
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = ev => importJSON(ev.target?.result as string);
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleExportJSON = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'diagram.json'; a.click();
    URL.revokeObjectURL(url);
    setShowExport(false);
  };

  const handleExportSVG = () => {
    const svg = exportSVG();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'diagram.svg'; a.click();
    URL.revokeObjectURL(url);
    setShowExport(false);
  };

  return (
    <div style={{
      height: 52,
      background: 'rgba(15,23,42,0.98)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      display: 'flex', alignItems: 'center',
      padding: '0 12px', gap: 6,
      flexShrink: 0,
      backdropFilter: 'blur(8px)',
    }}>
      {/* Logo */}
      <div style={{
        fontSize: 14, fontWeight: 800, color: '#818cf8',
        fontFamily: 'monospace', letterSpacing: '0.05em',
        marginRight: 12, flexShrink: 0,
      }}>
        ◈ REACT-FLOW
      </div>

      <Divider />

      {/* History */}
      <ToolButton onClick={undo} title="Undo (Ctrl+Z)" active={false}>
        <span style={{ opacity: canUndo ? 1 : 0.3 }}>↩</span>
      </ToolButton>
      <ToolButton onClick={redo} title="Redo (Ctrl+Y)">
        <span style={{ opacity: canRedo ? 1 : 0.3 }}>↪</span>
      </ToolButton>

      <Divider />

      {/* Clipboard */}
      <ToolButton onClick={copy} title="Copy (Ctrl+C)">📋</ToolButton>
      <ToolButton onClick={paste} title="Paste (Ctrl+V)">
        <span style={{ opacity: clipboard ? 1 : 0.3 }}>📌</span>
      </ToolButton>
      <ToolButton onClick={cut} title="Cut (Ctrl+X)">✂️</ToolButton>

      <Divider />

      {/* Selection */}
      <ToolButton onClick={selectAll} title="Select All (Ctrl+A)">⊞</ToolButton>
      <ToolButton onClick={deselectAll} title="Deselect All">⊟</ToolButton>
      {selectedCount > 0 && (
        <>
          <ToolButton onClick={duplicateSelected} title="Duplicate (Ctrl+D)">⧉</ToolButton>
          <ToolButton onClick={groupSelected} title="Group (Ctrl+G)">◫</ToolButton>
          <ToolButton onClick={removeSelected} title="Delete (Del)" danger>🗑</ToolButton>
        </>
      )}

      <Divider />

      {/* View */}
      <ToolButton onClick={zoomIn} title="Zoom In">+</ToolButton>
      <ToolButton onClick={zoomOut} title="Zoom Out">−</ToolButton>
      <ToolButton onClick={fitView} title="Fit View (F)">⊡</ToolButton>
      <ToolButton onClick={resetView} title="Reset View">⌂</ToolButton>

      <Divider />

      {/* Layout */}
      <SelectTool
        label="Auto Layout"
        value=""
        options={[
          { value: '', label: '⚙ Layout' },
          { value: 'dagre', label: 'Layered (LR)' },
          { value: 'tree', label: 'Tree' },
          { value: 'grid', label: 'Grid' },
        ]}
        onChange={v => { if (v) autoLayout(v as any); }}
      />

      <Divider />

      {/* Edge routing */}
      <SelectTool
        label="Edge Routing"
        value={settings.edgeRouting}
        options={[
          { value: 'bezier', label: '∿ Bezier' },
          { value: 'straight', label: '— Straight' },
          { value: 'orthogonal', label: '⊢ Orthogonal' },
          { value: 'smoothstep', label: '⌐ Smooth Step' },
        ]}
        onChange={v => updateSettings({ edgeRouting: v as any })}
      />

      <Divider />

      {/* Toggles */}
      <ToolButton onClick={() => updateSettings({ showGrid: !settings.showGrid })} title="Toggle Grid" active={settings.showGrid}>
        ⊞
      </ToolButton>
      <ToolButton onClick={() => updateSettings({ snapToGrid: !settings.snapToGrid })} title="Snap to Grid" active={settings.snapToGrid}>
        🧲
      </ToolButton>
      <ToolButton onClick={() => updateSettings({ showMinimap: !settings.showMinimap })} title="Toggle Minimap" active={settings.showMinimap}>
        🗺
      </ToolButton>
      <ToolButton onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })} title="Toggle Theme">
        {settings.theme === 'dark' ? '☀️' : '🌙'}
      </ToolButton>
      <ToolButton onClick={() => updateSettings({ readonly: !settings.readonly })} title="Toggle Readonly" active={settings.readonly}>
        🔒
      </ToolButton>

      <Divider />

      {/* Import/Export */}
      <div style={{ position: 'relative' }}>
        <ToolButton onClick={() => setShowExport(v => !v)} title="Export" active={showExport}>
          ⬆
        </ToolButton>
        {showExport && (
          <div style={{
            position: 'absolute', top: 36, left: 0, zIndex: 999,
            background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 8, padding: 8, display: 'flex', flexDirection: 'column', gap: 4,
            minWidth: 140, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}>
            <button onClick={handleExportJSON} style={menuItemStyle}>📄 Export JSON</button>
            <button onClick={handleExportSVG} style={menuItemStyle}>🖼 Export SVG</button>
            <button onClick={handleImport} style={menuItemStyle}>📂 Import JSON</button>
          </div>
        )}
      </div>

      {/* Stats */}
      <div style={{ marginLeft: 'auto', flexShrink: 0, display: 'flex', gap: 12, fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>
        <span>{nodes.length} nodes</span>
        <span>{edges.length} edges</span>
        {selectedCount > 0 && <span style={{ color: '#818cf8' }}>{selectedCount} selected</span>}
      </div>
    </div>
  );
}

const menuItemStyle: React.CSSProperties = {
  background: 'none', border: 'none',
  color: 'rgba(255,255,255,0.8)', cursor: 'pointer',
  padding: '6px 10px', borderRadius: 6,
  textAlign: 'left', fontSize: 12, width: '100%',
  transition: 'background 0.15s',
};
