import React, { useState, useEffect, useRef } from 'react';
import DiceRoller from './DiceRoller';

// Import Tabs
import CharacterSheetTab from './tabs/CharacterSheetTab';
import SpellbookTab from './tabs/SpellbookTab';
import JournalTab from './tabs/JournalTab';
import QuestsTab from './tabs/QuestsTab';
import InventoryTab from './tabs/InventoryTab';
import MapTab from './tabs/MapTab';
import CombatLogTab from './tabs/CombatLogTab';
import SettingsTab from './tabs/SettingsTab';

const rollRegex = /^Client\s+([^:]+?)\s+rolled\s+(\d+d\d+(?:\s*[+-]\s*\d+)?):\s*(?:\[([\d,\s*]+)\]|(\d+))/;

const MOCK_STATE = {
  player: {
    hp_current: 18,
    hp_max: 20,
    ac: 16,
    position: { x: 3, y: 5 },
    conditions: ["Blessed"],
    resource_current: 2,
    resource_max: 3,
    stats: { STR: 16, DEX: 10, CON: 14, INT: 8, WIS: 12, CHA: 16 }
  },
  scene: {
    id: "s1",
    name: "Goblin Ambush",
    description: "A dark forest road littered with broken carts.",
    type: "dungeon"
  },
  entities: [
    { id: "goblin_1", name: "Goblin Skirmisher", hp_current: 4, hp_max: 7, ac: 13, position: { x: 5, y: 5 }, relationship: "hostile", conditions: [] },
    { id: "goblin_2", name: "Goblin Archer", hp_current: 7, hp_max: 7, ac: 13, position: { x: 8, y: 2 }, relationship: "hostile", conditions: [] }
  ],
  quests: [
    { id: "q1", name: "Clear the Road", description: "Make the road safe for merchants.", status: "active", objectives: [{ text: "Slay the goblins", current: 1, max: 3, type: "kill" }] }
  ],
  journal: [
    { timestamp: "Day 1, Morning", entry: "After the skirmish at the crossroads, the party pressed deeper into the Thornwood..." }
  ],
  combat: {
    active: true,
    round: 2,
    initiative_order: [{ name: "Player", initiative: 18 }, { name: "Goblin Skirmisher", initiative: 11 }]
  },
  combatLog: [
    { type: "hit", text: "Player attacks Goblin Skirmisher for 8 damage." },
    { type: "condition", text: "Goblin Skirmisher is prone." }
  ],
  inventory: {
    gold: 15,
    items: ["Shortsword", "Leather Armor", "Potion of Healing"]
  },
  spells: {
    cantrips: ["Light", "Sacred Flame"],
    level_1: ["Cure Wounds", "Bless", "Shield of Faith"],
    slots_remaining: { 1: 2, 2: 0 },
    slots_max: { 1: 2, 2: 0 }
  }
};

const TAB_ICONS = {
  character: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>,
  spellbook: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>,
  journal: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>,
  quests: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>,
  inventory: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>,
  map: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"></path></svg>,
  combat: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z"></path></svg>,
  settings: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
};

export default function GameUI({ pin, character }) {
  const [logs, setLogs] = useState([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('CONNECTING...');
  const [gameState, setGameState] = useState(MOCK_STATE);
  const [activeTab, setActiveTab] = useState('character');
  const [settings, setSettings] = useState({ verbosity: 'Balanced', textSize: 'Normal', diceAnimation: true, showTags: false });

  const [diceRequest, setDiceRequest] = useState(null);

  const bottomRef = useRef(null);
  const wsRef = useRef(null);

  // Determine if Spellbook should be shown based on class
  const isSpellcaster = ['Cleric', 'Paladin', 'Wizard', 'Artificer', 'Bard', 'Warlock', 'Druid'].includes(character?.character_class);

  const TABS = [
    { id: 'character', label: 'Sheet', icon: TAB_ICONS.character },
    ...(isSpellcaster ? [{ id: 'spellbook', label: 'Spells', icon: TAB_ICONS.spellbook }] : []),
    { id: 'journal', label: 'Journal', icon: TAB_ICONS.journal },
    { id: 'quests', label: 'Quests', icon: TAB_ICONS.quests },
    { id: 'inventory', label: 'Bag', icon: TAB_ICONS.inventory },
    { id: 'map', label: 'Map', icon: TAB_ICONS.map },
    ...(gameState.combat?.active ? [{ id: 'combat', label: 'Combat', icon: TAB_ICONS.combat }] : []),
    { id: 'settings', label: 'Settings', icon: TAB_ICONS.settings },
  ];

  // No local DiceBox init needed anymore, DiceRoller handles its own instance.

  // Real WebSocket connection logic
  useEffect(() => {
    const clientId = character
      ? (character.character_name || character.username || 'unknown_user')
      : 'unknown_user';
    const wsUrl = `${import.meta.env.VITE_WS_URL}/${encodeURIComponent(clientId)}?pin=${encodeURIComponent(pin)}`;
    
    let wsInstance = null;
    let reconnectTimer = null;
    let isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;
      
      setStatus('CONNECTING...');
      wsInstance = new WebSocket(wsUrl);
      wsRef.current = wsInstance;
      
      wsInstance.onopen = () => {
        if (isUnmounted) return;
        setStatus('CONNECTED_SECURE');
        setLogs(prev => [
          ...prev, 
          { type: 'system', text: `Connection established. Authorization token [${pin}] accepted.` }
        ]);
        setLogs(prev => [
          ...prev, 
          { type: 'prose', text: 'You find yourself standing in a dimly lit chamber. The adventure begins...' }
        ]);
      };

      wsInstance.onmessage = (event) => {
        if (isUnmounted) return;
        
        try {
          const parsed = JSON.parse(event.data);
          
          switch (parsed.type) {
            case 'DM_NARRATIVE':
              setLogs(prev => [...prev, { type: 'prose', text: parsed.content }]);
              break;
            case 'STATE_UPDATE':
              setGameState(prev => {
                const newState = { ...prev };
                if (parsed.content.player) newState.player = { ...newState.player, ...parsed.content.player };
                if (parsed.content.entities) newState.entities = parsed.content.entities;
                if (parsed.content.scene) newState.scene = parsed.content.scene;
                return newState;
              });
              break;
            case 'DICE_REQUEST':
              setDiceRequest(parsed.content);
              break;
            case 'QUEST_UPDATE':
              setLogs(prev => [...prev, { type: 'system', text: `Quest Updated: ${parsed.content.quest_id}` }]);
              break;
            case 'COMBAT_START':
              setGameState(prev => ({ ...prev, combat: { active: true, ...parsed.content } }));
              setLogs(prev => [...prev, { type: 'system', text: 'Combat has started!' }]);
              break;
            case 'COMBAT_END':
              setGameState(prev => ({ ...prev, combat: { active: false } }));
              setLogs(prev => [...prev, { type: 'system', text: `Combat ended. Outcome: ${parsed.content.outcome}` }]);
              break;
            case 'JOURNAL_APPEND':
              setLogs(prev => [...prev, { type: 'system', text: 'Journal Updated.' }]);
              setGameState(prev => ({ ...prev, journal: [...(prev.journal || []), { timestamp: new Date().toLocaleTimeString(), entry: parsed.content }] }));
              break;
            case 'ERROR':
              setLogs(prev => [...prev, { type: 'system', text: `ERROR: ${parsed.content}` }]);
              break;
            default:
              setLogs(prev => [...prev, { type: 'system', text: JSON.stringify(parsed) }]);
          }
        } catch {
          // Fallback for non-JSON
          setLogs(prev => [...prev, { type: 'system', text: event.data }]);
        }
      };

      wsInstance.onclose = () => {
        if (isUnmounted) return;
        setStatus('DISCONNECTED');
        setLogs(prev => [...prev, { type: 'system', text: 'Connection lost. Attempting to reconnect in 5 seconds...' }]);
        
        reconnectTimer = setTimeout(() => {
          connect();
        }, 5000);
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      if (wsInstance) {
        wsInstance.close();
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
    };
  }, [pin, character, settings.diceAnimation]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setLogs(prev => [...prev, { type: 'system', text: 'System: Transmit failed. Connection offline.' }]);
      return;
    }
    
    setLogs(prev => [...prev, { type: 'user', text: `> ${input}` }]);
    wsRef.current.send(JSON.stringify({ type: 'PLAYER_ACTION', content: input }));
    setInput('');
  };

  const handleDiceResult = (result) => {
    setDiceRequest(null);
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'DICE_RESULT', content: result }));
      setLogs(prev => [...prev, { type: 'user', text: `> Rolled ${result.total} (${result.result} ${result.modifier >= 0 ? '+' : ''}${result.modifier}) for ${result.check}` }]);
    }
  };

  const textSizeClass = {
    'Small': 'text-xs',
    'Normal': 'text-sm',
    'Large': 'text-base'
  }[settings.textSize] || 'text-sm';

  return (
    <div className="flex flex-col lg:flex-row h-screen w-screen p-4 gap-4 bg-background text-gray-200 overflow-hidden">
      
      {/* Left Column - Terminal (60%) */}
      <div className="flex-[3] glass-panel flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-8 bg-gradient-to-b from-white/5 to-transparent flex items-center justify-between px-4 z-10 border-b border-white/5">
          <div className="flex items-center gap-4">
             <span className="text-[10px] font-mono text-gray-500">TALEOS_OS // TERMINAL</span>
             <span className="text-[10px] font-mono">
                STATUS: <span className={status === 'CONNECTED_SECURE' ? 'text-green-400' : 'text-yellow-400'}>{status}</span>
             </span>
          </div>
          <span className="text-[10px] font-mono text-accent-400">OP-{pin}</span>
        </div>
        
        {/* Log Area */}
        <div className={`flex-1 overflow-y-auto p-6 pt-12 space-y-4 font-mono ${textSizeClass} custom-scrollbar`}>
          {logs.map((log, idx) => (
            <div key={idx} className={`leading-relaxed ${
              log.type === 'system' ? 'text-gray-500' :
              log.type === 'user' ? 'text-accent-400' : 'text-gray-200'
            }`}>
              {log.text}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-black/40 border-t border-white/5">
          <form onSubmit={handleSend} className="relative flex items-center">
            <span className="absolute left-4 text-accent-500 font-mono">{'>'}</span>
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full bg-transparent border border-white/10 rounded-lg py-3 pl-10 pr-4 text-white font-mono focus:outline-none focus:border-accent-500 focus:bg-white/5 transition-all"
              placeholder="Enter command or action..."
              autoFocus
            />
          </form>
        </div>
      </div>

      {/* Right Column - Tabs (40%) */}
      <div className="flex-[2] glass-panel flex flex-col overflow-hidden">
        {/* Tab Bar */}
        <div className="flex overflow-x-auto custom-scrollbar border-b border-white/10 shrink-0 bg-black/20">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap outline-none ${
                activeTab === tab.id 
                  ? 'border-indigo-500 text-white bg-indigo-500/10' 
                  : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span className="font-mono text-xs uppercase tracking-wider">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden relative">
          {activeTab === 'character' && <CharacterSheetTab character={character} gameState={gameState} />}
          {activeTab === 'spellbook' && <SpellbookTab gameState={gameState} />}
          {activeTab === 'journal' && <JournalTab gameState={gameState} />}
          {activeTab === 'quests' && <QuestsTab gameState={gameState} />}
          {activeTab === 'inventory' && <InventoryTab gameState={gameState} />}
          {activeTab === 'map' && <MapTab gameState={gameState} />}
          {activeTab === 'combat' && <CombatLogTab gameState={gameState} />}
          {activeTab === 'settings' && <SettingsTab settings={settings} setSettings={setSettings} />}
        </div>
      </div>

      {/* Dice Roller Overlay */}
      {diceRequest && (
        <DiceRoller request={diceRequest} onResult={handleDiceResult} />
      )}
    </div>
  );
}
