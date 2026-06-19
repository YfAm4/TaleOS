import React, { useEffect, useRef } from 'react';

export default function DungeonGrid({ gameState }) {
  const canvasRef = useRef(null);

  // Settings
  const CELL_SIZE = 50;
  const GRID_WIDTH = 20;
  const GRID_HEIGHT = 15;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (glowing lines on dark stone)
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.15)'; // Emerald tint for lines
    ctx.lineWidth = 1;

    for (let x = 0; x <= canvas.width; x += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += CELL_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Entities
    const entities = [];
    if (gameState.player?.position) {
      entities.push({
        ...gameState.player,
        id: 'player',
        name: gameState.player.name || 'P',
        relationship: 'player'
      });
    }
    if (gameState.entities) {
      entities.push(...gameState.entities);
    }

    entities.forEach(ent => {
      const pos = ent.position;
      if (!pos) return;

      const cx = pos.x * CELL_SIZE + CELL_SIZE / 2;
      const cy = pos.y * CELL_SIZE + CELL_SIZE / 2;
      const radius = CELL_SIZE / 2 - 6;

      // Color based on relationship
      let baseColor = '#4b5563'; // Neutral
      if (ent.relationship === 'player') baseColor = '#6366f1'; // Indigo
      if (ent.relationship === 'hostile') baseColor = '#ef4444'; // Red
      if (ent.relationship === 'friendly') baseColor = '#34d399'; // Emerald

      // Shadow/Glow
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = 10;

      // Draw Token
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#111827'; // Dark center
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = baseColor;
      ctx.stroke();

      ctx.shadowBlur = 0;

      // Draw HP Arc
      if (ent.hp_max && ent.hp_current !== undefined) {
        const hpRatio = Math.max(0, Math.min(1, ent.hp_current / ent.hp_max));
        ctx.beginPath();
        // Start from top (-PI/2), arc based on ratio
        ctx.arc(cx, cy, radius + 3, -Math.PI / 2, (-Math.PI / 2) + (Math.PI * 2 * hpRatio));
        ctx.strokeStyle = '#22c55e'; // Green HP
        if (hpRatio < 0.3) ctx.strokeStyle = '#ef4444'; // Red if low
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw Initials
      ctx.fillStyle = '#f3f4f6';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const initial = ent.name ? ent.name.charAt(0).toUpperCase() : '?';
      ctx.fillText(initial, cx, cy);
    });

    // Fog of war placeholder (If we had explored cells, we'd fillRect the unexplored ones black)
    // We'll leave it as fully visible for now or mask out edges
  }, [gameState]);

  return (
    <div className="w-full h-full bg-gray-950 flex items-center justify-center relative perspective-[1000px]">
      <div className="rotate-x-[25deg] transform-style-preserve-3d shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-emerald-500/20 rounded-lg overflow-hidden bg-[#0a0a0a]">
        <canvas 
          ref={canvasRef}
          width={GRID_WIDTH * CELL_SIZE}
          height={GRID_HEIGHT * CELL_SIZE}
          className="block"
        />
      </div>
    </div>
  );
}
