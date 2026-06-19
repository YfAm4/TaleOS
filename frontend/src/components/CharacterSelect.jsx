import { useState, useEffect } from 'react';

const ENNEAGRAM_PROFILES = {
  1: "The Reformer",
  2: "The Helper",
  3: "The Achiever",
  4: "The Individualist",
  5: "The Investigator",
  6: "The Loyalist",
  7: "The Enthusiast",
  8: "The Challenger",
  9: "The Peacemaker"
};

export default function CharacterSelect({ username, pin, onSelect, onCreateNew, onLogout }) {
  const [characters, setCharacters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [prevUsername, setPrevUsername] = useState(username);

  if (username !== prevUsername) {
    setPrevUsername(username);
    setLoading(true);
  }

  useEffect(() => {
    fetch(`${import.meta.env.VITE_BACKEND_URL}/characters/${username}`)
      .then(res => {
        if (!res.ok) {
          if (res.status === 404) return [];
          throw new Error('Failed to fetch characters');
        }
        return res.json();
      })
      .then(data => {
        setCharacters(Array.isArray(data) ? data : data.characters || []);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [username, pin]);


  return (
    <div className="min-h-screen flex py-12 justify-center bg-background px-4 relative overflow-y-auto">
      <div className="w-full max-w-4xl z-10 flex flex-col gap-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-light text-white tracking-widest uppercase mb-2">Awaken, Champion</h1>
          <p className="text-gray-400 font-mono text-sm">The Oracle awaits thy soul, {username}</p>
        </div>

        {loading ? (
          <div className="text-center font-mono text-indigo-400 animate-pulse">Consulting the fates...</div>
        ) : error ? (
          <div className="text-center text-red-500 font-mono bg-red-500/10 p-4 rounded border border-red-500/20 flex flex-col items-center gap-4">
            <p>{error}</p>
            <button onClick={onLogout} className="glass-button bg-red-900/20 text-red-300 hover:bg-red-900/40">
              Return to Login
            </button>
          </div>
        ) : characters.length === 0 ? (
          <div className="text-center text-gray-400 font-mono italic mb-8">No registered operatives found. Initialization required.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {characters.map(char => {
              const charClassDisplay = char.character_race && char.character_class 
                ? `${char.character_race} ${char.character_class}`
                : `APFE-${char.apfe_type || 'UNKNOWN'}`;
                
              return (
                <div 
                  key={char.id || char.character_name} 
                  className="p-5 rounded-xl border border-white/10 bg-black/40 hover:border-indigo-400 hover:bg-indigo-900/30 hover:shadow-[0_0_15px_rgba(99,102,241,0.5)] cursor-pointer group transition-all duration-300 relative overflow-hidden backdrop-blur-md"
                  onClick={() => onSelect(char)}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out"></div>
                  <h2 className="text-xl font-bold text-white mb-1 group-hover:text-indigo-300 transition-colors">{char.character_name}</h2>
                  <div className="font-mono text-xs text-gray-400 space-y-2 mt-4">
                    <div className="flex justify-between items-center">
                      <span>TYPE:</span> 
                      <span className="text-indigo-200 bg-indigo-900/40 px-2 py-0.5 rounded-full border border-indigo-500/30">
                        {charClassDisplay}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>STATUS:</span> 
                      <span className="text-amber-400">
                        {ENNEAGRAM_PROFILES[char.apfe_type] || 'ACTIVE'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-center gap-4">
          <button onClick={onLogout} className="glass-button px-6 py-2 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            Depart the Sanctum
          </button>
          <button 
            onClick={onCreateNew}
            className="glass-button px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-[0_0_10px_rgba(99,102,241,0.3)] flex items-center gap-2"
          >
            <span className="text-lg">+</span> Forge a New Soul
          </button>
        </div>
      </div>
    </div>
  );
}
