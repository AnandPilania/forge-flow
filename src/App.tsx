import React from 'react';
import { Toolbar } from './components/Toolbar';
import { Palette } from './components/Palette';
import { Canvas } from './components/Canvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useDiagramStore } from './store/diagramStore';

function App() {
  useKeyboardShortcuts();
  const { settings } = useDiagramStore();

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex', flexDirection: 'column',
      background: settings.theme === 'dark' ? '#0f172a' : '#f8fafc',
      fontFamily: '"Inter", "SF Pro Display", system-ui, sans-serif',
      overflow: 'hidden',
    }}>
      <Toolbar />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <Palette />
        <Canvas />
        <PropertiesPanel />
      </div>
    </div>
  );
}

export default App;
