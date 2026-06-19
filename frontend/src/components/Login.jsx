import { useState } from 'react';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Username is required');
      return;
    }
    if (pin.length >= 4) {
      onLogin(username.trim(), pin);
    } else {
      setError('PIN must be at least 4 digits');
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center p-4">
      <div className="glass-panel w-full max-w-sm p-8 space-y-8 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(138,43,226,0.1)_0%,transparent_50%)] pointer-events-none" />
        
        <div className="text-center relative z-10">
          <h1 className="text-3xl font-bold tracking-wider text-white mb-2 font-mono">TALE<span className="text-accent-500">OS</span></h1>
          <p className="text-gray-400 text-sm">Secure Authentication Required</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-400 uppercase tracking-widest block">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              className="glass-input text-center text-lg font-mono"
              placeholder="Username"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-mono text-gray-400 uppercase tracking-widest block">Access PIN</label>
            <input 
              type="password" 
              value={pin}
              onChange={(e) => { setPin(e.target.value); setError(''); }}
              className="glass-input text-center text-2xl tracking-[0.5em] font-mono"
              placeholder="••••"
              maxLength={8}
            />
            {error && <p className="text-red-400 text-xs mt-1 text-center">{error}</p>}
          </div>
          
          <button type="submit" className="glass-button w-full">
            INITIALIZE CONNECTION
          </button>
        </form>
      </div>
    </div>
  );
}

