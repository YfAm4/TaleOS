import React from 'react';

export default function CombatLogTab({ gameState }) {
  const log = gameState.combatLog || [
    { type: "hit", text: "Player attacks Goblin Skirmisher for 8 damage." },
    { type: "condition", text: "Goblin Skirmisher is prone." }
  ];

  return (
    <div className="p-4 space-y-4 h-full overflow-y-auto custom-scrollbar flex flex-col">
      <h2 className="text-xl font-bold text-red-400 mb-2 border-b border-red-500/20 pb-2 flex items-center gap-2 shrink-0">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z"></path></svg>
        Combat Log
      </h2>

      <div className="flex-1 space-y-2 flex flex-col justify-end">
        {log.map((entry, idx) => {
          let colorClass = "text-gray-300 border-white/10 bg-white/5";
          if (entry.type === 'hit') colorClass = "text-amber-400 border-amber-500/20 bg-amber-900/10";
          if (entry.type === 'miss') colorClass = "text-gray-400 border-gray-500/20 bg-gray-900/30";
          if (entry.type === 'crit') colorClass = "text-yellow-400 font-bold border-yellow-500/30 bg-yellow-900/20";
          if (entry.type === 'condition') colorClass = "text-purple-300 border-purple-500/20 bg-purple-900/10";
          if (entry.type === 'death') colorClass = "text-red-400 font-bold border-red-500/30 bg-red-900/20";

          return (
            <div key={idx} className={`p-3 rounded-lg border text-sm ${colorClass}`}>
              {entry.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
