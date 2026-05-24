import React, { useState, useEffect, useCallback, useRef } from 'react';
import { audio } from './lib/audio';
import { DRUM_PADS, INITIAL_VOLUMES, Category } from './types';
import { SEQUENCE_PRESETS, SequenceNote } from './lib/presets';
import { DrumPad } from './components/DrumPad';
import { Mixer } from './components/Mixer';
import { Visualizer } from './components/Visualizer';
import { Toolbar } from './components/Toolbar';
import { DAWPanel } from './components/DAWPanel';
import { Loader2 } from 'lucide-react';

export default function App() {
  const appContainerRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [activeKeys, setActiveKeys] = useState<Set<string>>(new Set());
  const [volumes, setVolumes] = useState(INITIAL_VOLUMES);
  
  const [padSettings, setPadSettings] = useState<Record<string, { volume: number; pitch: number; muted: boolean; solo: boolean }>>(() => {
    try {
      const stored = localStorage.getItem('prodrum_pad_settings_v1');
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    const defaults: Record<string, { volume: number; pitch: number; muted: boolean; solo: boolean }> = {};
    DRUM_PADS.forEach(p => defaults[p.id] = { volume: 100, pitch: p.pitch || 1.0, muted: false, solo: false });
    return defaults;
  });
  
  const padSettingsRef = useRef(padSettings);
  useEffect(() => {
    padSettingsRef.current = padSettings;
    localStorage.setItem('prodrum_pad_settings_v1', JSON.stringify(padSettings));
  }, [padSettings]);

  const [globalFx, setGlobalFx] = useState({ delay: 0, reverb: 0 });
  const globalFxRef = useRef(globalFx);
  useEffect(() => {
     globalFxRef.current = globalFx;
     audio.setDelayLevel(globalFx.delay);
     audio.setReverbLevel(globalFx.reverb);
  }, [globalFx]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  
  const [bpm, setBpm] = useState(120);
  const [isMetronomePlaying, setIsMetronomePlaying] = useState(false);
  
  const [hasSequence, setHasSequence] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true); // Pro Looper defaults to active
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [currentPreset, setCurrentPreset] = useState<string>('');
  
  const sequenceRef = useRef<SequenceNote[]>([]);
  const lastHitTimeRef = useRef<number>(0);
  const activeReplayTimeouts = useRef<number[]>([]);
  const isReplayModeRef = useRef(false);
  
  const presetsList = Object.keys(SEQUENCE_PRESETS);

  const [showHints, setShowHints] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Background Pulse Effect based on audio analyser (Pro Visuals)
  useEffect(() => {
    let req: number;
    const loop = () => {
      if (audio.analyser && appContainerRef.current) {
         const data = new Uint8Array(audio.analyser.frequencyBinCount);
         audio.analyser.getByteFrequencyData(data);
         // Grab bass bins for reactive background glow
         let bassSum = 0;
         for(let i=1; i<6; i++) bassSum += data[i]; 
         const glowIntensity = Math.min(1.0, (bassSum / 5) / 255);
         appContainerRef.current.style.setProperty('--bass-glow', glowIntensity.toFixed(3));
      }
      req = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(req);
  }, []);

  // Initialize Audio Engine on first interaction to respect autoplay policies
  const initAudio = async () => {
    if (!audio.initialized) {
      try {
        audio.onSamplesLoaded = () => setIsLoaded(true);
        audio.onRecordingComplete = (url) => setRecordingUrl(url);
        
        // Let's manually trigger loaded if they load super fast before callback binds
        await audio.init();
        if (audio.loadingProgress === 100) {
           setIsLoaded(true);
        }
      } catch (err) {
        console.error("Audio initialization failed:", err);
        setLoadError(true);
      }
    } else if (audio.loadingProgress === 100) {
      setIsLoaded(true); // Already initialized elsewhere
    }
  };

  // Keyboard Event Handlers
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.repeat) return; // Prevent continuous firing if key held down
    
    // Master Volume Shortcuts
    if (e.key === '-' || e.key === '_') {
      setVolumes(prev => {
        const newVol = Math.max(0, prev['MASTER'] - 5);
        audio.setVolume('MASTER', newVol);
        return { ...prev, MASTER: newVol };
      });
      return;
    }
    if (e.key === '=' || e.key === '+') {
      setVolumes(prev => {
        const newVol = Math.min(100, prev['MASTER'] + 5);
        audio.setVolume('MASTER', newVol);
        return { ...prev, MASTER: newVol };
      });
      return;
    }

    const key = e.key.toUpperCase();
    const pad = DRUM_PADS.find(p => p.key === key);
    
    if (pad) {
      const settings = padSettingsRef.current[pad.id] || { volume: 100, pitch: pad.pitch || 1.0, muted: false, solo: false };
      
      // Check Mute/Solo
      const anySolo = Object.values(padSettingsRef.current).some((s: any) => s.solo);
      if (settings.muted || (anySolo && !settings.solo)) {
          return; // Skip playback
      }

      const padVol = settings.volume / 100;
      const velocity = 0.9 + Math.random() * 0.1;
      
      // Live recording logic on keystroke
      const now = performance.now();
      if (currentPreset === '') {
         if (sequenceRef.current.length === 0 || now - lastHitTimeRef.current > 4000) {
             sequenceRef.current = []; 
         }
         sequenceRef.current.push({ padId: pad.id, velocity, volume: padVol, timestamp: now, timeOffset: 0 });
         lastHitTimeRef.current = now;
         setHasSequence(true);
      }

      // Ensure audio context is alive
      if (!audio.initialized) {
        initAudio().then(() => {
            audio.play(pad.id, velocity, padVol, settings.pitch); 
        });
      } else {
        audio.play(pad.id, velocity, padVol, settings.pitch); // Slight velocity variance
      }
      
      setActiveKeys(prev => {
        const newSet = new Set(prev);
        newSet.add(key);
        return newSet;
      });
    }
  }, []);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    const key = e.key.toUpperCase();
    setActiveKeys(prev => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // Handlers
  const handleVolumeChange = useCallback((category: Category, level: number) => {
    setVolumes(prev => ({ ...prev, [category]: level }));
    audio.setVolume(category, level);
  }, []);

  const handlePadSettingChange = useCallback((padId: string, updates: Partial<{ volume: number, pitch: number, muted: boolean, solo: boolean }>) => {
    setPadSettings(prev => ({ 
       ...prev, 
       [padId]: { ...prev[padId], ...updates } 
    }));
  }, []);

  const handlePadPlay = useCallback((pad: typeof DRUM_PADS[0], velocity: number, volume: number) => {
      const settings = padSettingsRef.current[pad.id] || { volume: 100, pitch: pad.pitch || 1.0, muted: false, solo: false };
      
      const anySolo = Object.values(padSettingsRef.current).some((s: any) => s.solo);
      if (settings.muted || (anySolo && !settings.solo)) {
         return;
      }
      
      // Live recording
      const now = performance.now();
      
      if (currentPreset === '') {
          // Free play recording mode
          if (sequenceRef.current.length === 0 || now - lastHitTimeRef.current > 4000) {
              sequenceRef.current = []; // Clear old sequence
          }
          sequenceRef.current.push({ padId: pad.id, velocity, volume: volume/100, timestamp: now, timeOffset: 0 });
          lastHitTimeRef.current = now;
          setHasSequence(true);
      } else if (isReplaying) {
          // Overdub mode over preset
      }

      audio.play(pad.id, velocity, volume/100, settings.pitch);
  }, [currentPreset, isReplaying]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      audio.stopRecording();
      setIsRecording(false);
    } else {
      audio.startRecording();
      setIsRecording(true);
      setRecordingUrl(null);
    }
  }, [isRecording]);

  const handleDownload = useCallback(() => {
    if (recordingUrl) {
      const a = document.createElement('a');
      a.href = recordingUrl;
      a.download = `ProDrum_Session_${new Date().getTime()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }, [recordingUrl]);

  const toggleMetronome = useCallback(() => {
    if (isMetronomePlaying) {
      audio.stopMetronome();
      setIsMetronomePlaying(false);
    } else {
      audio.startMetronome(bpm);
      setIsMetronomePlaying(true);
    }
  }, [isMetronomePlaying, bpm]);

  const handleBpmChange = useCallback((newBpm: number) => {
    setBpm(newBpm);
    audio.setMetronomeBpm(newBpm);
  }, []);

  const handlePresetChange = useCallback((presetName: string) => {
    setCurrentPreset(presetName);
    
    // Stop current playback
    activeReplayTimeouts.current.forEach(id => clearTimeout(id));
    activeReplayTimeouts.current = [];
    setIsReplaying(false);
    isReplayModeRef.current = false;
    setActiveKeys(new Set());
    
    if (presetName && SEQUENCE_PRESETS[presetName]) {
       // Deep copy preset
       sequenceRef.current = SEQUENCE_PRESETS[presetName].map(p => ({...p}));
       setHasSequence(true);
    } else {
       sequenceRef.current = [];
       setHasSequence(false);
    }
  }, []);

  const toggleReplay = useCallback(() => {
    if (isReplaying) {
      activeReplayTimeouts.current.forEach(id => clearTimeout(id));
      activeReplayTimeouts.current = [];
      setIsReplaying(false);
      isReplayModeRef.current = false;
      setActiveKeys(new Set());
    } else {
      if (sequenceRef.current.length === 0) return;
      playSequenceImpl();
    }
  }, [isReplaying]);

  const isLoopingRef = useRef(isLooping);
  useEffect(() => { isLoopingRef.current = isLooping; }, [isLooping]);

  const playbackSpeedRef = useRef(playbackSpeed);
  useEffect(() => { playbackSpeedRef.current = playbackSpeed; }, [playbackSpeed]);

  const playSequenceImpl = () => {
    setIsReplaying(true);
    isReplayModeRef.current = true;
    
    const isPreset = currentPreset !== '';
    let startTimestamp = 0;
    if (!isPreset && sequenceRef.current[0] && sequenceRef.current[0].timestamp) {
       startTimestamp = sequenceRef.current[0].timestamp;
    }
    
    let maxDelay = 0;
    const speed = playbackSpeedRef.current;
    
    sequenceRef.current.forEach(note => {
      let delay = 0;
      if (isPreset || note.timeOffset !== undefined) {
         delay = note.timeOffset;
      } else if (note.timestamp !== undefined) {
         delay = note.timestamp - startTimestamp;
      }
      
      delay = delay / speed;
      
      if (delay > maxDelay) maxDelay = delay;
      
      const timeoutId = window.setTimeout(() => {
        // Guard if stopped
        if (!isReplayModeRef.current) return;
        
        const pad = DRUM_PADS.find(p => p.id === note.padId);
        if (pad) {
          const settings = padSettingsRef.current[pad.id] || { volume: 100, pitch: pad.pitch || 1.0, muted: false, solo: false };
          const anySolo = Object.values(padSettingsRef.current).some((s: any) => s.solo);
          
          if (!settings.muted && !(anySolo && !settings.solo)) {
             // For replay, combine sequence note volume with live mixer setting
             audio.play(note.padId, note.velocity, note.volume * (settings.volume / 100), settings.pitch);
          }
          
          const key = pad.key;
          setActiveKeys(prev => { const n = new Set(prev); n.add(key); return n; });
          setTimeout(() => {
             setActiveKeys(prev => { const n = new Set(prev); n.delete(key); return n; });
          }, 100 / Math.max(speed, 1));
        }
      }, delay);
      
      activeReplayTimeouts.current.push(timeoutId);
    });
    
    // Schedule end or loop
    // Add 500ms padding for loop end if standard, unless it's a tight loop. 
    // Usually beats loop precisely, we'll try maxDelay + padding.
    const loopPadding = (isPreset ? 400 : 800) / speed; // Presets are tighter usually
    
    const endTimeoutId = window.setTimeout(() => {
        if (!isReplayModeRef.current) return;
        
        activeReplayTimeouts.current = [];
        if (isLoopingRef.current) {
            playSequenceImpl(); // Loop
        } else {
            setIsReplaying(false);
            isReplayModeRef.current = false;
        }
    }, maxDelay + loopPadding);
    activeReplayTimeouts.current.push(endTimeoutId);
  };

  // If not loaded, show standard overlay
  if (!isLoaded && !loadError) {
    return (
      <div 
        className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center cursor-pointer group"
        onClick={initAudio}
      >
        <div className="text-center p-8 rounded-3xl backdrop-blur-md bg-white/5 border border-white/10 max-w-sm w-full mx-4 shadow-2xl transition-transform group-hover:scale-105">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(6,182,212,0.4)]">
            {audio.initialized ? (
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-8 h-8 text-white drop-shadow-md"
              >
                <path d="m2 2 8 8" />
                <path d="m22 2-8 8" />
                <ellipse cx="12" cy="9" rx="10" ry="5" />
                <path d="M2 9v6c0 2.76 4.48 5 10 5s10-2.24 10-5V9" />
              </svg>
            )}
          </div>
          <h2 className="text-3xl tracking-tight text-white font-bold mb-1 drop-shadow-md">Pro Drum Kit</h2>
          <h3 className="text-[11px] uppercase tracking-widest text-cyan-400/80 font-mono mb-8 font-semibold">by AkashProg</h3>
          <p className="text-slate-400 text-sm mb-8 font-medium">Load high-quality studio samples to begin.</p>
          <button className="w-full py-4 rounded-xl bg-white text-black font-bold tracking-widest uppercase text-sm hover:bg-slate-200 transition-colors">
            {audio.initialized ? `Loading... ${Math.round(audio.loadingProgress)}%` : 'Enter the Beat World'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={appContainerRef}
      data-theme={theme} 
      className={`min-h-screen text-slate-200 selection:bg-indigo-500/30 font-sans transition-colors duration-300 relative ${
      theme === 'dark'
        ? 'bg-[#09090B] bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-slate-900 via-[#09090B] to-[#09090B]'
        : 'bg-slate-50 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-white via-slate-50 to-slate-100 text-slate-900'
    }`}>

      {/* Pro Dynamic Lighting (reacts to audio bass) */}
      {theme === 'dark' && (
         <div 
           className="absolute inset-0 pointer-events-none transition-opacity duration-75"
           style={{
              background: `radial-gradient(circle at 30% 50%, rgba(6, 182, 212, calc(var(--bass-glow, 0) * 0.15)) 0%, transparent 60%),
                           radial-gradient(circle at 70% 50%, rgba(139, 92, 246, calc(var(--bass-glow, 0) * 0.15)) 0%, transparent 60%)`,
           }}
         />
      )}
      
      <Toolbar 
        showHints={showHints}
        onHintsToggle={() => setShowHints(!showHints)}
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        hasSequence={hasSequence}
        isReplaying={isReplaying}
        onReplayToggle={toggleReplay}
      />

      <main className="max-w-[1600px] mx-auto p-2 sm:p-4 flex flex-col xl:flex-row gap-4 lg:gap-8 h-[calc(100vh-56px)] sm:h-[calc(100vh-64px)] overflow-y-auto xl:overflow-hidden">
        
        {/* Left Column: Visualizer & Drum Grid */}
        <div className="flex-1 flex flex-col gap-4 lg:gap-8 min-w-0 xl:overflow-y-auto custom-scrollbar pr-0 xl:pr-2 pb-4 xl:pb-16">
          <div className="hidden sm:block">
            <Visualizer theme={theme} />
          </div>
          
          <div className={`flex-1 rounded-[1.5rem] md:rounded-[2rem] p-2 sm:p-6 md:p-8 flex items-center justify-center min-h-[300px] sm:min-h-[400px] transition-colors duration-300 border ${
            theme === 'dark' ? 'bg-slate-900/40 border-slate-700/30' : 'bg-white/60 border-slate-200/60 shadow-inner'
          }`}>
            {/* Responsive Grid: 3 cols on small mobile, 4 on larger */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-4 w-full h-full max-w-4xl mx-auto">
              {DRUM_PADS.map(pad => (
                <DrumPad 
                  key={pad.id} 
                  pad={pad} 
                  showHints={showHints}
                  isActive={activeKeys.has(pad.key)}
                  settings={padSettings[pad.id] || { volume: 100, pitch: pad.pitch || 1.0, muted: false, solo: false }}
                  onSettingChange={handlePadSettingChange}
                  theme={theme}
                  onPlay={handlePadPlay}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: DAW Panel */}
        <div className={`xl:h-full h-[500px] xl:w-[380px] 2xl:w-[420px] shrink-0 border rounded-2xl overflow-hidden shadow-2xl flex flex-col transition-colors duration-300 mt-4 xl:mt-0 ${
          theme === 'dark' ? 'border-slate-800/50' : 'border-slate-200'
        }`}>
          <DAWPanel 
            theme={theme}
            volumes={volumes} onVolumeChange={handleVolumeChange}
            metronomeBpm={bpm} isMetronomePlaying={isMetronomePlaying}
            onBpmChange={handleBpmChange} onMetronomeToggle={toggleMetronome}
            presetsList={presetsList} currentPreset={currentPreset} onPresetChange={handlePresetChange}
            isRecording={isRecording} recordingUrl={recordingUrl}
            onRecordToggle={toggleRecording} onDownloadRecording={handleDownload}
            hasSequence={hasSequence} isReplaying={isReplaying} onReplayToggle={toggleReplay}
            isLooping={isLooping} onLoopToggle={() => setIsLooping(!isLooping)}
            playbackSpeed={playbackSpeed} onPlaybackSpeedChange={setPlaybackSpeed}
            globalFx={globalFx} onGlobalFxChange={(u) => setGlobalFx(p => ({...p, ...u}))}
          />
        </div>

      </main>

      {/* Subtle Footer Credit */}
      <div className={`fixed bottom-4 right-6 text-[10px] font-mono tracking-widest uppercase transition-colors z-50 pointer-events-none select-none ${
        theme === 'dark' ? 'text-white/20' : 'text-slate-900/20'
      }`}>
        Developed by AkashProg
      </div>
    </div>
  );
}
