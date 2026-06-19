import React from 'react';
import FeatureTooltip from '../FeatureTooltip';

export default function InventoryTab({ gameState }) {
  const inventory = gameState.inventory || {
    gold: 15,
    items: ["Shortsword", "Leather Armor", "Potion of Healing"]
  };

  return (
    <div className="p-4 space-y-6 h-full overflow-y-auto custom-scrollbar">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          Inventory
        </h2>
        <div className="text-right">
          <div className="text-xs text-gray-400 font-mono">Wealth</div>
          <div className="text-lg text-yellow-400 font-bold font-mono">
            {inventory.gold} gp
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {inventory.items.map((item, idx) => (
          <div key={idx} className="bg-black/40 border border-white/5 p-3 rounded-lg hover:border-white/20 transition-colors text-sm text-gray-200">
            {/* For now, we mock item tooltips by just rendering the name if it's not in DB, FeatureTooltip handles fallback */}
            <FeatureTooltip name={item} />
          </div>
        ))}
      </div>
    </div>
  );
}
