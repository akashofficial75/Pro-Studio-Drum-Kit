import React from 'react';
import { Moon, Sun, Play, Square } from 'lucide-react';

interface ToolbarProps {
  showHints: boolean;
  onHintsToggle: () => void;
  theme: 'dark' | 'light';
  onThemeToggle: () => void;
  hasSequence: boolean;
  isReplaying: boolean;
  onReplayToggle: () => void;
}

export const Toolbar = React.memo(({
  showHints, onHintsToggle,
  theme, onThemeToggle,
  hasSequence, isReplaying, onReplayToggle
}: ToolbarProps) => {

  return (
    <div className={`backdrop-blur-xl border-b py-3 px-3 sm:px-6 sticky top-0 z-50 transition-colors duration-300 ${
      theme === 'dark' 
        ? 'bg-slate-950/80 border-white/5 shadow-[0_4px_30px_rgba(0,0,0,0.5)]' 
        : 'bg-white/90 border-slate-200 shadow-[0_4px_30px_rgba(0,0,0,0.05)]'
    }`}>
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4">
        
        {/* Logo/Brand */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5 text-white drop-shadow-md"
            >
              <path d="m2 2 8 8" />
              <path d="m22 2-8 8" />
              <ellipse cx="12" cy="9" rx="10" ry="5" />
              <path d="M2 9v6c0 2.76 4.48 5 10 5s10-2.24 10-5V9" />
            </svg>
          </div>
          <div>
            <h1 className={`font-bold uppercase tracking-widest text-xs drop-shadow-md leading-tight ${
              theme === 'dark' ? 'text-slate-100' : 'text-slate-800'
            }`}>PRO DRUM</h1>
            <h2 className="text-[9px] text-cyan-500 font-mono tracking-wide font-bold leading-tight">by AkashProg</h2>
          </div>
        </div>

        {/* View Toggles & Global Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Quick Replay Action */}
          <button
            onClick={onReplayToggle}
            className={`
              flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all min-w-max mr-0 sm:mr-2
              ${(hasSequence || isReplaying)
                ? isReplaying
                  ? 'bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.4)]'
                  : theme === 'dark' ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30' : 'bg-cyan-50 text-cyan-600 border border-cyan-200 hover:bg-cyan-100'
                : theme === 'dark' ? 'bg-slate-800/50 text-slate-600 cursor-not-allowed' : 'bg-slate-100 text-slate-400 cursor-not-allowed border'
              }
            `}
            title={hasSequence ? (isReplaying ? "Stop Replay" : "Replay Last Sequence") : "Play drums to create a sequence first"}
          >
            {isReplaying ? <Square className="w-3.5 h-3.5" fill="currentColor" /> : <Play className="w-3.5 h-3.5" fill="currentColor" />}
            {isReplaying ? 'Stop' : 'Replay'}
          </button>
          
          <button
            onClick={onHintsToggle}
            className={`
              px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors min-w-max
              ${theme === 'dark'
                ? (showHints ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5')
                : (showHints ? 'bg-black/10 text-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-black/5')
              }
            `}
          >
            Hints: {showHints ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={onThemeToggle}
            className={`p-1.5 rounded-lg transition-colors ${
              theme === 'dark' ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-500 hover:text-slate-900 hover:bg-black/5'
            }`}
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

      </div>
    </div>
  );
});
