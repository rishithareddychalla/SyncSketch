import React from 'react';
import { SyncSketchProvider, useSyncSketch } from './context/SyncSketchContext';
import { LandingPage } from './pages/LandingPage';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { WhiteboardCanvas } from './canvas/WhiteboardCanvas';
import { CursorsOverlay } from './components/CursorsOverlay';
import { ChatPanel } from './components/ChatPanel';
import { NotificationOverlay } from './components/NotificationOverlay';

const WorkspaceContent: React.FC = () => {
  const { roomId } = useSyncSketch();

  if (!roomId) {
    return <LandingPage />;
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-zinc-950">
      {/* Upper Navigation Bar & Latency details */}
      <Header />

      {/* Floating Toolbar Selection */}
      <Toolbar />

      {/* Brush, Color & Undo Panels */}
      <PropertiesPanel />

      {/* Primary HTML5 Canvas Renderer */}
      <WhiteboardCanvas />

      {/* Remote Participant Cursors & Labels */}
      <CursorsOverlay />

      {/* Floating Chat Box Side-Drawer */}
      <ChatPanel />

      {/* Alerts notification toast layer */}
      <NotificationOverlay />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <SyncSketchProvider>
      <WorkspaceContent />
    </SyncSketchProvider>
  );
};

export default App;
