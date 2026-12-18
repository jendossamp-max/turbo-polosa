(() => {
  'use strict';

  const TRACKS = {
    winter: {
      id: 'winter',
      scenery: 'winter',
      name: 'Зимний экспресс',
      nameEn: 'Winter Express',
      price: 0,
      desc: 'Снежный автобан с гирляндами, елями и мягким зимним синтезом',
      descEn: 'Snowy highway with fairy lights, pines, and calm winter synths',
      grassA: '#dceef8',
      grassB: '#c3dfee',
      roadTop: '#243044',
      roadBot: '#182232',
      curbA: '#ef4444',
      curbB: '#f8fafc',
      edge: 'rgba(186, 230, 253, 0.72)',
      line: 'rgba(241, 245, 249, 0.62)',
      lighting: {
        day:    { skyTop: '#60a5fa', skyBot: '#dbeafe', tint: 'rgba(224,242,254,0.06)', glow: 'rgba(254,249,195,0.55)', ambient: 0.0 },
        sunset: { skyTop: '#4c3f7a', skyBot: '#f59e0b', tint: 'rgba(251,146,60,0.20)',  glow: 'rgba(253,186,116,0.85)', ambient: 0.22 },
        night:  { skyTop: '#0b1528', skyBot: '#1d3557', tint: 'rgba(8,18,42,0.44)',      glow: 'rgba(224,242,254,0.9)',  ambient: 0.50 }
      },
      music: {
        menuStepMs: 360,
        raceStepMs: 225,
        cutoff: 1120,
        driveGain: 0.16,
        menuBass: [196.0, 0, 196.0, 0, 220.0, 0, 196.0, 0],
        menuLead: [783.99, 783.99, 880.0, 783.99, 1046.5, 987.77, 0, 0],
        raceBass: [196.0, 293.66, 196.0, 293.66, 220.0, 329.63, 196.0, 293.66],
        raceLead: [783.99, 783.99, 880.0, 783.99, 1046.5, 987.77, 783.99, 0]
      }
    },
    coast: {
      id: 'coast',
      scenery: 'coast',
      name: 'Прибрежный бриз',
      nameEn: 'Coastal Breeze',
      price: 220,
      desc: 'Трасса вдоль моря с волнами прибоя и лёгким чилл-грувом',
      descEn: 'Oceanfront road with rolling surf and a breezy chill groove',
      grassA: '#e8dcc0',
      grassB: '#d6c49e',
      roadTop: '#2b3648',
      roadBot: '#1d2636',
      curbA: '#06b6d4',
      curbB: '#fef3c7',
      edge: 'rgba(165, 243, 252, 0.72)',
      line: 'rgba(255, 255, 255, 0.58)',
      lighting: {
        day:    { skyTop: '#0ea5e9', skyBot: '#bae6fd', tint: 'rgba(186,230,253,0.05)', glow: 'rgba(254,249,195,0.55)', ambient: 0.0 },
        sunset: { skyTop: '#7c2d12', skyBot: '#fb923c', tint: 'rgba(249,115,22,0.22)',  glow: 'rgba(254,215,170,0.9)',  ambient: 0.24 },
        night:  { skyTop: '#081c36', skyBot: '#0f3b5c', tint: 'rgba(6,24,48,0.46)',      glow: 'rgba(165,243,252,0.9)',  ambient: 0.52 }
      },
      music: {
        menuStepMs: 340,
        raceStepMs: 210,
        cutoff: 1060,
        driveGain: 0.16,
        menuBass: [174.61, 0, 174.61, 0, 196.0, 0, 220.0, 0],
        menuLead: [698.46, 0, 783.99, 880.0, 1046.5, 0, 880.0, 0],
        raceBass: [174.61, 261.63, 196.0, 293.66, 220.0, 329.63, 196.0, 261.63],
        raceLead: [698.46, 783.99, 880.0, 0, 1046.5, 987.77, 880.0, 783.99]
      }
    },
    canyon: {
      id: 'canyon',
      scenery: 'canyon',
      name: 'Красный каньон',
      nameEn: 'Red Canyon',
      price: 420,
      desc: 'Пустынные скалы, кактусы и тёплый аналоговый ритм',
      descEn: 'Desert cliffs, cacti, and a warm analog pulse',
      grassA: '#c26d47',
      grassB: '#a65635',
      roadTop: '#332927',
      roadBot: '#211a19',
      curbA: '#f59e0b',
      curbB: '#fef3c7',
      edge: 'rgba(253, 230, 138, 0.72)',
      line: 'rgba(254, 243, 199, 0.55)',
      lighting: {
        day:    { skyTop: '#d97706', skyBot: '#fde68a', tint: 'rgba(251,191,36,0.08)',  glow: 'rgba(254,240,138,0.65)', ambient: 0.04 },
        sunset: { skyTop: '#581c87', skyBot: '#ea580c', tint: 'rgba(234,88,12,0.24)',   glow: 'rgba(253,186,116,0.9)',  ambient: 0.26 },
        night:  { skyTop: '#1c1124', skyBot: '#3b1d2a', tint: 'rgba(20,10,24,0.48)',      glow: 'rgba(253,224,71,0.85)',  ambient: 0.54 }
      },
      music: {
        menuStepMs: 350,
        raceStepMs: 215,
        cutoff: 980,
        driveGain: 0.17,
        menuBass: [146.83, 0, 146.83, 0, 164.81, 0, 196.0, 0],
        menuLead: [587.33, 0, 659.25, 0, 783.99, 659.25, 587.33, 0],
        raceBass: [146.83, 220.0, 164.81, 246.94, 196.0, 293.66, 164.81, 220.0],
        raceLead: [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 0]
      }
    },
    neocity: {
      id: 'neocity',
      scenery: 'neocity',
      name: 'Неоновый город',
      nameEn: 'Neon City',
      price: 680,
      desc: 'Ночной мегаполис с неоновой разметкой и мягким синт-пульсом',
      descEn: 'Night metropolis with glowing lanes and soft synth pulse',
      grassA: '#131c31',
      grassB: '#0d1424',
      roadTop: '#1e293b',
      roadBot: '#0f172a',
      curbA: '#22d3ee',
      curbB: '#e879f9',
      edge: 'rgba(34, 211, 238, 0.85)',
      line: 'rgba(232, 121, 249, 0.58)',
      lighting: {
        day:    { skyTop: '#1e3a8a', skyBot: '#60a5fa', tint: 'rgba(56,189,248,0.10)',  glow: 'rgba(165,243,252,0.8)',  ambient: 0.18 },
        sunset: { skyTop: '#4c1d95', skyBot: '#ec4899', tint: 'rgba(217,70,239,0.22)',  glow: 'rgba(244,114,182,0.9)',  ambient: 0.36 },
        night:  { skyTop: '#070b1a', skyBot: '#1e1b4b', tint: 'rgba(9,13,26,0.42)',       glow: 'rgba(34,211,238,0.95)',  ambient: 0.58 }
      },
      music: {
        menuStepMs: 320,
        raceStepMs: 198,
        cutoff: 1220,
        driveGain: 0.17,
        menuBass: [164.81, 0, 164.81, 0, 196.0, 0, 220.0, 0],
        menuLead: [659.25, 783.99, 880.0, 0, 987.77, 880.0, 783.99, 0],
        raceBass: [164.81, 246.94, 196.0, 293.66, 220.0, 329.63, 196.0, 246.94],
        raceLead: [659.25, 783.99, 880.0, 987.77, 1046.5, 987.77, 880.0, 783.99]
      }
    }
  };

  window.TURBO_TRACKS_PACK = {
    order: ['winter', 'coast', 'canyon', 'neocity'],
    tracks: TRACKS
  };
})();
