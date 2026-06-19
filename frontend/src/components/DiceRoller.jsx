import React, { useEffect, useState, useRef } from 'react';
import DiceBox from '@3d-dice/dice-box';

export default function DiceRoller({ request, onResult }) {
  const [rolling, setRolling] = useState(false);
  const [resultData, setResultData] = useState(null);
  const diceBoxRef = useRef(null);

  useEffect(() => {
    const box = new DiceBox("#dice-box", {
      assetPath: '/assets/',
      theme: 'default',
      scale: 6
    });
    
    box.init().then(() => {
      diceBoxRef.current = box;
    }).catch(err => {
      console.error('Failed to initialize DiceBox:', err);
    });

    return () => {
      if (diceBoxRef.current && typeof diceBoxRef.current.clear === 'function') {
        diceBoxRef.current.clear();
      }
    };
  }, []);

  const handleRoll = async () => {
    if (!diceBoxRef.current || rolling) return;
    setRolling(true);

    const checkName = request.check || "Check";
    const modString = request.modifier ? String(request.modifier) : "+0";
    const modValue = parseInt(modString, 10) || 0;
    
    try {
      // Assuming all requests are 1d20 for now
      const rolls = await diceBoxRef.current.roll("1d20");
      
      // rolls is typically an array of result objects
      const baseResult = rolls[0].value;
      const total = baseResult + modValue;

      const resultPayload = {
        check: checkName,
        result: baseResult,
        modifier: modValue,
        total: total
      };

      setResultData(resultPayload);
      
      // Auto-submit after 2 seconds
      setTimeout(() => {
        onResult(resultPayload);
      }, 2000);

    } catch (err) {
      console.error("Dice roll failed", err);
      setRolling(false);
    }
  };

  if (!request) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute top-1/4 flex flex-col items-center gap-4 bg-black/80 p-8 rounded-2xl border border-white/20 shadow-[0_0_50px_rgba(99,102,241,0.3)]">
        
        <h2 className="text-2xl text-white font-bold tracking-widest uppercase">{request.check || "Action"}</h2>
        <div className="text-gray-400 font-mono text-sm">Modifier: <span className="text-indigo-400">{request.modifier || "+0"}</span></div>
        
        {!resultData && !rolling && (
          <button 
            onClick={handleRoll}
            className="mt-4 glass-button bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-8 text-lg animate-pulse"
          >
            Roll 1d20
          </button>
        )}

        {rolling && !resultData && (
          <div className="mt-4 text-indigo-400 font-mono animate-pulse">Rolling...</div>
        )}

        {resultData && (
          <div className="mt-4 flex flex-col items-center gap-2 animate-in fade-in zoom-in duration-500">
            <div className="flex items-center gap-4 text-2xl font-mono text-gray-300">
              <span>{resultData.result}</span>
              <span className="text-gray-500">{resultData.modifier >= 0 ? '+' : ''}{resultData.modifier}</span>
              <span className="text-gray-500">=</span>
              <span className={`text-4xl font-bold ${resultData.result === 20 ? 'text-yellow-400' : resultData.result === 1 ? 'text-red-500' : 'text-white'}`}>
                {resultData.total}
              </span>
            </div>
            {resultData.result === 20 && <div className="text-yellow-400 font-bold uppercase tracking-widest mt-2">Critical Success!</div>}
            {resultData.result === 1 && <div className="text-red-500 font-bold uppercase tracking-widest mt-2">Critical Failure!</div>}
          </div>
        )}

      </div>
      
      {/* 3D Dice canvas goes here */}
      <div id="dice-box" className="absolute inset-0 pointer-events-none"></div>
    </div>
  );
}
