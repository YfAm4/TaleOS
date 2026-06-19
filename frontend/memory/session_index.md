[Flash] [2026-06-17]
Goal: Build TaleOS frontend components (Login, GameUI, TacticalRadar) and configure TailwindCSS with a premium glassmorphic theme.
Status: Completed frontend task requirements.
Decisions:
- Implemented Canvas-based tactical radar for performance and glow effects.
- Set up custom tailwind config for `accent`, `background`, `surface`, and `border` colors.
Pointers:
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/Login.jsx
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/GameUI.jsx
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/TacticalRadar.jsx
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/task.md

[Flash] [2026-06-18]
Goal: Fix character creation, character select operative cards display, install & configure 3D dice rolling based on WebSocket rolls, and ensure production build.
Status: Completed Milestone 3.
Decisions:
- Adjusted backend character creation to only authenticate PIN for existing users, allowing first character registration to set the PIN.
- Corrected card rendering keys and properties to character_name in CharacterSelect.jsx.
- Configured vite-plugin-static-copy with stripBase: 5 to copy @3d-dice/dice-box assets correctly into build folder.
- Integrated DiceBox initialization and programmatic rolling in GameUI.jsx based on WS regex parsing.
Pointers:
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/backend/main.py
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/CharacterSelect.jsx
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/GameUI.jsx
- C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/vite.config.js
