import { DRUM_PADS, Category, INITIAL_VOLUMES } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private gains: Record<Category, GainNode> | null = null;
  public analyser: AnalyserNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  
  // FX
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;

  private recorder: MediaRecorder | null = null;
  private destStream: MediaStreamAudioDestinationNode | null = null;
  private recordedChunks: Blob[] = [];

  // Metronome state
  private isMetronomePlaying = false;
  private metronomeBpm = 120;
  private nextNoteTime = 0;
  private currentQuarterNote = 0;
  private metronomeTimerId: number | null = null;
  private lookahead = 25.0; // How frequently to call scheduling function (in milliseconds)
  private scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)

  // Callbacks
  public onSamplesLoaded?: () => void;
  public onRecordingComplete?: (blobUrl: string) => void;
  public onBeat?: (beatNumber: number) => void;

  public initialized = false;
  public loadingProgress = 0;

  async init() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    // Initialize AudioContext
    const WAContext = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new WAContext({ latencyHint: 'interactive' });
    
    // Setup Routing
    this.setupRouting();
    
    // Load Samples
    await this.loadAllSamples();
    
    this.initialized = true;
  }

  private setupRouting() {
    if (!this.ctx) return;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -12;
    this.compressor.knee.value = 30;
    this.compressor.ratio.value = 12;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.1;

    this.destStream = this.ctx.createMediaStreamDestination();

    // Setup Delay Effect
    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.value = 0.3; // 300ms
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.4;
    this.delayWet = this.ctx.createGain();
    this.delayWet.gain.value = 0; // Off by default

    // Setup Simple Reverb Effect using impulse buffer or simple convolver hack
    this.reverbNode = this.ctx.createConvolver();
    this.reverbWet = this.ctx.createGain();
    this.reverbWet.gain.value = 0; // Off by default
    this.generateReverbImpulse();

    // Delay Routing
    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayWet);

    // Reverb Routing
    this.reverbNode.connect(this.reverbWet);

    // Create Gains
    this.gains = {
      MASTER: this.ctx.createGain(),
      KICK: this.ctx.createGain(),
      SNARE: this.ctx.createGain(),
      HATS: this.ctx.createGain(),
      CYMBALS: this.ctx.createGain(),
      TOMS: this.ctx.createGain(),
      PERC: this.ctx.createGain(),
    };

    // Apply init volumes
    Object.entries(INITIAL_VOLUMES).forEach(([cat, val]) => {
      this.setVolume(cat as Category, val);
    });

    // Routing: Categories -> Master -> Compressor -> Analyser -> Destination & Recording
    const categories: Category[] = ['KICK', 'SNARE', 'HATS', 'CYMBALS', 'TOMS', 'PERC'];
    categories.forEach(cat => {
      this.gains![cat].connect(this.gains!.MASTER);
    });

    this.gains!.MASTER.connect(this.compressor);
    
    // FX Sends
    this.gains!.MASTER.connect(this.delayNode!);
    this.gains!.MASTER.connect(this.reverbNode!);
    
    // FX Returns
    this.delayWet!.connect(this.compressor);
    this.reverbWet!.connect(this.compressor);

    this.compressor.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    this.compressor.connect(this.destStream);
  }

  private generateReverbImpulse() {
    if (!this.ctx || !this.reverbNode) return;
    const duration = 2.0; // 2 seconds
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
        // Simple noise burst with exponential decay
        const decay = Math.exp(-3 * (i / length));
        left[i] = (Math.random() * 2 - 1) * decay;
        right[i] = (Math.random() * 2 - 1) * decay;
    }
    this.reverbNode.buffer = impulse;
  }

  private async loadAllSamples() {
    if (!this.ctx) return;
    let loadedCount = 0;

    const promises = DRUM_PADS.map(async (pad) => {
      try {
        const response = await fetch(pad.url);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.ctx!.decodeAudioData(arrayBuffer);
        this.buffers.set(pad.id, audioBuffer);
      } catch (err) {
        console.error(`Failed to load sample: ${pad.id}`, err);
      } finally {
        loadedCount++;
        this.loadingProgress = (loadedCount / DRUM_PADS.length) * 100;
      }
    });

    await Promise.all(promises);
    if (this.onSamplesLoaded) this.onSamplesLoaded();
  }

  play(padId: string, velocity = 1.0, padVolume = 1.0, pitchOverride?: number) {
    if (!this.ctx || !this.gains) return;
    
    // Auto-resume context if suspended (browser autoplay policy)
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const pad = DRUM_PADS.find(p => p.id === padId);
    if (!pad) return;

    const buffer = this.buffers.get(padId);
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    
    if (pitchOverride !== undefined) {
      source.playbackRate.value = pitchOverride;
    } else if (pad.pitch) {
      source.playbackRate.value = pad.pitch;
    }

    // Apply basic velocity and individual pad volume via a local gain node before the category bus
    const velGain = this.ctx.createGain();
    const volumeFactor = padVolume === 0 ? 0 : Math.pow(padVolume, 2);
    velGain.gain.value = velocity * volumeFactor;

    source.connect(velGain);
    velGain.connect(this.gains[pad.category]);

    source.start(0);
  }

  setVolume(category: Category, value: number) {
    if (!this.gains) return;
    // Map 0-100 to exponential curve for natural hearing
    const fraction = value / 100;
    // Prevent 0 value from completely muting due to exponential, instead just set to 0
    this.gains[category].gain.value = fraction === 0 ? 0 : Math.pow(fraction, 2);
  }

  setDelayLevel(value: number) {
    if (!this.delayWet) return;
    this.delayWet.gain.value = value / 100;
  }

  setReverbLevel(value: number) {
    if (!this.reverbWet) return;
    this.reverbWet.gain.value = value / 100;
  }

  // --- Recording System ---
  
  startRecording() {
    if (!this.destStream) return;
    
    this.recordedChunks = [];
    this.recorder = new MediaRecorder(this.destStream.stream, {
        mimeType: 'audio/webm' // typically supported in modern browsers
    });

    this.recorder.ondataavailable = (e) => {
      if (e.data.size > 0) this.recordedChunks.push(e.data);
    };

    this.recorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
      const url = URL.createObjectURL(blob);
      if (this.onRecordingComplete) this.onRecordingComplete(url);
    };

    this.recorder.start();
  }

  stopRecording() {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
  }

  isRecording() {
    return this.recorder?.state === 'recording';
  }

  // --- Metronome System ---
  
  startMetronome(bpm: number) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    
    this.metronomeBpm = bpm;
    this.isMetronomePlaying = true;
    this.currentQuarterNote = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.metronomeScheduler();
  }

  stopMetronome() {
    this.isMetronomePlaying = false;
    if (this.metronomeTimerId) {
      clearTimeout(this.metronomeTimerId);
    }
  }

  setMetronomeBpm(bpm: number) {
    this.metronomeBpm = bpm;
  }

  private metronomeScheduler() {
    if (!this.isMetronomePlaying || !this.ctx) return;

    // While there are notes that will need to play before the next interval, schedule them
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleMetronomeTick(this.currentQuarterNote, this.nextNoteTime);
      this.advanceMetronomeTick();
    }
    
    this.metronomeTimerId = window.setTimeout(
      () => this.metronomeScheduler(), 
      this.lookahead
    ) as unknown as number;
  }

  private advanceMetronomeTick() {
    const secondsPerBeat = 60.0 / this.metronomeBpm;
    this.nextNoteTime += secondsPerBeat;
    this.currentQuarterNote++;
    if (this.currentQuarterNote === 4) {
      this.currentQuarterNote = 0;
    }
  }

  private scheduleMetronomeTick(beatNumber: number, time: number) {
    if (!this.ctx || !this.gains) return;

    if (this.onBeat) {
      // Notify visual UI (requires converting AudioContext time to JS time roughly)
      const visualDelay = (time - this.ctx.currentTime) * 1000;
      setTimeout(() => this.onBeat!(beatNumber), visualDelay);
    }

    // Synthesize a quick click
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.connect(env);
    // Connect to MASTER directly or a dedicated bus. Let's use MASTER so it's recorded/visualized
    env.connect(this.gains.MASTER);

    if (beatNumber === 0) {
      osc.frequency.value = 1200.0; // High beep on downbeat
    } else {
      osc.frequency.value = 800.0; // Lower beep
    }

    env.gain.value = 0.0;
    env.gain.setValueAtTime(0.0, time);
    env.gain.linearRampToValueAtTime(0.4, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    osc.start(time);
    osc.stop(time + 0.05);
  }
}

// Export a single instance
export const audio = new AudioEngine();
