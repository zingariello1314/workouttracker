import React, { useEffect, useRef } from 'react';

/**
 * Pluie numérique TRINITY — fidèle à Error-BvR0zGtW.js (pilule bleue).
 * Caractères `TRINITYtrinity`, police 10px arial, intervalle 35 ms,
 * fond noir translucide rgba(0,0,0,0.04).
 */
export default function MatrixRain({
  active = true,
  opacity = 1,
  reducedMotion = false,
  className = '',
}) {
  const canvasRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!active || reducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const chars = 'TRINITYtrinity'.split('');
    let drops = [];

    const resize = () => {
      canvas.height = window.innerHeight;
      canvas.width = window.innerWidth;
      const cols = Math.floor(canvas.width / 10);
      drops = Array.from({ length: cols }, () => 1);
    };

    resize();
    window.addEventListener('resize', resize);

    timerRef.current = window.setInterval(() => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.04)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'lime';
      ctx.font = '10px arial';
      for (let i = 0; i < drops.length; i += 1) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 10, drops[i] * 10);
        if (drops[i] * 10 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 1;
      }
    }, 35);

    return () => {
      window.removeEventListener('resize', resize);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, reducedMotion]);

  if (reducedMotion) {
    return (
      <div
        className={`trinity-matrix-fallback ${className}`}
        style={{ opacity }}
        aria-hidden
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={`trinity-matrix-canvas ${className}`}
      style={{ opacity }}
      aria-hidden
    />
  );
}
