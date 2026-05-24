import React, { useState } from 'react';
import { DrumPadConfig } from '../types';
import { audio } from '../lib/audio';
import { Settings, RotateCcw, Volume2 } from 'lucide-react';

interface DrumPadProps {
  pad: DrumPadConfig;
  showHints: boolean;
  isActive: boolean;
  settings: { volume: number, pitch: number, muted: boolean, solo: boolean };
  onSettingChange: (padId: string, updates: Partial<{ volume: number, pitch: number, muted: boolean, solo: boolean }>) => void;
  theme: 'dark' | 'light';
  onPlay?: (pad: DrumPadConfig, velocity: number, volume: number) => void;
}

export const DrumPad = React.memo(({ pad, showHints, isActive, settings, onSettingChange, theme, onPlay }: DrumPadProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const handlePointerDown = (e: React.PointerEvent) => {
    // Prevent sound trigger if interacting with controls
    if ((e.target as HTMLElement).closest('.pad-controls')) {
      return;
    }
    
    if (e.pointerType === 'mouse' && e.button !== 0) return; // Only left click
    
    // Advanced Velocity Sensitivity: Center is harder, edges are slightly softer
    let velocity = 0.9 + Math.random() * 0.1; 
    if (e.pointerType === 'mouse' || e.pointerType === 'touch') {
       const rect = e.currentTarget.getBoundingClientRect();
       const y = e.clientY - rect.top;
       const x = e.clientX - rect.left;
       
       // Calculate normalized distance from center (0 = center, 1 = edge)
       const normalizedY = Math.abs((y / rect.height) - 0.5) * 2;
       const normalizedX = Math.abs((x / rect.width) - 0.5) * 2;
       
       // Average distance from center of pad
       const distFromCenter = (normalizedY + normalizedX) / 2;
       
       // Velocity mapping: center = 1.0, edge = 0.6
       velocity = 1.0 - (distFromCenter * 0.4);
       velocity = Math.max(0.4, Math.min(1.0, velocity));
    }

    if (onPlay) {
      onPlay(pad, velocity, settings.volume);
    } else {
      audio.play(pad.id, velocity, settings.volume / 100, settings.pitch);
    }
  };

  return (
    <div 
      className={`
        relative select-none w-full aspect-square rounded-xl md:rounded-2xl
        flex flex-col items-center justify-center p-2 
        transition-all duration-200 touch-manipulation border overflow-hidden group
        ${isActive 
          ? theme === 'dark'
            ? `bg-slate-700 shadow-[0_0_24px_rgba(34,211,238,0.5),0_2px_0_rgb(15,23,42)] translate-y-1 scale-[0.97] border-cyan-400/80`
            : `bg-slate-100 shadow-[0_0_24px_rgba(34,211,238,0.4),0_2px_0_rgb(203,213,225)] translate-y-1 scale-[0.97] border-cyan-500/80`
          : theme === 'dark'
            ? `bg-slate-800 shadow-[0_0_8px_rgba(34,211,238,0.05),0_6px_0_rgb(15,23,42)] sm:shadow-[0_0_8px_rgba(34,211,238,0.05),0_8px_0_rgb(15,23,42)] border-cyan-500/20 hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(34,211,238,0.25),0_10px_0_rgb(15,23,42)] hover:border-cyan-400/50`
            : `bg-white shadow-[0_0_8px_rgba(34,211,238,0.05),0_6px_0_rgb(203,213,225)] sm:shadow-[0_0_8px_rgba(34,211,238,0.05),0_8px_0_rgb(203,213,225)] border-slate-200 hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(34,211,238,0.2),0_10px_0_rgb(203,213,225)] hover:border-cyan-400/40`
        }
      `}
      onPointerDown={handlePointerDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setShowSettings(false); // Autohide on blur
      }}
    >
      {/* Glow Effect */}
      <div 
        className={`
          absolute inset-0 rounded-xl md:rounded-2xl transition-opacity duration-200 pointer-events-none
          bg-gradient-to-br ${pad.color} opacity-0
          ${isActive ? (theme === 'dark' ? 'opacity-30 blur-md' : 'opacity-20 blur-md') : ''}
          ${isHovered && !isActive ? (theme === 'dark' ? 'opacity-10' : 'opacity-[0.05]') : ''}
        `}
      />

      {/* Glass Inner */}
      <div className={`absolute inset-[2px] rounded-[10px] md:rounded-[14px] pointer-events-none bg-gradient-to-br ${
        theme === 'dark' ? 'from-white/5 to-transparent' : 'from-black-[0.02] to-transparent'
      }`} />

      {/* Mute/Solo Indicator */}
      {(settings.muted || settings.solo) && !showSettings && (
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 flex gap-1 z-20">
          {settings.solo && <div className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold bg-amber-500 text-white shadow-sm">S</div>}
          {settings.muted && <div className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold bg-rose-500 text-white shadow-sm">M</div>}
        </div>
      )}

      {/* Settings Button */}
      <button 
        className={`
          pad-controls absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-20 p-1.5 rounded-lg 
          transition-all
          ${theme === 'dark' ? 'text-slate-500 hover:text-cyan-400 hover:bg-slate-700/50' : 'text-slate-400 hover:text-cyan-500 hover:bg-slate-100'}
          ${showSettings ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-0 group-hover:opacity-100'}
        `}
        onPointerDown={(e) => {
          e.stopPropagation();
          setShowSettings(true);
        }}
        title="Pad Volume Control"
      >
        <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>

      {/* Settings Popover Panel */}
      <div 
        className={`
          pad-controls absolute inset-1 z-30 backdrop-blur-md rounded-xl border p-2 sm:p-3 
          flex flex-col gap-2 shadow-2xl transition-all duration-200
          ${theme === 'dark' ? 'bg-slate-900/95 border-slate-700/80' : 'bg-white/95 border-slate-200/80'}
          ${showSettings ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
        `}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center w-full px-1">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSettingChange(pad.id, { muted: !settings.muted });
              }}
              className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold uppercase transition-colors ${
                settings.muted ? 'bg-rose-500 text-white' : (theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-500')
              }`}
            >
              M
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSettingChange(pad.id, { solo: !settings.solo });
              }}
              className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold uppercase transition-colors ${
                settings.solo ? 'bg-amber-500 text-white' : (theme === 'dark' ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-500')
              }`}
            >
              S
            </button>
          </div>
          <button 
            className={`p-1 rounded transition-colors ${theme === 'dark' ? 'text-slate-500 hover:text-white' : 'text-slate-400 hover:text-slate-800'}`}
            onClick={(e) => {
              e.stopPropagation();
              onSettingChange(pad.id, { volume: 100, pitch: pad.pitch || 1.0, muted: false, solo: false });
            }}
            title="Reset to default"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
        
        <div className="flex flex-col gap-1 sm:gap-2 mt-1 px-1">
           <div className="flex items-center gap-2">
             <Volume2 className={`w-3 h-3 min-w-[12px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`} />
             <input
               type="range" min="0" max="100"
               value={settings.volume}
               onChange={(e) => onSettingChange(pad.id, { volume: parseInt(e.target.value, 10) })}
               className={`flex-1 h-1 rounded-lg appearance-none cursor-pointer accent-cyan-400 outline-none ${
                 theme === 'dark' ? 'bg-slate-700' : 'bg-slate-200'
               }`}
             />
           </div>
           <div className="flex items-center gap-2">
             <span className={`text-[9px] sm:text-[10px] font-bold min-w-[12px] ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>PT</span>
             <input
               type="range" min="0.5" max="2" step="0.05"
               value={settings.pitch}
               onChange={(e) => onSettingChange(pad.id, { pitch: parseFloat(e.target.value) })}
               className={`flex-1 h-1 rounded-lg appearance-none cursor-pointer accent-fuchsia-400 outline-none ${
                 theme === 'dark' ? 'bg-slate-700' : 'bg-slate-200'
               }`}
             />
           </div>
        </div>
        
      </div>

      {/* Label */}
      <span className={`
        text-[10px] sm:text-xs md:text-sm lg:text-base font-medium z-10 text-center tracking-tight sm:tracking-wide leading-tight px-1
        transition-colors duration-100
        ${isActive 
          ? theme === 'dark' ? 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'text-slate-900 drop-shadow-[0_0_8px_rgba(0,0,0,0.2)]' 
          : theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}
        ${showSettings ? 'opacity-0' : 'opacity-100'}
      `}>
        {pad.label}
      </span>

      {/* Key Hint */}
      {showHints && (
        <div className={`
          absolute top-2 left-2 z-10 font-mono text-[10px] sm:text-xs font-bold
          transition-colors duration-100
          ${isActive 
            ? `bg-clip-text text-transparent bg-gradient-to-r ${pad.color}` 
            : theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}
          ${showSettings ? 'opacity-0' : 'opacity-100'}
        `}>
          {pad.key}
        </div>
      )}
    </div>
  );
});
