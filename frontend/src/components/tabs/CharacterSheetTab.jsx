import React from 'react';
import FeatureTooltip from '../FeatureTooltip';

export default function CharacterSheetTab({ character, gameState }) {
  const stats = gameState.player?.stats || { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 };
  const hp_current = gameState.player?.hp_current || 10;
  const hp_max = gameState.player?.hp_max || 10;
  const ac = gameState.player?.ac || 10;
  const prof_bonus = 2; // Mock
  const speed = "30 ft";

  const getModifier = (score) => {
    const mod = Math.floor((score - 10) / 2);
    return mod >= 0 ? `+${mod}` : mod;
  };

  const hpPercent = Math.max(0, Math.min(100, (hp_current / hp_max) * 100));

  return (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">{character?.character_name || "Unknown"}</h2>
          <p className="text-indigo-300 text-sm">
            Level 1 {character?.character_race} {character?.character_subclass || character?.character_class}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-400 font-mono">AC</div>
          <div className="text-2xl text-white font-bold bg-white/10 rounded-lg px-3 py-1 border border-white/20">
            {ac}
          </div>
        </div>
      </div>

      {/* HP Bar */}
      <div>
        <div className="flex justify-between text-xs font-mono text-gray-400 uppercase mb-1">
          <span>Hit Points</span>
          <span>{hp_current} / {hp_max}</span>
        </div>
        <div className="w-full bg-black/50 rounded-full h-3 border border-white/10 overflow-hidden relative">
          <div 
            className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-500"
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>

      {/* Ability Scores */}
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(stats).map(([stat, score]) => (
          <div key={stat} className="bg-black/40 border border-white/5 rounded-xl p-3 text-center flex flex-col justify-center relative overflow-hidden group hover:border-indigo-500/30 transition-colors">
            <div className="text-xs font-mono text-indigo-400 mb-1">{stat}</div>
            <div className="text-2xl text-white font-bold">{score}</div>
            <div className="absolute bottom-1 right-2 text-xs font-mono text-gray-500 group-hover:text-indigo-300">
              {getModifier(score)}
            </div>
          </div>
        ))}
      </div>

      {/* Mechanics */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <span className="block text-xs font-mono text-gray-400 mb-1">Proficiency Bonus</span>
          <span className="text-white">+{prof_bonus}</span>
        </div>
        <div className="bg-white/5 p-3 rounded-lg border border-white/10">
          <span className="block text-xs font-mono text-gray-400 mb-1">Speed</span>
          <span className="text-white">{speed}</span>
        </div>
      </div>

      {/* Class Resources (Mock) */}
      <div className="bg-indigo-900/20 border border-indigo-500/20 p-4 rounded-xl">
        <span className="block text-xs font-mono text-indigo-300 mb-2 uppercase tracking-wider">Class Resource</span>
        <div className="flex items-center gap-2">
          <span className="text-gray-300 text-sm">Action Surge (1/1)</span>
        </div>
      </div>
    </div>
  );
}
