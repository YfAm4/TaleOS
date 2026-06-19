import React from 'react';
import FeatureTooltip from '../FeatureTooltip';

export default function SpellbookTab({ gameState }) {
  const spells = gameState.spells || {
    cantrips: ["Light", "Sacred Flame"],
    level_1: ["Cure Wounds", "Bless", "Shield of Faith"],
    slots_remaining: { 1: 2, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
    slots_max: { 1: 2, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 }
  };

  const renderSlotCircles = (remaining, max) => {
    return Array.from({ length: max }).map((_, i) => (
      <div 
        key={i} 
        className={`w-3 h-3 rounded-full border ${i < remaining ? 'bg-purple-500 border-purple-400' : 'bg-transparent border-white/20'}`} 
      />
    ));
  };

  return (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar">
      <h2 className="text-xl font-bold text-white mb-4 border-b border-white/10 pb-2 flex items-center gap-2">
        <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
        Spellbook
      </h2>

      {/* Cantrips */}
      <div className="space-y-2">
        <h3 className="text-sm font-mono text-blue-300 uppercase tracking-wider">Cantrips (At-Will)</h3>
        <div className="grid grid-cols-1 gap-2">
          {spells.cantrips.map(spell => (
            <div key={spell} className="bg-white/5 border border-white/5 p-3 rounded-lg hover:border-blue-500/30 transition-colors">
              <FeatureTooltip name={spell} />
            </div>
          ))}
        </div>
      </div>

      {/* Level 1 Spells */}
      {spells.level_1 && spells.level_1.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono text-purple-300 uppercase tracking-wider">1st Level Spells</h3>
            <div className="flex gap-1">
              {renderSlotCircles(spells.slots_remaining[1], spells.slots_max[1])}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {spells.level_1.map(spell => (
              <div key={spell} className="bg-white/5 border border-white/5 p-3 rounded-lg hover:border-purple-500/30 transition-colors">
                <FeatureTooltip name={spell} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
