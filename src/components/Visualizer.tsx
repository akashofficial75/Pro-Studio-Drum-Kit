import React, { useEffect, useRef } from 'react';
import { audio } from '../lib/audio';

export function Visualizer({ theme }: { theme: 'light' | 'dark' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      // Setup canvas dimensions to match display size exactly
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== rect.width || canvas.height !== rect.height) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (audio.analyser) {
        const bufferLength = audio.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        // We can draw time domain or frequency. Frequency looks more like an EQ analyzer.
        audio.analyser.getByteFrequencyData(dataArray);

        const barWidth = (canvas.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = dataArray[i] / 2; // scale

          // Neon aesthetic styling
          const r = barHeight + (25 * (i/bufferLength));
          const g = 100 * (i/bufferLength);
          const b = 250 - barHeight;

          ctx.fillStyle = `rgb(${Math.min(r, 255)},${g},${b})`;
          
          // Draw with soft glow
          ctx.shadowBlur = theme === 'dark' ? 10 : 5;
          ctx.shadowColor = `rgb(${r},${g},${b})`;
          
          // Draw from middle out (oscilloscope style) or bottom up
          // Let's do standard bottom up EQ style
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

          x += barWidth + 2;
        }
        
        // Reset shadow for next frame clearance
        ctx.shadowBlur = 0;
      }

      requestRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [theme]);

  return (
    <div className={`w-full rounded-xl overflow-hidden border shadow-inner h-24 sm:h-32 relative transition-colors duration-300 ${
      theme === 'dark' ? 'bg-slate-900 border-slate-700/50' : 'bg-slate-100 border-slate-300'
    }`}>
      <div className={`absolute inset-x-0 top-2 px-3 text-[10px] font-mono uppercase tracking-widest pointer-events-none flex justify-between z-10 w-full ${
        theme === 'dark' ? 'text-slate-500' : 'text-slate-500'
      }`}>
        <span>Spectrum Analyzer</span>
        <span className="animate-pulse text-emerald-500">Live</span>
      </div>
      <canvas 
        ref={canvasRef} 
        className={`w-full h-full block ${theme === 'dark' ? 'mix-blend-screen' : ''}`}
      />
      {/* Grid overlay for standard studio look */}
      <div className={`absolute inset-0 pointer-events-none bg-[size:20px_20px] ${
        theme === 'dark' 
          ? 'bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)]'
          : 'bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)]'
      }`} />
    </div>
  );
}
