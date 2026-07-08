# SyncSketch 🎨

SyncSketch is a production-quality, real-time collaborative whiteboard application designed for teams to sketch, design, brainstorm, and communicate in real time. Resembling modern workspace tools like Figma Jam, Excalidraw, and Miro, it features a glassmorphic dark theme, custom brushes, geometrical shape vectors, infinite canvas zoom/pan, multi-participant pointing cursors, instant room chats, and high-fidelity PNG & PDF exports.

## 🚀 Key Features

*   **Real-time Collaborative Drawing**: Broadcasts mouse strokes and geometric shapes dynamically to all active room participants.
*   **Infinite Viewport Navigation**: Scale and translate the workspace using mouse wheel zoom (centered on cursor) and mouse drag panning (middle button or Shift + Left click).
*   **Cursor Tracking & Labeling**: Renders live remote participant cursors with custom colors, names, and pen-action tags.
*   **Complete Whiteboard Toolset**: Pen, Brush, Marker, Highlighter, Eraser (with collision-based shape deletion), Rectangle, Circle, Line, Arrow, and Inline Canvas Text.
*   **Mini Room Chat**: Sync text messages in real time with quick-emoji palettes, unread count badges, and typing indicators.
*   **Aesthetic Dark Glassmorphic UI**: Floating toolbars, rounded panels, and glowing backdrops built using Tailwind CSS v4, Inter, and Plus Jakarta Sans typography.
*   **High Resolution Export**: Computes bounding boxes enclosing drawings to crop and save vector sketches as high-DPI transparent PNGs or print to PDF.
*   **Optimized Performance**: Batches cursor broadcast maps (every 45ms) and limits drawing socket traffic to avoid frame drops.

---

## ⚙️ Architecture & Data Flow

### Systems Architecture

```
                 +---------------------------------------+
                 |            Client Browser             |
                 |  (React 18 / Vite / Canvas API / TS)  |
                 +----+-----------------------------^----+
                      |                             |
                      | Socket.IO                   | Socket.IO
                      | Events                      | Broadcasts
                      v                             |
                 +----+-----------------------------+----+
                 |            Socket.IO Server           |
                 |      (Node.js / Express / CORS)       |
                 +---------------------------------------+
```

### Socket Event Flow

```
Client                                                  Server
  │                                                       │
  │ ─── join_room { roomId, userName } ─────────────────> │ (Creates room state, assigns color)
  │ <── room_sync { shapes, users, chatHistory } ──────── │ (Syncs history to new joiner)
  │                                                       │
  │ ─── cursor_move { x, y } ───────────────────────────> │ (Batches cursor lists in room)
  │ <── cursors_update_broadcast { userCursors } ──────── │ (Broadcasts batches every 45ms)
  │                                                       │
  │ ─── stroke_update { points, color, size } ──────────> │ (Relays active mouse drag lines)
  │ ─── shape_completed { Shape } ──────────────────────> │ (Appends completed shape to stack)
  │ <── shape_completed_broadcast { Shape } ───────────── │ (Broadcasts vector elements)
  │                                                       │
  │ ─── chat_message { text } ──────────────────────────> │ (Appends to room messages log)
  │ <── chat_message_broadcast { Message } ────────────── │ (Relays to all participants)
  │                                                       │
  ```

---

## 📂 Folder Structure

```
SyncSketch/
├── client/
│   ├── src/
│   │   ├── assets/            # Static assets
│   │   ├── canvas/            # Canvas rendering engine and pointer loops
│   │   │   └── WhiteboardCanvas.tsx
│   │   ├── components/        # UI components (Header, Toolbar, Sidebar, Chat)
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── CursorsOverlay.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── NotificationOverlay.tsx
│   │   │   ├── PropertiesPanel.tsx
│   │   │   └── Toolbar.tsx
│   │   ├── context/           # SyncSketch socket state management provider
│   │   │   └── SyncSketchContext.tsx
│   │   ├── pages/             # Landing & onboarding onboarding routes
│   │   │   └── LandingPage.tsx
│   │   ├── types/             # TS Interfaces (Shapes, Users, Messages)
│   │   │   └── canvas.ts
│   │   ├── utils/             # Vector math and canvas exports
│   │   │   ├── export.ts
│   │   │   └── geometry.ts
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts
├── server/
│   ├── index.js               # Node.js socket server entrypoint
│   ├── package.json
│   └── .env.example
├── README.md
└── .gitignore
```

---

## 🛠️ Installation & Local Development

### Prerequisites
*   [Node.js](https://nodejs.org/) (v16+)
*   npm

### 1. Set Up Server
1.  Navigate into the `server` directory:
    ```bash
    cd server
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the Socket.IO server:
    ```bash
    npm run dev
    ```
    The server will spin up on [http://localhost:5000](http://localhost:5000).

### 2. Set Up Client
1.  Open a new terminal and navigate to the `client` directory:
    ```bash
    cd client
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the Vite dev server:
    ```bash
    npm run dev
    ```
    Open [http://localhost:5173](http://localhost:5173) in your browser to start sketching!

---

## 🌐 Deploying to Production

### Deploying Backend to Render
1.  Sign in to [Render](https://render.com/).
2.  Click **New +** and select **Web Service**.
3.  Connect your GitHub repository.
4.  Configure the service:
    *   **Environment**: `Node`
    *   **Build Command**: `npm install`
    *   **Start Command**: `npm start`
5.  Add environment variables in the Render dashboard:
    *   `PORT`: `5000` (or leave empty, Render binds it automatically)
6.  Deploy the service and copy your public web service URL (e.g., `https://syncsketch-server.onrender.com`).

### Deploying Frontend to Vercel
1.  Sign in to [Vercel](https://vercel.com/).
2.  Click **Add New...** and select **Project**.
3.  Import your GitHub repository.
4.  Configure project overrides:
    *   **Framework Preset**: `Vite`
    *   **Root Directory**: `client`
    *   **Build Command**: `npm run build`
    *   **Output Directory**: `dist`
5.  Add the environment variable:
    *   `VITE_SOCKET_URL`: Set it to your Render backend web service URL (e.g., `https://syncsketch-server.onrender.com`).
6.  Click **Deploy**.

---

## 🖼️ Media & Previews

### Screenshots
*Place screenshot previews here to showcase the beautiful glassmorphic toolbar, collaborative cursors, and drawing tools.*

### Demo Video
*Place demo walkthrough video links here to demonstrate low-latency socket synchronization.*

---

## 🔮 Future Enhancements
*   **Database Persistence**: Store active room shape stacks inside MongoDB or PostgreSQL for persistent collaboration across reloads.
*   **PDF/Image Uploads**: Support dragging and dropping PNGs or PDFs onto the board as background canvas assets.
*   **Voice/Video Channels**: Integrate WebRTC to allow voice rooms alongside collaborative sketching.
*   **Shape Grouping & Rotation**: Advance the Selection Tool to handle shape grouping, scaling, and rotation.
