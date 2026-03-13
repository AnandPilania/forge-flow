import React from 'react';
import { PALETTE_ITEMS } from '../utils/defaults';
import type { PaletteItem } from '../types';

function PaletteItemCard({ item }: { item: PaletteItem }) {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('application/x-diagram-palette', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '9px 12px',
        borderRadius: 8,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.07)',
        cursor: 'grab',
        transition: 'all 0.15s ease',
        userSelect: 'none',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.background = 'rgba(99,102,241,0.15)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(99,102,241,0.4)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateX(3px)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)';
        (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,255,255,0.07)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateX(0)';
      }}
    >
      <span style={{ fontSize: 20, lineHeight: 1 }}>{item.icon}</span>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>{item.label}</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>{item.description}</div>
      </div>
    </div>
  );
}

export function Palette() {
  return (
    <div style={{
      width: 200,
      background: 'rgba(15,23,42,0.95)',
      borderRight: '1px solid rgba(255,255,255,0.06)',
      display: 'flex', flexDirection: 'column',
      padding: '16px 12px',
      gap: 8,
      overflowY: 'auto',
    }}>
      <div style={{
        fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
        color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase',
        paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.06)',
        marginBottom: 4,
      }}>
        PALETTE
      </div>
      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.25)', marginBottom: 4 }}>
        Drag nodes onto canvas
      </div>
      {PALETTE_ITEMS.map(item => (
        <PaletteItemCard key={item.id} item={item} />
      ))}

      <div style={{
        marginTop: 16, padding: '12px',
        background: 'rgba(99,102,241,0.08)',
        borderRadius: 8,
        border: '1px solid rgba(99,102,241,0.2)',
      }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: '#818cf8', marginBottom: 8, letterSpacing: '0.08em' }}>SHORTCUTS</div>
        {[
          ['Del / Backspace', 'Delete selected'],
          ['Ctrl+Z', 'Undo'],
          ['Ctrl+Y', 'Redo'],
          ['Ctrl+C', 'Copy'],
          ['Ctrl+V', 'Paste'],
          ['Ctrl+A', 'Select All'],
          ['Ctrl+D', 'Duplicate'],
          ['Ctrl+G', 'Group'],
          ['F', 'Fit View'],
          ['Scroll', 'Zoom in/out'],
          ['Alt+Drag', 'Pan canvas'],
        ].map(([key, action]) => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace',
              background: 'rgba(255,255,255,0.06)', padding: '1px 5px', borderRadius: 3 }}>{key}</span>
            <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)' }}>{action}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
