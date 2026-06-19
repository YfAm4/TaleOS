import React from 'react';

export default function SettingsTab({ settings, setSettings }) {
  const currentSettings = settings || { verbosity: 'Balanced', textSize: 'Normal', diceAnimation: true, showTags: false };

  const handleChange = (key, value) => {
    if (setSettings) {
      setSettings(prev => ({ ...prev, [key]: value }));
    }
  };

  return (
    <div className="p-4 space-y-8 h-full overflow-y-auto custom-scrollbar">
      <h2 className="text-xl font-bold text-white mb-2 border-b border-white/10 pb-2 flex items-center gap-2">
        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
        Settings
      </h2>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Narrative Verbosity</label>
          <div className="flex bg-black/40 border border-white/10 rounded-lg p-1">
            {['Brief', 'Balanced', 'Epic'].map(opt => (
              <button
                key={opt}
                onClick={() => handleChange('verbosity', opt)}
                className={`flex-1 text-sm py-2 rounded-md transition-colors ${currentSettings.verbosity === opt ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Text Size</label>
          <div className="flex bg-black/40 border border-white/10 rounded-lg p-1">
            {['Small', 'Normal', 'Large'].map(opt => (
              <button
                key={opt}
                onClick={() => handleChange('textSize', opt)}
                className={`flex-1 text-sm py-2 rounded-md transition-colors ${currentSettings.textSize === opt ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-sm text-gray-300">Dice Roller Animations</span>
          <button 
            onClick={() => handleChange('diceAnimation', !currentSettings.diceAnimation)}
            className={`w-12 h-6 rounded-full transition-colors relative ${currentSettings.diceAnimation ? 'bg-indigo-500' : 'bg-white/10'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${currentSettings.diceAnimation ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-4">
          <span className="text-sm text-gray-300">Show DM Mechanical Tags</span>
          <button 
            onClick={() => handleChange('showTags', !currentSettings.showTags)}
            className={`w-12 h-6 rounded-full transition-colors relative ${currentSettings.showTags ? 'bg-indigo-500' : 'bg-white/10'}`}
          >
            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${currentSettings.showTags ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
