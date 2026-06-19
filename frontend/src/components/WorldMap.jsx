import React from 'react';

export default function WorldMap({ gameState }) {
  // Placeholder World Map
  return (
    <div className="w-full h-full relative bg-amber-900/20 flex items-center justify-center overflow-hidden">
      {/* Decorative old map styling */}
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fcd34d 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      
      <div className="absolute text-amber-500/30 text-9xl font-serif pointer-events-none rotate-[-15deg] select-none">
        TALEOS
      </div>

      <div className="relative w-[600px] h-[400px] border-2 border-amber-700/50 rounded-3xl bg-amber-950/40 shadow-2xl overflow-hidden backdrop-blur-sm flex items-center justify-center">
        {/* Placeholder Nodes */}
        <div className="absolute top-[30%] left-[20%] w-4 h-4 bg-amber-500 rounded-full shadow-[0_0_15px_#f59e0b] animate-pulse">
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-mono text-amber-300">
            {gameState.scene?.name || "Current Location"}
          </div>
        </div>
        
        <div className="absolute top-[60%] left-[70%] w-3 h-3 bg-gray-500 rounded-full">
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-mono text-gray-400">
            Capital City
          </div>
        </div>

        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <path d="M 120 120 Q 300 150 420 240" fill="none" stroke="rgba(245, 158, 11, 0.3)" strokeWidth="2" strokeDasharray="5,5" />
        </svg>
      </div>
    </div>
  );
}
