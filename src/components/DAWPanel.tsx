import React, { useState, useEffect } from 'react';
import { Settings2, Sliders, Activity, Clock, ListMusic, Keyboard, HardDrive, Download, Play, Square, Mic, MicOff, Repeat, Waves, Infinity } from 'lucide-react';
import { Mixer } from './Mixer';
import { DRUM_PADS, Category } from '../types';
import { audio } from '../lib/audio';

interface DAWPanelProps {
  theme: 'dark' | 'light';
  volumes: Record<Category, number>;
  onVolumeChange: (category: Category, level: number) => void;
  // Metronome
  metronomeBpm: number;
  isMetronomePlaying: boolean;
  onBpmChange: (bpm: number) => void;
  onMetronomeToggle: () => void;
  // Presets
  presetsList: string[];
  currentPreset: string;
  onPresetChange: (presetName: string) => void;
  // Recording
  isRecording: boolean;
  recordingUrl: string | null;
  onRecordToggle: () => void;
  onDownloadRecording: () => void;
  // Sequencer / Replay
  hasSequence: boolean;
  isReplaying: boolean;
  onReplayToggle: () => void;
  isLooping: boolean;
  onLoopToggle: () => void;
  playbackSpeed: number;
  onPlaybackSpeedChange: (speed: number) => void;
  // Global FX
  globalFx: { delay: number; reverb: number };
  onGlobalFxChange: (updates: Partial<{ delay: number; reverb: number }>) => void;
}

export const DAWPanel = React.memo(({
  theme,
  volumes, onVolumeChange,
  metronomeBpm, isMetronomePlaying, onBpmChange, onMetronomeToggle,
  presetsList, currentPreset, onPresetChange,
  isRecording, recordingUrl, onRecordToggle, onDownloadRecording,
  hasSequence, isReplaying, onReplayToggle, isLooping, onLoopToggle,
  playbackSpeed, onPlaybackSpeedChange,
  globalFx, onGlobalFxChange
}: DAWPanelProps) => {
  
  const [activeTab, setActiveTab] = useState<'mixer' | 'sequencer' | 'recording' | 'mapping'>('mixer');
  
  const [fps, setFps] = useState(0);

  // Simple FPS Monitor
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let req: number;

    const loop = () => {
      const now = performance.now();
      frameCount++;
      if (now - lastTime >= 1000) {
        setFps(frameCount);
        frameCount = 0;
        lastTime = now;
      }
      req = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(req);
  }, []);

  const TabButton = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all flex-1 justify-center whitespace-nowrap min-w-0 ${
        activeTab === id 
          ? theme === 'dark' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-500/10 text-cyan-600'
          : theme === 'dark' ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="hidden sm:inline truncate">{label}</span>
      <span className="inline sm:hidden truncate">{label.substring(0,3)}</span>
    </button>
  );

  return (
    <div className={`h-full flex flex-col w-full xl:w-[420px] shrink-0 border-l transition-colors ${
      theme === 'dark' ? 'bg-[#0a0a0c]/80 border-slate-800/50' : 'bg-white/80 border-slate-200'
    }`}>
      {/* Header Tabs */}
      <div className={`flex items-center gap-1 p-2 border-b ${theme === 'dark' ? 'border-slate-800/50' : 'border-slate-200'}`}>
        <TabButton id="mixer" icon={Sliders} label="MixConsole" />
        <TabButton id="sequencer" icon={ListMusic} label="Sequencer" />
        <TabButton id="recording" icon={HardDrive} label="Session" />
        <TabButton id="mapping" icon={Keyboard} label="Config" />
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex flex-col gap-6">
        
        {/* MIXER TAB */}
        {activeTab === 'mixer' && (
          <div className="flex-1 flex flex-col gap-4 min-h-[300px]">
             <Mixer volumes={volumes} onVolumeChange={onVolumeChange} theme={theme} />
             
             {/* Master FX Section */}
             <div className={`p-4 flex flex-col gap-4 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <Waves className="w-3.5 h-3.5" /> Core FX Engine
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  {/* Delay */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                      <span className={theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}>Echo / Delay</span>
                      <span className={theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}>{globalFx.delay}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={globalFx.delay}
                      onChange={(e) => onGlobalFxChange({ delay: parseInt(e.target.value, 10) })}
                      className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-indigo-500 outline-none ${
                        theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                    />
                  </div>

                  {/* Reverb */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                      <span className={theme === 'dark' ? 'text-teal-400' : 'text-teal-600'}>Studio Reverb</span>
                      <span className={theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}>{globalFx.reverb}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={globalFx.reverb}
                      onChange={(e) => onGlobalFxChange({ reverb: parseInt(e.target.value, 10) })}
                      className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-teal-500 outline-none ${
                        theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                    />
                  </div>
                </div>
             </div>
          </div>
        )}

        {/* SEQUENCER TAB */}
        {activeTab === 'sequencer' && (
          <div className="flex flex-col gap-6">
             {/* Metronome */}
             <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest mb-4 flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <Clock className="w-3.5 h-3.5" /> Metronome
                </h3>
                
                <div className="flex items-center gap-4">
                  <button
                    onClick={onMetronomeToggle}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                      isMetronomePlaying
                        ? 'bg-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                        : theme === 'dark' ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-white text-slate-500 hover:text-slate-900 border shadow-sm'
                    }`}
                  >
                    {isMetronomePlaying ? <Square className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5" fill="currentColor" />}
                  </button>
                  
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="flex justify-between items-end">
                       <span className={`text-2xl font-bold font-mono tracking-tighter ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{metronomeBpm}</span>
                       <span className={`text-[10px] font-bold tracking-widest uppercase mb-1 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>BPM</span>
                    </div>
                    <input
                      type="range"
                      min="40"
                      max="240"
                      value={metronomeBpm}
                      onChange={(e) => onBpmChange(parseInt(e.target.value, 10))}
                      className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-amber-500 outline-none ${
                        theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'
                      }`}
                    />
                  </div>
                </div>
             </div>

             {/* Sequences */}
             <div className={`p-4 rounded-xl border flex flex-col gap-4 ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <ListMusic className="w-3.5 h-3.5" /> Sequencer Playback
                </h3>

                <div className="flex gap-2">
                  <button
                    onClick={onReplayToggle}
                    disabled={!hasSequence && !currentPreset}
                    className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold tracking-widest uppercase transition-all ${
                      (hasSequence || currentPreset)
                        ? isReplaying
                           ? 'bg-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                           : theme === 'dark' ? 'bg-slate-800 text-cyan-400 hover:bg-slate-700' : 'bg-white text-cyan-600 hover:bg-slate-100 border'
                        : theme === 'dark' ? 'bg-slate-800/50 text-slate-600 cursor-not-allowed' : 'bg-slate-100 text-slate-400 cursor-not-allowed border'
                    }`}
                  >
                    {isReplaying ? <Square className="w-4 h-4" fill="currentColor" /> : <Play className="w-4 h-4" fill="currentColor" />}
                    {isReplaying ? 'Stop' : 'Play Sequence'}
                  </button>

                  <button
                    onClick={onLoopToggle}
                    className={`w-12 rounded-lg flex items-center justify-center transition-all ${
                      isLooping
                        ? 'bg-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                        : theme === 'dark' ? 'bg-slate-800 text-slate-500 hover:text-white' : 'bg-white text-slate-500 border hover:bg-slate-100'
                    }`}
                    title="Toggle Loop"
                  >
                    <Repeat className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col gap-2 mt-2">
                   <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                     <span className={theme === 'dark' ? 'text-amber-400' : 'text-amber-600'}>Playback Speed</span>
                     <span className={theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}>{playbackSpeed.toFixed(2)}x</span>
                   </div>
                   <input
                     type="range"
                     min="0.25"
                     max="2.0"
                     step="0.05"
                     value={playbackSpeed}
                     onChange={(e) => onPlaybackSpeedChange(parseFloat(e.target.value))}
                     className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-amber-500 outline-none ${
                       theme === 'dark' ? 'bg-slate-800' : 'bg-slate-200'
                     }`}
                   />
                </div>
             </div>

             {/* Presets */}
             <div className={`p-4 rounded-xl border flex flex-col gap-4 ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <ListMusic className="w-3.5 h-3.5" /> Rhythm Presets
                </h3>
                
                <div className="grid grid-cols-2 gap-2">
                   <button 
                     onClick={() => onPresetChange('')}
                     className={`p-3 rounded-lg text-xs font-bold tracking-wide uppercase transition-all ${
                       currentPreset === ''
                         ? theme === 'dark' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50' : 'bg-cyan-50 text-cyan-600 border border-cyan-200'
                         : theme === 'dark' ? 'bg-slate-800 text-slate-400 border border-transparent hover:bg-slate-700' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'
                     }`}
                   >
                     Live Mode
                   </button>
                   {presetsList.map(preset => (
                     <button
                       key={preset}
                       onClick={() => onPresetChange(preset)}
                       className={`p-3 rounded-lg text-xs font-bold tracking-wide uppercase transition-all ${
                         currentPreset === preset
                           ? theme === 'dark' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50' : 'bg-cyan-50 text-cyan-600 border border-cyan-200'
                           : theme === 'dark' ? 'bg-slate-800 text-slate-400 border border-transparent hover:bg-slate-700' : 'bg-white text-slate-500 border border-slate-200 hover:bg-slate-100'
                       }`}
                     >
                       {preset}
                     </button>
                   ))}
                </div>
             </div>
          </div>
        )}

        {/* RECORDING TAB */}
        {activeTab === 'recording' && (
          <div className="flex flex-col gap-6">
             <div className={`p-6 rounded-xl border flex flex-col items-center gap-6 ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <button
                  onClick={onRecordToggle}
                  className={`w-20 h-20 rounded-full flex flex-col items-center justify-center gap-1 transition-all ${
                    isRecording 
                      ? 'bg-rose-500 text-white shadow-[0_0_30px_rgba(244,63,94,0.6)] animate-pulse' 
                      : theme === 'dark' ? 'bg-slate-800 border border-slate-700 text-slate-400 hover:text-rose-400' : 'bg-white border text-slate-500 hover:text-rose-500 shadow-sm hover:shadow-md'
                  }`}
                >
                  {isRecording ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
                </button>
                <div className="text-center">
                   <h4 className={`text-sm font-bold uppercase tracking-widest ${isRecording ? 'text-rose-500' : theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                     {isRecording ? 'Recording Live...' : 'Master Record'}
                   </h4>
                   <p className={`text-[10px] uppercase tracking-wider mt-1 ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                     Capture your live performance to audio
                   </p>
                </div>
                
                {recordingUrl && !isRecording && (
                   <button
                     onClick={onDownloadRecording}
                     className="w-full py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                   >
                     <Download className="w-4 h-4" /> Export Mixdown
                   </button>
                )}
             </div>
          </div>
        )}

        {/* MAPPING TAB */}
        {activeTab === 'mapping' && (
          <div className="flex flex-col gap-6">
             <div className={`p-4 rounded-xl border ${theme === 'dark' ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <h3 className={`text-[10px] font-bold uppercase tracking-widest mb-4 flex items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  <Keyboard className="w-3.5 h-3.5" /> Live Key Layout
                </h3>
                <div className="grid grid-cols-2 gap-2">
                   {DRUM_PADS.map(pad => (
                     <div key={pad.id} className={`flex items-center justify-between p-2 rounded border ${theme === 'dark' ? 'bg-slate-800/50 border-slate-700/50' : 'bg-white border-slate-100'}`}>
                        <span className={`text-xs font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{pad.label}</span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-1 rounded bg-gradient-to-br ${pad.color} text-white shadow-sm`}>{pad.key}</span>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}
        
      </div>

      {/* Persistent Footer Stats */}
      <div className={`p-3 flex items-center justify-between border-t text-[10px] font-mono tracking-widest uppercase ${
        theme === 'dark' ? 'border-slate-800/50 text-slate-500 bg-slate-900/30' : 'border-slate-200 text-slate-400 bg-slate-50'
      }`}>
        <div className="flex items-center gap-2">
           <Activity className={`w-3.5 h-3.5 ${audio.initialized ? 'text-emerald-500' : 'text-amber-500'}`} />
           <span>Engine {audio.initialized ? 'Online' : 'Stdb'}</span>
        </div>
        <div className="flex items-center gap-4">
           <span>Lat: &lt;5ms</span>
           <span><span className={fps > 45 ? 'text-emerald-500' : 'text-amber-500'}>{fps}</span> FPS</span>
        </div>
      </div>
    </div>
  );
});
