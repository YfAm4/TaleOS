import React from 'react';
import DungeonGrid from '../DungeonGrid';
import WorldMap from '../WorldMap';

export default function MapTab({ gameState }) {
  const sceneType = gameState.scene?.type || 'dungeon';

  return (
    <div className="w-full h-full bg-black flex flex-col relative overflow-hidden">
      <div className="absolute top-4 left-4 z-10 pointer-events-none bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
        <h3 className="text-white font-bold text-lg">{gameState.scene?.name || "Unknown Region"}</h3>
        <p className="text-gray-400 text-xs font-mono capitalize">{sceneType}</p>
      </div>
      
      {sceneType === 'dungeon' ? (
        <DungeonGrid gameState={gameState} />
      ) : (
        <WorldMap gameState={gameState} />
      )}
    </div>
  );
}
