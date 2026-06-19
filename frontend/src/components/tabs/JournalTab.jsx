import React from 'react';

export default function JournalTab({ gameState }) {
  const journal = gameState.journal || [
    { timestamp: "Day 1, Morning", entry: "After the skirmish at the crossroads, the party pressed deeper into the Thornwood..." }
  ];
  
  const backstory = gameState.backstory || "You are a traveler drawn to the region by strange omens.";

  return (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar flex flex-col">
      <h2 className="text-xl font-bold text-white mb-2 border-b border-white/10 pb-2 flex items-center gap-2 shrink-0">
        <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
        Adventure Log
      </h2>

      <div className="flex-1 space-y-4">
        {[...journal].reverse().map((entry, idx) => (
          <div key={idx} className="bg-amber-900/10 border border-amber-500/20 p-4 rounded-xl">
            <div className="text-xs font-mono text-amber-500/70 mb-2">{entry.timestamp}</div>
            <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{entry.entry}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 pt-4 border-t border-white/10 shrink-0">
        <h3 className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-3">Character Backstory</h3>
        <p className="text-gray-400 text-sm italic leading-relaxed bg-black/40 p-4 rounded-lg border border-white/5">
          {backstory}
        </p>
      </div>
    </div>
  );
}
