"use client";

import { useState, useEffect } from 'react';

export default function MouseTrackingBackground() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const isInteractive = 
        target.tagName === 'INPUT' || 
        target.tagName === 'TEXTAREA' || 
        target.tagName === 'BUTTON' ||
        target.closest('button') ||
        target.closest('input') ||
        target.closest('a');
      
      if (!isInteractive) {
        setMousePosition({ x: e.clientX, y: e.clientY });
        if (!isVisible) setIsVisible(true);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isVisible]);

  return (
    <div
      className="absolute w-96 h-96 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-full blur-3xl transition-all duration-1000 ease-out"
      style={{
        left: isVisible ? `${(mousePosition.x / window.innerWidth) * 100}%` : '50%',
        top: isVisible ? `${(mousePosition.y / window.innerHeight) * 100}%` : '50%',
        transform: 'translate(-50%, -50%)',
        opacity: isVisible ? 1 : 0,
      }}
      aria-hidden="true"
    />
  );
}
