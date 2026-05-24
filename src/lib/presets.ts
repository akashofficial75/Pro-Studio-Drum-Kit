export interface SequenceNote {
  padId: string;
  velocity: number;
  volume: number;
  timeOffset: number;
  timestamp?: number;
}

export const SEQUENCE_PRESETS: Record<string, SequenceNote[]> = {
  'House Groove': [
    { padId: 'kick', velocity: 1, volume: 1, timeOffset: 0 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 250 },
    { padId: 'clap', velocity: 1, volume: 1, timeOffset: 500 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 750 },
    { padId: 'kick', velocity: 1, volume: 1, timeOffset: 1000 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 1250 },
    { padId: 'clap', velocity: 1, volume: 1, timeOffset: 1500 },
    { padId: 'openhat', velocity: 0.8, volume: 1, timeOffset: 1750 },
  ],
  'Rock Beat': [
    { padId: 'kick', velocity: 1, volume: 1, timeOffset: 0 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 0 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 300 },
    { padId: 'snare', velocity: 1, volume: 1, timeOffset: 600 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 600 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 900 },
    { padId: 'kick', velocity: 0.9, volume: 1, timeOffset: 1200 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 1200 },
    { padId: 'kick', velocity: 0.7, volume: 1, timeOffset: 1500 },
    { padId: 'snare', velocity: 1, volume: 1, timeOffset: 1800 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 1800 },
    { padId: 'crash', velocity: 0.8, volume: 1, timeOffset: 2100 },
  ],
  'Trap Bop': [
    { padId: 'kick', velocity: 1, volume: 1, timeOffset: 0 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 0 },
    { padId: 'pedalhat', velocity: 0.5, volume: 1, timeOffset: 150 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 300 },
    { padId: 'clap', velocity: 1, volume: 1, timeOffset: 600 },
    { padId: 'pedalhat', velocity: 0.7, volume: 1, timeOffset: 600 },
    { padId: 'pedalhat', velocity: 0.5, volume: 1, timeOffset: 750 },
    { padId: 'pedalhat', velocity: 0.6, volume: 1, timeOffset: 900 },
    { padId: 'kick', velocity: 0.9, volume: 1, timeOffset: 1050 },
    { padId: 'kick', velocity: 1, volume: 1, timeOffset: 1200 },
    { padId: 'clap', velocity: 1, volume: 1, timeOffset: 1800 },
    { padId: 'pedalhat', velocity: 0.8, volume: 1, timeOffset: 1800 },
    { padId: 'pedalhat', velocity: 0.5, volume: 1, timeOffset: 1950 },
    { padId: 'openhat', velocity: 0.9, volume: 1, timeOffset: 2100 },
  ]
};
