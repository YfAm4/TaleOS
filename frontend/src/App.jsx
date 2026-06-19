import { useState, useEffect } from 'react';
import Login from './components/Login';
import GameUI from './components/GameUI';
import CharacterSelect from './components/CharacterSelect';
import CharacterCreate from './components/CharacterCreate';
import { CodexProvider } from './contexts/CodexContext';
import CodexWindow from './components/CodexWindow';
import './index.css';

function App() {
  useEffect(() => {
    const handleContextMenu = (e) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  const [view, setView] = useState('login'); // 'login', 'select', 'create', 'game'
  const [userUsername, setUserUsername] = useState(null);
  const [userPin, setUserPin] = useState(null);
  const [activeCharacter, setActiveCharacter] = useState(null);

  const handleLogin = (username, pin) => {
    setUserUsername(username);
    setUserPin(pin);
    setView('select');
  };

  const handleCharacterSelect = (char) => {
    setActiveCharacter(char);
    setView('game');
  };

  const handleLogout = () => {
    setUserUsername(null);
    setUserPin(null);
    setView('login');
  };

  return (
    <CodexProvider>
      <div className="bg-background min-h-screen text-gray-200 selection:bg-accent-500 selection:text-white">
        {view === 'login' && <Login onLogin={handleLogin} />}
        
        {view === 'select' && (
          <CharacterSelect 
            username={userUsername} 
            pin={userPin}
            onSelect={handleCharacterSelect}
            onCreateNew={() => setView('create')}
            onLogout={handleLogout}
          />
        )}
        
        {view === 'create' && (
          <CharacterCreate 
            username={userUsername}
            pin={userPin}
            onCreated={() => setView('select')}
            onCancel={() => setView('select')}
            onLogout={handleLogout}
          />
        )}
        
        {view === 'game' && <GameUI pin={userPin} character={activeCharacter} />}
        <CodexWindow />
      </div>
    </CodexProvider>
  );
}

export default App;
