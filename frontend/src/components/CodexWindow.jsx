import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useCodex } from '../contexts/CodexContext';
import { entityDB } from '../data/entityDB';
import FeatureTooltip, { parseJargon } from './FeatureTooltip';

const CATEGORY_COLORS = {
  "Class Feature": "text-amber-500 border-amber-500/30",
  "Subclass Feature": "text-orange-400 border-orange-400/30",
  "Racial Trait": "text-emerald-400 border-emerald-400/30",
  "Spell (Cantrip)": "text-blue-400 border-blue-400/30",
  "Spell (Leveled)": "text-purple-400 border-purple-400/30",
  "Race": "text-teal-400 border-teal-400/30",
};

export default function CodexWindow() {
  const { history, currentIndex, isOpen, position, setPosition, goBack, closeCodex, inspectEntity } = useCodex();
  const [isDragging, setIsDragging] = useState(false);
  
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (isDragging) {
        setPosition(prev => ({
          x: prev.x + e.movementX,
          y: prev.y + e.movementY
        }));
      }
    };
    
    const handleMouseUp = () => {
      setIsDragging(false);
    };
    
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, setPosition]);

  if (!isOpen || currentIndex < 0) return null;
  
  const currentEntityName = history[currentIndex];
  const entity = entityDB[currentEntityName];
  
  if (!entity) return null;
  
  const colorClass = CATEGORY_COLORS[entity.category] || "text-gray-300 border-gray-300/30";
  const textColorClass = colorClass.split(' ')[0];

  const content = (
    <div 
      className="fixed z-[100] flex flex-col rounded-xl border border-white/20 bg-black/80 backdrop-blur-md shadow-2xl overflow-hidden"
      style={{ left: position.x, top: position.y, width: '25vw', minWidth: '300px', maxHeight: '60vh' }}
    >
      <div 
        className="flex items-center justify-between p-3 bg-white/5 border-b border-white/10 cursor-move"
        onMouseDown={() => setIsDragging(true)}
      >
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => { e.stopPropagation(); goBack(); }}
            disabled={currentIndex <= 0}
            className={`px-2 py-1 text-xs rounded transition-colors ${currentIndex > 0 ? 'bg-white/10 hover:bg-white/20 text-white cursor-pointer' : 'bg-transparent text-gray-600 cursor-not-allowed'}`}
          >
            &larr; Back
          </button>
          <span className="text-sm font-bold text-gray-200 tracking-wider uppercase">Codex Companion</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); inspectEntity("Codex Guide"); }}
            className="text-indigo-300 hover:text-indigo-200 text-xs font-bold border border-indigo-500/30 bg-indigo-900/30 px-2 py-1 rounded transition-colors cursor-pointer"
          >
            [?] Codex Guide
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); closeCodex(); }}
            className="text-gray-400 hover:text-white px-2 cursor-pointer"
          >
            &#10005;
          </button>
        </div>
      </div>
      
      <div className="p-5 overflow-y-auto pointer-events-auto">
        <div className={`text-xs uppercase tracking-wider mb-1 opacity-80 ${textColorClass}`}>
          {entity.category}
        </div>
        <h4 className={`text-2xl font-bold mb-3 ${textColorClass}`}>
          {currentEntityName}
        </h4>
        {entity.activation && (
          <div className="text-sm font-mono text-gray-400 mb-3">
            Activation: <span className="text-gray-200">{entity.activation}</span>
          </div>
        )}
        <div className="space-y-4">
          {entity.flavor && (
            <div className="text-sm text-gray-300 italic leading-relaxed whitespace-pre-wrap">
              {parseJargon(entity.flavor)}
            </div>
          )}
          {entity.mechanics && (
            <div className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
              {parseJargon(entity.mechanics)}
            </div>
          )}
          {entity.tactics && (
            <div className="text-sm text-indigo-300 bg-indigo-900/30 p-3 rounded border border-indigo-500/30 leading-relaxed whitespace-pre-wrap mt-2">
              <span className="font-bold block mb-1">Tactics:</span>
              {parseJargon(entity.tactics)}
            </div>
          )}
        </div>
        
        {entity.category === "Race" && (
          <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
            {entity.stats && (
              <div className="text-sm">
                <span className="text-gray-400">Stats:</span>{" "}
                {Object.entries(entity.stats).map(([k, v]) => `${k} ${v}`).join(", ")}
              </div>
            )}
            {(entity.size || entity.speed) && (
              <div className="text-sm text-gray-300">
                <span className="text-gray-400">Size:</span> {entity.size} | <span className="text-gray-400">Speed:</span> {entity.speed}
              </div>
            )}
            {entity.features && entity.features.length > 0 && (
              <div className="text-sm">
                <span className="text-gray-400 block mb-1">Traits:</span>{" "}
                <div className="flex flex-wrap gap-x-2 gap-y-1">
                  {entity.features.map((featureName, idx) => (
                    <span key={idx}>
                      <FeatureTooltip name={featureName} />
                      {idx < entity.features.length - 1 && ","}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
