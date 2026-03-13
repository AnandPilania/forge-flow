import React, { useState, useEffect } from 'react';
import { useDiagramStore } from '../store/diagramStore';
import type { DiagramNode, DiagramEdge } from '../types';

const COLOR_PRESETS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b',
  '#22c55e', '#10b981', '#0ea5e9', '#64748b', '#334155',
];

function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
      {COLOR_PRESETS.map(c => (
        <div
          key={c}
          onClick={() => onChange(c)}
          style={{
            width: 20, height: 20, borderRadius: 4, background: c, cursor: 'pointer',
            border: value === c ? '2px solid white' : '2px solid transparent',
            transition: 'transform 0.1s',
          }}
          onMouseEnter={e => (e.currentTarget as HTMLDivElement).style.transform = 'scale(1.2)'}
          onMouseLeave={e => (e.currentTarget as HTMLDivElement).style.transform = 'scale(1)'}
        />
      ))}
      <input
        type="color" value={value || '#334155'}
        onChange={e => onChange(e.target.value)}
        style={{ width: 20, height: 20, borderRadius: 4, border: 'none', cursor: 'pointer', padding: 0 }}
        title="Custom color"
      />
    </div>
  );
}

function PropRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', marginBottom: 4 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
  color: 'rgba(255,255,255,0.9)', borderRadius: 6, padding: '6px 10px',
  fontSize: 12, outline: 'none', boxSizing: 'border-box',
};

function NodeProperties({ node }: { node: DiagramNode }) {
  const { updateNode, removeNode, lockNode, duplicateSelected } = useDiagramStore();
  const [label, setLabel] = useState(node.data.label as string ?? '');
  const [desc, setDesc] = useState(node.data.description as string ?? '');

  useEffect(() => {
    setLabel(node.data.label as string ?? '');
    setDesc(node.data.description as string ?? '');
  }, [node.id]);

  const update = (changes: Partial<DiagramNode>) => updateNode(node.id, changes);
  const updateData = (dataChanges: Record<string, unknown>) =>
    updateNode(node.id, { data: { ...node.data, ...dataChanges } });

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        Node Properties
      </div>

      <PropRow label="Label">
        <input
          style={inputStyle}
          value={label}
          onChange={e => setLabel(e.target.value)}
          onBlur={() => updateData({ label })}
          onKeyDown={e => { if (e.key === 'Enter') updateData({ label }); }}
        />
      </PropRow>

      <PropRow label="Description">
        <textarea
          style={{ ...inputStyle, resize: 'vertical', minHeight: 60 } as any}
          value={desc}
          onChange={e => setDesc(e.target.value)}
          onBlur={() => updateData({ description: desc })}
        />
      </PropRow>

      <PropRow label="Color">
        <ColorPicker value={node.data.color as string ?? '#334155'} onChange={c => updateData({ color: c })} />
      </PropRow>

      <PropRow label="Size">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>W</label>
            <input type="number" style={inputStyle} value={node.size.width}
              onChange={e => update({ size: { ...node.size, width: +e.target.value } })} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>H</label>
            <input type="number" style={inputStyle} value={node.size.height}
              onChange={e => update({ size: { ...node.size, height: +e.target.value } })} />
          </div>
        </div>
      </PropRow>

      <PropRow label="Position">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>X</label>
            <input type="number" style={inputStyle} value={Math.round(node.position.x)}
              onChange={e => update({ position: { ...node.position, x: +e.target.value } })} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Y</label>
            <input type="number" style={inputStyle} value={Math.round(node.position.y)}
              onChange={e => update({ position: { ...node.position, y: +e.target.value } })} />
          </div>
        </div>
      </PropRow>

      <PropRow label="Type">
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.05)', padding: '5px 10px', borderRadius: 6 }}>
          {node.type}
        </div>
      </PropRow>

      <PropRow label="Options">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[
            { key: 'locked', label: '🔒 Locked', value: node.locked },
            { key: 'hidden', label: '👁 Hidden', value: node.hidden },
          ].map(opt => (
            <label key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={opt.value}
                onChange={e => update({ [opt.key]: e.target.checked } as any)}
                style={{ accentColor: '#6366f1' }} />
              <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{opt.label}</span>
            </label>
          ))}
        </div>
      </PropRow>

      <PropRow label="ID">
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', fontFamily: 'monospace', wordBreak: 'break-all' }}>{node.id}</div>
      </PropRow>

      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <button onClick={duplicateSelected} style={{ ...btnStyle, flex: 1 }}>Duplicate</button>
        <button onClick={() => removeNode(node.id)} style={{ ...btnStyle, flex: 1, borderColor: 'rgba(239,68,68,0.4)', color: '#f87171' }}>Delete</button>
      </div>
    </div>
  );
}

function EdgeProperties({ edge }: { edge: DiagramEdge }) {
  const { updateEdge, removeEdge } = useDiagramStore();
  const [label, setLabel] = useState(edge.data.label as string ?? '');

  useEffect(() => { setLabel(edge.data.label as string ?? ''); }, [edge.id]);

  const updateData = (changes: Record<string, unknown>) =>
    updateEdge(edge.id, { data: { ...edge.data, ...changes } });

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#10b981', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        Edge Properties
      </div>

      <PropRow label="Label">
        <input style={inputStyle} value={label}
          onChange={e => setLabel(e.target.value)}
          onBlur={() => updateData({ label })}
          onKeyDown={e => { if (e.key === 'Enter') updateData({ label }); }}
          placeholder="Edge label..." />
      </PropRow>

      <PropRow label="Routing">
        <select value={edge.routing}
          onChange={e => updateEdge(edge.id, { routing: e.target.value as any })}
          style={{ ...inputStyle, cursor: 'pointer' }}>
          <option value="bezier">Bezier</option>
          <option value="straight">Straight</option>
          <option value="orthogonal">Orthogonal</option>
          <option value="smoothstep">Smooth Step</option>
        </select>
      </PropRow>

      <PropRow label="Markers">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>Start</label>
            <select value={edge.markerStart} onChange={e => updateEdge(edge.id, { markerStart: e.target.value as any })} style={{ ...inputStyle, cursor: 'pointer' }}>
              <option value="none">None</option>
              <option value="arrow">Arrow</option>
              <option value="arrowclosed">Arrow (filled)</option>
              <option value="dot">Dot</option>
              <option value="diamond">Diamond</option>
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)' }}>End</label>
            <select value={edge.markerEnd} onChange={e => updateEdge(edge.id, { markerEnd: e.target.value as any })} style={{ ...inputStyle, cursor: 'pointer' }}>
              <option value="none">None</option>
              <option value="arrow">Arrow</option>
              <option value="arrowclosed">Arrow (filled)</option>
              <option value="dot">Dot</option>
              <option value="diamond">Diamond</option>
            </select>
          </div>
        </div>
      </PropRow>

      <PropRow label="Color">
        <ColorPicker value={edge.data.color as string ?? '#64748b'} onChange={c => updateData({ color: c })} />
      </PropRow>

      <PropRow label="Options">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input type="checkbox" checked={!!edge.data.animated}
            onChange={e => updateData({ animated: e.target.checked })}
            style={{ accentColor: '#6366f1' }} />
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>✨ Animated</span>
        </label>
      </PropRow>

      <PropRow label="Connection">
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace', lineHeight: 1.8 }}>
          <div>from: {edge.source} [{edge.sourcePort}]</div>
          <div>to: {edge.target} [{edge.targetPort}]</div>
        </div>
      </PropRow>

      <button onClick={() => removeEdge(edge.id)} style={{ ...btnStyle, width: '100%', borderColor: 'rgba(239,68,68,0.4)', color: '#f87171', marginTop: 8 }}>
        Delete Edge
      </button>
    </div>
  );
}

export function PropertiesPanel() {
  const { model } = useDiagramStore();
  const selectedNodes = model.nodes.filter(n => n.selected);
  const selectedEdges = model.edges.filter(e => e.selected);

  const hasSelection = selectedNodes.length > 0 || selectedEdges.length > 0;

  return (
    <div style={{
      width: 220,
      background: 'rgba(15,23,42,0.95)',
      borderLeft: '1px solid rgba(255,255,255,0.06)',
      overflowY: 'auto',
      flexShrink: 0,
    }}>
      {!hasSelection && (
        <div style={{
          padding: 20, color: 'rgba(255,255,255,0.25)',
          fontSize: 12, textAlign: 'center', marginTop: 40,
        }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>◈</div>
          <div>Select a node or edge to edit its properties</div>
        </div>
      )}

      {selectedNodes.length === 1 && selectedEdges.length === 0 && (
        <NodeProperties node={selectedNodes[0]} />
      )}

      {selectedEdges.length === 1 && selectedNodes.length === 0 && (
        <EdgeProperties edge={selectedEdges[0]} />
      )}

      {(selectedNodes.length > 1 || (selectedNodes.length > 0 && selectedEdges.length > 0)) && (
        <div style={{ padding: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#818cf8', marginBottom: 12 }}>
            Multiple Selection
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>
            {selectedNodes.length} nodes, {selectedEdges.length} edges selected
          </div>
        </div>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.1)',
  color: 'rgba(255,255,255,0.7)',
  borderRadius: 6, padding: '6px 10px',
  fontSize: 11, cursor: 'pointer',
  transition: 'all 0.15s',
};
