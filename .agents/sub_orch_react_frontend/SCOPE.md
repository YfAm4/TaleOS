# Scope: React Frontend with 3D Dice (M3)

## Goal
- Integrate the `@3d-dice/dice-box` library in the Vite + React frontend (`frontend/`).
- Build a real-time Chat UI inside `frontend/src/components/GameUI.jsx` that connects to the FastAPI backend WebSocket endpoint, exchanges chat messages, and triggers 3D physics dice rolls on appropriate commands.

## Requirements
- **Dependency installation**:
  - Add `@3d-dice/dice-box` to `package.json` dependencies if not present.
  - Install dependencies using `npm install` inside the `frontend/` folder.
- **3D Dice Box Integration**:
  - Initialize the `DiceBox` object pointing to the pre-loaded assets (e.g. `assetPath: "/assets/"` or relative path) inside `GameUI.jsx`.
  - Embed a container DOM element with a specific ID (e.g. `<div id="dice-box">`) to hold the canvas.
  - Support triggering 3D dice rolls when a user types `/roll <dice>` (e.g., `/roll 2d6` or `/roll d20`) or triggers combat commands.
- **WebSocket Chat Terminal**:
  - Establish a WebSocket connection in `GameUI.jsx` to `ws://127.0.0.1:8000/ws/{client_id}`.
  - Display incoming server logs and narrative prose in the terminal logs.
  - Send user commands and messages to the backend WebSocket hub.
- **Production Build**:
  - Ensure running `npm run build` completes successfully inside the `frontend/` folder with zero compiler or bundling errors.
