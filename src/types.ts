export type Category = 'MASTER' | 'KICK' | 'SNARE' | 'HATS' | 'CYMBALS' | 'TOMS' | 'PERC';

export interface DrumPadConfig {
  id: string;
  key: string;
  label: string;
  url: string;
  category: Category;
  pitch?: number;
  color: string;
}

// Base URL for high-quality, reliable drum samples (Wes Bos JS30 Drum Kit)
const BASE_URL = 'https://raw.githubusercontent.com/wesbos/JavaScript30/master/01%20-%20JavaScript%20Drum%20Kit/sounds';

export const DRUM_PADS: DrumPadConfig[] = [
  // Top Row (Cymbals)
  { id: 'crash', key: 'Q', label: 'Crash', url: `${BASE_URL}/boom.wav`, category: 'CYMBALS', color: 'from-purple-500 to-fuchsia-600' },
  { id: 'ride', key: 'W', label: 'Ride', url: `${BASE_URL}/ride.wav`, category: 'CYMBALS', color: 'from-fuchsia-500 to-pink-600' },
  { id: 'openhat', key: 'E', label: 'Open Hat', url: `${BASE_URL}/openhat.wav`, category: 'HATS', color: 'from-yellow-500 to-amber-600' },
  { id: 'splash', key: 'R', label: 'Crash Swell', url: `${BASE_URL}/boom.wav`, pitch: 0.85, category: 'CYMBALS', color: 'from-purple-400 to-fuchsia-500' },

  // Middle Row (Toms + Snare)
  { id: 'hightom', key: 'A', label: 'High Tom', url: `${BASE_URL}/tom.wav`, pitch: 1.2, category: 'TOMS', color: 'from-emerald-500 to-teal-600' },
  { id: 'snare', key: 'S', label: 'Main Snare', url: `${BASE_URL}/snare.wav`, category: 'SNARE', color: 'from-blue-500 to-indigo-600' },
  { id: 'midtom', key: 'D', label: 'Mid Tom', url: `${BASE_URL}/tom.wav`, pitch: 1.0, category: 'TOMS', color: 'from-teal-500 to-cyan-600' },
  { id: 'floortom', key: 'F', label: 'Floor Tom', url: `${BASE_URL}/tom.wav`, pitch: 0.75, category: 'TOMS', color: 'from-cyan-500 to-sky-600' },

  // Bottom Row (Kick + Percussion)
  { id: 'kick', key: 'Z', label: 'Deep Kick', url: `${BASE_URL}/kick.wav`, category: 'KICK', color: 'from-rose-500 to-red-600' },
  { id: 'clap', key: 'X', label: 'Studio Clap', url: `${BASE_URL}/clap.wav`, category: 'PERC', color: 'from-orange-500 to-rose-600' },
  { id: 'rim', key: 'C', label: 'Rimshot', url: `${BASE_URL}/tink.wav`, pitch: 0.6, category: 'SNARE', color: 'from-indigo-400 to-blue-500' },
  { id: 'pedalhat', key: 'V', label: 'Closed Hat', url: `${BASE_URL}/hihat.wav`, category: 'HATS', color: 'from-amber-500 to-orange-600' },
];

export const INITIAL_VOLUMES: Record<Category, number> = {
  MASTER: 80,
  KICK: 100,
  SNARE: 90,
  HATS: 75,
  CYMBALS: 75,
  TOMS: 80,
  PERC: 85,
};
