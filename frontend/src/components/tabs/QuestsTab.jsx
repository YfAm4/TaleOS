import React from 'react';

export default function QuestsTab({ gameState }) {
  const quests = gameState.quests || [
    { 
      id: "q1", 
      name: "Clear the Road", 
      description: "Make the road safe for merchants.", 
      status: "active", 
      objectives: [{ text: "Slay the goblins", current: 1, max: 3, type: "kill" }] 
    }
  ];

  const activeQuests = quests.filter(q => q.status === "active");
  const completedQuests = quests.filter(q => q.status === "completed");

  return (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar">
      <h2 className="text-xl font-bold text-white mb-2 border-b border-white/10 pb-2 flex items-center gap-2">
        <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>
        Quests
      </h2>

      {activeQuests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xs font-mono text-emerald-500 uppercase tracking-widest">Active</h3>
          {activeQuests.map(quest => (
            <div key={quest.id} className="bg-emerald-900/10 border border-emerald-500/30 p-4 rounded-xl">
              <h4 className="text-white font-bold mb-1">{quest.name}</h4>
              <p className="text-gray-400 text-sm mb-4">{quest.description}</p>
              
              <div className="space-y-3">
                {quest.objectives.map((obj, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs text-gray-300">
                      <span className="flex items-center gap-2">
                        {obj.type === 'kill' && <svg className="w-3 h-3 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>}
                        {obj.text}
                      </span>
                      <span className="font-mono">{obj.current} / {obj.max}</span>
                    </div>
                    <div className="w-full bg-black/50 rounded-full h-1.5 border border-white/5 overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, (obj.current / obj.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {completedQuests.length > 0 && (
        <div className="space-y-4 mt-6">
          <h3 className="text-xs font-mono text-gray-500 uppercase tracking-widest">Completed</h3>
          {completedQuests.map(quest => (
            <div key={quest.id} className="bg-white/5 border border-white/10 p-3 rounded-lg opacity-60">
              <h4 className="text-gray-300 font-bold line-through">{quest.name}</h4>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
