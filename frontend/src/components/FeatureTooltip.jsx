import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { entityDB } from '../data/entityDB';
import { useCodex } from '../contexts/CodexContext';

const CATEGORY_COLORS = {
  "Class Feature": "text-amber-500 border-amber-500/30",
  "Subclass Feature": "text-orange-400 border-orange-400/30",
  "Racial Trait": "text-emerald-400 border-emerald-400/30",
  "Spell (Cantrip)": "text-blue-400 border-blue-400/30",
  "Spell (Leveled)": "text-purple-400 border-purple-400/30",
  "Race": "text-teal-400 border-teal-400/30",
  "Jargon": "text-yellow-300 border-yellow-300/30",
};

const JARGON_TERMS = [
  "Action Point", "AP", "Movement", "Line of Sight", "LOS", 
  "Cover", "Flanking", "Overwatch", "Suppression", "Advantage", 
  "Disadvantage", "Resistance", "Vulnerability", "Critical Hit", 
  "Opportunity Attack", "Difficult Terrain"
];
const sortedJargon = [...JARGON_TERMS].sort((a, b) => b.length - a.length);
const jargonRegex = new RegExp(`\\b(${sortedJargon.map(t => t.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')).join('|')})\\b`, 'g');

export function parseJargon(text) {
  if (!text) return null;
  const parts = text.split(jargonRegex);
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return <FeatureTooltip key={i} name={part} />;
    }
    return part;
  });
}

export default function FeatureTooltip({ name }) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const spanRef = useRef(null);
  
  // Try to use Codex context (might be null if used outside provider)
  let codex;
  try {
    codex = useCodex();
  } catch (e) {
    codex = null;
  }

  const entity = entityDB[name];

  const handleMouseEnter = (e) => {
    if (!entity) return;
    const rect = spanRef.current.getBoundingClientRect();
    setPos({ x: rect.left + window.scrollX, y: rect.bottom + window.scrollY + 8 });
    setShow(true);
  };

  const handleMouseLeave = () => {
    setShow(false);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (codex && entity) {
      codex.inspectEntity(name);
    }
  };

  if (!entity) {
    return <span>{name}</span>;
  }

  const colorClass = CATEGORY_COLORS[entity.category] || "text-gray-300 border-gray-300/30";
  const textColorClass = colorClass.split(' ')[0];

  const tooltipContent = (
    <div 
      className="fixed z-[200] p-4 rounded-xl border bg-black/80 backdrop-blur-md shadow-2xl pointer-events-none max-w-sm"
      style={{ left: Math.min(pos.x, window.innerWidth - 384), top: pos.y, borderImage: 'none' }}
    >
      <div className={`text-xs uppercase tracking-wider mb-1 opacity-80 ${textColorClass}`}>
        {entity.category}
      </div>
      <h4 className={`text-lg font-bold mb-2 ${textColorClass}`}>
        {name}
      </h4>
      {entity.activation && (
        <div className="text-xs font-mono text-gray-400 mb-2">
          Activation: <span className="text-gray-200">{entity.activation}</span>
        </div>
      )}
      <div className="space-y-3 mt-2">
        {entity.flavor && (
          <p className="text-sm text-gray-300 italic leading-relaxed whitespace-pre-wrap">
            {parseJargon(entity.flavor)}
          </p>
        )}
        {entity.mechanics && (
          <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
            {parseJargon(entity.mechanics)}
          </p>
        )}
        {entity.tactics && (
          <div className="text-xs text-indigo-300 bg-indigo-900/30 p-2 rounded border border-indigo-500/30 leading-relaxed whitespace-pre-wrap">
            <span className="font-bold block mb-1">Tactics:</span>
            {parseJargon(entity.tactics)}
          </div>
        )}
      </div>
      
      {entity.category === "Race" && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
          {entity.stats && (
            <div className="text-xs">
              <span className="text-gray-400">Stats:</span>{" "}
              {Object.entries(entity.stats).map(([k, v]) => `${k} ${v}`).join(", ")}
            </div>
          )}
          {(entity.size || entity.speed) && (
            <div className="text-xs text-gray-300">
              <span className="text-gray-400">Size:</span> {entity.size} | <span className="text-gray-400">Speed:</span> {entity.speed}
            </div>
          )}
          {entity.features && entity.features.length > 0 && (
            <div className="text-xs">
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
  );

  return (
    <>
      <span
        ref={spanRef}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onContextMenu={handleContextMenu}
        className={`cursor-help border-b border-dashed ${colorClass}`}
      >
        {name}
      </span>
      {show && createPortal(tooltipContent, document.body)}
    </>
  );
}
