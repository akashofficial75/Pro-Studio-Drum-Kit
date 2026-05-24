import React from 'react';
import { INITIAL_VOLUMES, Category } from '../types';
import { audio } from '../lib/audio';

interface MixerProps {
  volumes: Record<Category, number>;
  onVolumeChange: (category: Category, level: number) => void;
  theme: 'dark' | 'light';
}

export function Mixer({ volumes, onVolumeChange, theme }: MixerProps) {
  
  const handleSliderChange = (cat: Category, e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    onVolumeChange(cat, val);
    audio.setVolume(cat, val);
  };

  const categories = Object.keys(INITIAL_VOLUMES) as Category[];

  return (
    <div className={`backdrop-blur-xl border rounded-2xl p-6 h-full flex flex-col relative overflow-hidden transition-colors duration-300 ${
      theme === 'dark' ? 'bg-white/5 border-white/10 shadow-2xl' : 'bg-white/80 border-slate-200 shadow-xl'
    }`}>
      {/* Glossy top edge */}
      <div className={`absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent to-transparent ${
        theme === 'dark' ? 'via-white/20' : 'via-black/5'
      }`} />
      
      <h3 className={`text-xs font-mono font-bold tracking-widest mb-6 uppercase flex items-center gap-2 ${
        theme === 'dark' ? 'text-slate-400' : 'text-slate-500'
      }`}>
        <div className={`w-2 h-2 rounded-full animate-pulse ${
          theme === 'dark' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'
        }`}></div>
        Mix Console
      </h3>
      
      <div className="flex-1 flex justify-between gap-2 overflow-x-auto pb-4 custom-scrollbar">
        {categories.map((cat) => (
          <div key={cat} className="flex flex-col items-center group min-w-[36px]">
            {/* Level Indicator (Fake visual representation of level setting) */}
            <div className={`h-24 w-1 rounded-full mb-3 flex items-end overflow-hidden border transition-colors ${
              theme === 'dark' ? 'bg-slate-800 border-slate-700/50' : 'bg-slate-200 border-slate-300'
            }`}>
              <div 
                className="w-full bg-gradient-to-t from-emerald-500 via-amber-400 to-rose-500 transition-all duration-300"
                style={{ height: `${volumes[cat]}%` }}
              />
            </div>
            
            {/* Fader Track & Knob Container */}
            <div className={`relative h-40 flex items-center justify-center w-full rounded-lg transition-colors ${
              theme === 'dark' ? 'group-hover:bg-white/[0.02]' : 'group-hover:bg-black/[0.03]'
            }`}>
              <div className={`absolute w-1 h-36 rounded-full inset-y-auto shadow-inner border transition-colors ${
                theme === 'dark' ? 'bg-slate-900 border-black/50' : 'bg-slate-300 border-slate-400/50'
              }`} />
              <input
                type="range"
                min="0"
                max="100"
                value={volumes[cat]}
                onChange={(e) => handleSliderChange(cat, e)}
                className="fader-input"
                orient="vertical"
              />
            </div>
            
            <div className={`mt-4 text-[10px] font-mono font-medium transition-colors ${
              theme === 'dark' ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-500 group-hover:text-slate-700'
            }`}>
              {cat.substring(0, 3)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
