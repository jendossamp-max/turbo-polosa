window.TURBO_TRACKS_PACK = {
  order: ['winter', 'highway', 'canyon', 'coast', 'neocity'],
  tracks: {
    winter: {
      id: 'winter',
      name: 'Зимний экспресс',
      scenery: 'winter',
      price: 0,
      desc: 'Снежные обочины, ёлки с гирляндами и морозный асфальт.',
      grassA: '#cfe4f2',
      grassB: '#b4d2e6',
      roadTop: '#2c384a',
      roadBot: '#192230',
      lighting: {
        day: { tint: 'rgba(224,242,254,0.06)', ambient: 0.0 },
        sunset: { tint: 'rgba(244,114,182,0.18)', ambient: 0.22 },
        night: { tint: 'rgba(8,22,48,0.50)', ambient: 0.56 }
      }
    },
    highway: {
      id: 'highway',
      name: 'Загородное шоссе',
      scenery: 'highway',
      price: 750,
      desc: 'Поля, стога сена, кроны деревьев и быстрый поток.',
      grassA: '#84cc16',
      grassB: '#4d7c0f',
      roadTop: '#334155',
      roadBot: '#1e293b',
      lighting: {
        day: { tint: 'rgba(254,249,195,0.05)', ambient: 0.0 },
        sunset: { tint: 'rgba(251,146,60,0.20)', ambient: 0.24 },
        night: { tint: 'rgba(15,23,42,0.52)', ambient: 0.58 }
      }
    },
    canyon: {
      id: 'canyon',
      name: 'Красный каньон',
      scenery: 'canyon',
      price: 1500,
      desc: 'Слоистые утёсы, кактусы и тёплая пыль пустыни.',
      grassA: '#c2410c',
      grassB: '#7c2d12',
      roadTop: '#3f2e26',
      roadBot: '#241914',
      lighting: {
        day: { tint: 'rgba(253,186,116,0.08)', ambient: 0.04 },
        sunset: { tint: 'rgba(244,63,94,0.20)', ambient: 0.26 },
        night: { tint: 'rgba(24,14,28,0.54)', ambient: 0.60 }
      }
    },
    coast: {
      id: 'coast',
      name: 'Побережье',
      scenery: 'coast',
      price: 2600,
      desc: 'Прибрежная трасса вдоль променада, песка и пальм.',
      grassA: '#e8d8b5',
      grassB: '#d6be8d',
      roadTop: '#334155',
      roadBot: '#1e293b',
      lighting: {
        day: { tint: 'rgba(224,242,254,0.07)', ambient: 0.0 },
        sunset: { tint: 'rgba(251,113,133,0.18)', ambient: 0.22 },
        night: { tint: 'rgba(8,25,48,0.50)', ambient: 0.56 }
      }
    },
    neocity: {
      id: 'neocity',
      name: 'Неоновый город',
      scenery: 'neocity',
      price: 3800,
      desc: 'Башни мегаполиса, подсветка полос и неоновые шевроны.',
      grassA: '#1e1b4b',
      grassB: '#0f172a',
      roadTop: '#181c2c',
      roadBot: '#0b0e18',
      lighting: {
        day: { tint: 'rgba(34,211,238,0.06)', ambient: 0.14 },
        sunset: { tint: 'rgba(244,114,182,0.16)', ambient: 0.30 },
        night: { tint: 'rgba(9,13,26,0.42)', ambient: 0.46 }
      }
    }
  }
};
