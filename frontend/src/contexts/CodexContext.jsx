import React, { createContext, useContext, useState, useCallback } from 'react';

const CodexContext = createContext();

export function useCodex() {
  return useContext(CodexContext);
}

export function CodexProvider({ children }) {
  const [history, setHistory] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: window.innerWidth - 450, y: 50 });

  const inspectEntity = useCallback((name) => {
    setHistory((prev) => {
      const newHistory = prev.slice(0, currentIndex + 1);
      newHistory.push(name);
      return newHistory;
    });
    setCurrentIndex((prev) => prev + 1);
    setIsOpen(true);
  }, [currentIndex]);

  const goBack = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);
  
  const closeCodex = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <CodexContext.Provider value={{ 
      history, 
      currentIndex, 
      isOpen, 
      position, 
      setPosition, 
      inspectEntity, 
      goBack, 
      closeCodex 
    }}>
      {children}
    </CodexContext.Provider>
  );
}
