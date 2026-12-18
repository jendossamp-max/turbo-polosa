(() => {
  'use strict';

  const PACK = window.TURBO_TRACKS_PACK || { order: ['winter'], tracks: {} };
  const MAPS = PACK.tracks || {};
  const MAP_ORDER = Array.isArray(PACK.order) && PACK.order.length ? PACK.order : Object.keys(MAPS);
  const DEFAULT_MAP_ID = MAPS.winter ? 'winter' : (MAP_ORDER[0] || 'highway');

  const STORAGE_KEY = 'turbo_polosa_save_v4';
  const LEGACY_KEYS = ['turbo_polosa_save_v3', 'turbo_polosa_save_v2', 'turbo_polosa_save_v1'];

  const CARS = {
    apex: {
      id: 'apex',
      name: 'APEX GT',
      badge: 'Старт',
      silhouette: 'fastback',
      price: 0,
      color: '#38bdf8',
      accent: '#e0f2fe',
      stripe: '#ffffff',
      wheelBaseSpeed: 1.0,
      handling: 0.74,
      coinMult: 1.0,
      desc: 'Сбалансированный фастбэк с точным откликом на узких полосах.'
    },
    valkyrie: {
      id: 'valkyrie',
      name: 'VALKYRIE R',
      badge: 'Дрифт',
      silhouette: 'targa',
      price: 950,
      color: '#fb7185',
      accent: '#ffe4e6',
      stripe: '#fef08a',
      wheelBaseSpeed: 1.04,
      handling: 0.86,
      coinMult: 1.06,
      desc: 'Лёгкая тарга с цепкой подвеской и быстрой сменой полос.'
    },
    titan: {
      id: 'titan',
      name: 'TITAN X',
      badge: 'Мощь',
      silhouette: 'muscle',
      price: 2200,
      color: '#fbbf24',
      accent: '#fef3c7',
      stripe: '#111827',
      wheelBaseSpeed: 1.08,
      handling: 0.79,
      coinMult: 1.12,
      desc: 'Тяжёлый маслкар с повышенным бонусом монет за рискованные обгоны.'
    },
    phantom: {
      id: 'phantom',
      name: 'PHANTOM 9',
      badge: 'Турбо',
      silhouette: 'hyper',
      price: 4400,
      color: '#a78bfa',
      accent: '#ede9fe',
      stripe: '#22d3ee',
      wheelBaseSpeed: 1.13,
      handling: 0.92,
      coinMult: 1.20,
      desc: 'Гиперкар с острым рулём и максимальным множителем наград.'
    }
  };
  const CAR_ORDER = ['apex', 'valkyrie', 'titan', 'phantom'];

  const QUEST_DEFS = [
    { id: 'q_runs_1', title: 'Первый старт', desc: 'Проведи 8 заездов на трассе', target: 8, reward: 80, stat: 'runs' },
    { id: 'q_runs_2', title: 'Завсегдатай потока', desc: 'Проведи 30 заездов на трассе', target: 30, reward: 220, stat: 'runs' },
    { id: 'q_coins_1', title: 'Мелкая выручка', desc: 'Накопи 450 монет за всё время', target: 450, reward: 120, stat: 'coinsTotal' },
    { id: 'q_coins_2', title: 'Капитал гонщика', desc: 'Накопи 2 500 монет за всё время', target: 2500, reward: 360, stat: 'coinsTotal' },
    { id: 'q_coins_3', title: 'Магнат трассы', desc: 'Накопи 9 000 монет за всё время', target: 9000, reward: 850, stat: 'coinsTotal' },
    { id: 'q_near_1', title: 'Снайпер потока', desc: 'Соверши 35 обгонов вплотную', target: 35, reward: 150, stat: 'nearMissTotal' },
    { id: 'q_near_2', title: 'Призрак полосы', desc: 'Соверши 140 обгонов вплотную', target: 140, reward: 480, stat: 'nearMissTotal' },
    { id: 'q_turbo_1', title: 'Второе дыхание', desc: 'Включи турбо 12 раз', target: 12, reward: 130, stat: 'turbosTotal' },
    { id: 'q_score_1', title: 'Красная зона', desc: 'Набери 4 500 очков за один заезд', target: 4500, reward: 180, stat: 'bestScore' },
    { id: 'q_score_2', title: 'Рекордсмен шоссе', desc: 'Набери 12 000 очков за один заезд', target: 12000, reward: 520, stat: 'bestScore' },
    { id: 'q_cars_2', title: 'Свой гараж', desc: 'Собери 3 автомобиля в коллекции', target: 3, reward: 380, stat: 'carsOwned' },
    { id: 'q_maps_3', title: 'Картограф', desc: 'Открой 4 трассы', target: 4, reward: 420, stat: 'mapsOwned' },
    { id: 'q_upg_6', title: 'Тюнинг-цех', desc: 'Установи 12 улучшений на авто', target: 12, reward: 550, stat: 'upgradesTotal' }
  ];

  const UPGRADE_BASE_COST = { engine: 320, handling: 280, magnet: 300 };
  const UPGRADE_MAX_LEVEL = 3;

  const THEMES = ['auto', 'day', 'sunset', 'night'];
  const THEME_LABELS_BY_LANG = {
    ru: { auto: 'Авто', day: 'День', sunset: 'Закат', night: 'Ночь' },
    en: { auto: 'Auto', day: 'Day', sunset: 'Sunset', night: 'Night' }
  };
  function getThemeLabel(mode) {
    const dict = THEME_LABELS_BY_LANG[save.lang === 'en' ? 'en' : 'ru'] || THEME_LABELS_BY_LANG.ru;
    return dict[mode] || dict.auto;
  }

  const LANE_COUNT = 4;
  const POWERUP_TYPES = ['shield', 'magnet', 'double'];
  const TRAFFIC_PALETTE = [
    { body: '#f8fafc', roof: '#e2e8f0', kind: 'ambulance', weight: 0.7 },
    { body: '#facc15', roof: '#fef08a', kind: 'taxi', weight: 1.4 },
    { body: '#1e3a8a', roof: '#f8fafc', kind: 'police', weight: 0.8 },
    { body: '#475569', roof: '#cbd5e1', kind: 'truck', weight: 0.9 },
    { body: '#0ea5e9', roof: '#bae6fd', kind: 'bus', weight: 0.75 },
    { body: '#334155', roof: '#94a3b8', kind: 'suv', weight: 1.2 },
    { body: '#ef4444', roof: '#fca5a5', kind: 'sedan', weight: 1.3 },
    { body: '#f97316', roof: '#fed7aa', kind: 'hatch', weight: 1.2 },
    { body: '#10b981', roof: '#a7f3d0', kind: 'van', weight: 1.0 },
    { body: '#3b82f6', roof: '#bfdbfe', kind: 'coupe', weight: 1.1 },
    { body: '#ec4899', roof: '#fbcfe8', kind: 'hatch', weight: 1.0 }
  ];

  function createDefaultSave() {
    const upgrades = {};
    for (const id of CAR_ORDER) {
      upgrades[id] = { engine: 0, handling: 0, magnet: 0 };
    }
    return {
      coins: 0,
      bestScore: 0,
      totalRuns: 0,
      totalCoinsEarned: 0,
      totalNearMiss: 0,
      totalTurbos: 0,
      ownedCars: ['apex'],
      selectedCar: 'apex',
      ownedMaps: [DEFAULT_MAP_ID],
      selectedMap: DEFAULT_MAP_ID,
      themeMode: 'auto',
      gameMode: 'endless',
      lang: 'ru',
      bestFuelScore: 0,
      muted: false,
      upgrades,
      claimedQuests: []
    };
  }

  function loadSave() {
    const fallback = createDefaultSave();
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_KEYS) {
          const old = localStorage.getItem(k);
          if (old) {
            raw = old;
            break;
          }
        }
      }
    } catch (_err) {}

    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      const ownedCars = Array.isArray(parsed.ownedCars) && parsed.ownedCars.length
        ? parsed.ownedCars.filter((id) => CARS[id])
        : ['apex'];
      if (!ownedCars.includes('apex')) ownedCars.unshift('apex');

      const ownedMaps = Array.isArray(parsed.ownedMaps) && parsed.ownedMaps.length
        ? parsed.ownedMaps.filter((id) => MAPS[id])
        : [DEFAULT_MAP_ID];
      if (!ownedMaps.includes(DEFAULT_MAP_ID)) ownedMaps.unshift(DEFAULT_MAP_ID);

      const selectedCar = CARS[parsed.selectedCar] && ownedCars.includes(parsed.selectedCar)
        ? parsed.selectedCar
        : ownedCars[0];
      const selectedMap = MAPS[parsed.selectedMap] && ownedMaps.includes(parsed.selectedMap)
        ? parsed.selectedMap
        : ownedMaps[0];

      const upgrades = {};
      for (const id of CAR_ORDER) {
        const u = (parsed.upgrades && parsed.upgrades[id]) || {};
        upgrades[id] = {
          engine: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u.engine) || 0)),
          handling: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u.handling) || 0)),
          magnet: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u.magnet) || 0))
        };
      }

      return {
        coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
        bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
        totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
        totalCoinsEarned: Math.max(0, Math.floor(Number(parsed.totalCoinsEarned) || 0)),
        totalNearMiss: Math.max(0, Math.floor(Number(parsed.totalNearMiss) || 0)),
        totalTurbos: Math.max(0, Math.floor(Number(parsed.totalTurbos) || 0)),
        ownedCars,
        selectedCar,
        ownedMaps,
        selectedMap,
        themeMode: THEMES.includes(parsed.themeMode) ? parsed.themeMode : 'auto',
        gameMode: (parsed.gameMode === 'fuel' ? 'fuel' : 'endless'),
        bestFuelScore: Math.max(0, Math.floor(Number(parsed.bestFuelScore) || 0)),
        lang: parsed.lang === 'en' ? 'en' : 'ru',
        muted: Boolean(parsed.muted),
        upgrades,
        claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests.slice() : []
      };
    } catch (_err) {
      return fallback;
    }
  }

  const save = loadSave();

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_err) {}
  }

  const state = {
    phase: 'menu',
    activeSubModal: null,
    garagePreviewCar: save.selectedCar,
    mapPreviewId: save.selectedMap,
    width: 390,
    height: 780,
    dpr: 1,
    roadLeft: 44,
    roadRight: 346,
    roadWidth: 302,
    laneWidth: 75.5,
    time: 0,
    roadScroll: 0,
    speed: 350,
    baseSpeed: 350,
    score: 0,
    runCoins: 0,
    nearMissCount: 0,
    combo: 1,
    comboTimer: 0,
    turboCharge: 0,
    turboActive: 0,
    shield: false,
    magnetTimer: 0,
    doubleTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    crashReason: 'Столкновение!',
    player: {
      lane: 1,
      x: 150,
      y: 620,
      vx: 0,
      w: 44,
      h: 82,
      tilt: 0,
      pitch: 0,
      invuln: 0,
      skidTimer: 0
    },
    skidMarks: [],
    traffic: [],
    obstacles: [],
    wrecks: [],
    fuelCans: [],
    coinsList: [],
    powerups: [],
    particles: [],
    popups: [],
    ambient: [],
    fuel: 100,
    maxFuel: 100,
    hitstopTimer: 0,
    spawnTrafficTimer: 0.45,
    spawnObstacleTimer: 5.2,
    spawnFuelTimer: 3.4,
    spawnCoinTimer: 0.7,
    spawnPowerupTimer: 6.5,
    keys: { left: false, right: false },
    touchSteer: { left: false, right: false },
    pointerSwipe: { active: false, startX: 0, startY: 0, triggered: false },
    toastTimer: null
  };

  const dom = {
    deviceFrame: document.getElementById('deviceFrame'),
    canvas: document.getElementById('gameCanvas'),
    hudScore: document.getElementById('hudScore'),
    hudRunCoins: document.getElementById('hudRunCoins'),
    btnHudLang: document.getElementById('btnHudLang'),
    btnHudSound: document.getElementById('btnHudSound'),
    btnHudPause: document.getElementById('btnHudPause'),
    turboFill: document.getElementById('turboFill'),
    turboSideLabel: document.getElementById('turboSideLabel'),
    btnTurboSide: document.getElementById('btnTurboSide'),
    buffsRow: document.getElementById('buffsRow'),
    btnLeft: document.getElementById('btnLeft'),
    btnRight: document.getElementById('btnRight'),

    startModal: document.getElementById('startModal'),
    menuCoins: document.getElementById('menuCoins'),
    menuBest: document.getElementById('menuBest'),
    menuPreviewCanvas: document.getElementById('menuPreviewCanvas'),
    menuCarLabel: document.getElementById('menuCarLabel'),
    menuMapLabel: document.getElementById('menuMapLabel'),
    menuGarageCount: document.getElementById('menuGarageCount'),
    menuTotalCoinsVal: document.getElementById('menuTotalCoinsVal'),
    menuBestVal: document.getElementById('menuBestVal'),
    menuThemeSelector: document.getElementById('menuThemeSelector'),
    menuModeSelector: document.getElementById('menuModeSelector'),
    btnOpenGarage: document.getElementById('btnOpenGarage'),
    btnOpenMaps: document.getElementById('btnOpenMaps'),
    btnOpenQuests: document.getElementById('btnOpenQuests'),
    questsBadge: document.getElementById('questsBadge'),
    btnStart: document.getElementById('btnStart'),
    btnMenuLang: document.getElementById('btnMenuLang'),

    garageModal: document.getElementById('garageModal'),
    garageCoins: document.getElementById('garageCoins'),
    garageSelectedName: document.getElementById('garageSelectedName'),
    garagePreviewCanvas: document.getElementById('garagePreviewCanvas'),
    garagePreviewTitle: document.getElementById('garagePreviewTitle'),
    garagePreviewSpec: document.getElementById('garagePreviewSpec'),
    garageCarGrid: document.getElementById('garageCarGrid'),
    upgradeTitle: document.getElementById('upgradeTitle'),
    upgradeSub: document.getElementById('upgradeSub'),
    upgradeLevelBadge: document.getElementById('upgradeLevelBadge'),
    btnUpgradeEngine: document.getElementById('btnUpgradeEngine'),
    upgradeEngineCost: document.getElementById('upgradeEngineCost'),
    btnUpgradeHandling: document.getElementById('btnUpgradeHandling'),
    upgradeHandlingCost: document.getElementById('upgradeHandlingCost'),
    btnUpgradeMagnet: document.getElementById('btnUpgradeMagnet'),
    upgradeMagnetCost: document.getElementById('upgradeMagnetCost'),
    btnGarageAction: document.getElementById('btnGarageAction'),
    btnCloseGarage: document.getElementById('btnCloseGarage'),

    mapsModal: document.getElementById('mapsModal'),
    mapsCoins: document.getElementById('mapsCoins'),
    mapsSelectedName: document.getElementById('mapsSelectedName'),
    mapPreviewCanvas: document.getElementById('mapPreviewCanvas'),
    mapPreviewTitle: document.getElementById('mapPreviewTitle'),
    mapPreviewLight: document.getElementById('mapPreviewLight'),
    mapsGrid: document.getElementById('mapsGrid'),
    mapsThemeSelector: document.getElementById('mapsThemeSelector'),
    btnMapAction: document.getElementById('btnMapAction'),
    btnCloseMaps: document.getElementById('btnCloseMaps'),

    questsModal: document.getElementById('questsModal'),
    questsCoins: document.getElementById('questsCoins'),
    questsProgressSummary: document.getElementById('questsProgressSummary'),
    questsList: document.getElementById('questsList'),
    btnCloseQuests: document.getElementById('btnCloseQuests'),

    pauseModal: document.getElementById('pauseModal'),
    pauseThemeSelector: document.getElementById('pauseThemeSelector'),
    btnResume: document.getElementById('btnResume'),
    btnPauseMenu: document.getElementById('btnPauseMenu'),

    gameOverModal: document.getElementById('gameOverModal'),
    gameOverTitle: document.getElementById('gameOverTitle'),
    gameOverSubtitle: document.getElementById('gameOverSubtitle'),
    endScore: document.getElementById('endScore'),
    endBest: document.getElementById('endBest'),
    endCoins: document.getElementById('endCoins'),
    endNearMiss: document.getElementById('endNearMiss'),
    btnRestart: document.getElementById('btnRestart'),
    btnShareResult: document.getElementById('btnShareResult'),
    btnEndMenu: document.getElementById('btnEndMenu')
  };

  const ctx = dom.canvas.getContext('2d');

  const AudioClass = window.TurboSoftAudioEngine;
  const audio = AudioClass
    ? new AudioClass(save, state, updateSoundButtons)
    : {
        muted: Boolean(save.muted),
        toggleMute() { this.muted = !this.muted; save.muted = this.muted; updateSoundButtons(); },
        syncMusicState() {},
        playLaneShift() {},
        playCoin() {},
        playPowerup() {},
        playNearMiss() {},
        playTurbo() {},
        playShieldBreak() {},
        playCrash() {}
      };


  const I18N = {
    ru: {
      badge: '⚡ 2D Аркадный Раннер',
      title: 'Турбо Полоса',
      subtitle: 'Лавируй между встречными машинами, лови монеты, обгоняй вплотную и запускай турбо-овердрайв.',
      bankPrefix: 'Банк монет:',
      recordPrefix: 'Рекорд: ',
      totalBank: 'Общий банк',
      bestScore: 'Рекорд очков',
      langLabel: 'Язык / Language',
      langBtn: '🇬🇧 English',
      langHud: 'EN',
      modeLabel: 'Режим заезда',
      modeEndless: 'Поток',
      modeFuel: 'Топливо',
      timeLabel: 'Время суток',
      themeAuto: '🌗 Авто',
      themeDay: '☀️ День',
      themeSunset: '🌅 Закат',
      themeNight: '🌃 Ночь',
      garage: '🏎️ ГАРАЖ',
      maps: '🗺️ КАРТЫ',
      quests: '🎯 ЗАДАНИЯ',
      garageBadge: '🏎️ Гараж',
      garageTitle: 'Выбор автомобиля',
      garageSub: 'У каждой модели свой силуэт кузова, детали и характер управления.',
      mapsBadge: '🗺️ Карты и трассы',
      mapsTitle: 'Выбор трассы и света',
      mapsSub: 'Каждая трасса меняет окружение и звучание спокойной музыки.',
      questsBadgeTitle: '🎯 Контракты и задания',
      questsTitle: 'Задания и награды',
      questsSub: 'Выполняй контракты, чтобы получать монеты. Награды сбалансированы так, чтобы прокачка всех машин и трасс занимала время.',
      back: 'НАЗАД',
      start: 'ПОЕХАЛИ',
      left: '◀ ВЛЕВО',
      right: 'ВПРАВО ▶',
      hudScore: 'Очки',
      pauseBadge: '⏸ Пауза',
      pauseTitle: 'Заезд приостановлен',
      pauseSub: 'Можно сменить время суток, перейти в меню/гараж или продолжить заезд.',
      resume: 'ПРОДОЛЖИТЬ',
      menu: 'МЕНЮ',
      endBadge: '🏁 Заезд завершён',
      endScore: 'Очки за заезд',
      endBest: 'Лучший результат',
      endCoins: 'Собрано монет',
      endNear: 'Обгоны вплотную',
      restart: 'ЕЩЁ ЗАЕЗД',
      toMenu: 'В МЕНЮ',
      crashDefault: 'Столкновение!',
      noFuel: 'Закончился бензин!',
      crashBlockade: 'Авария на полосе!',
      roadwork: 'Дорожные работы!',
      toastFuel: 'Режим: Топливо (канистры)',
      toastEndless: 'Режим: Поток',
      toastLang: 'Язык: Русский',
      toastBought: (name) => `Куплено: ${name}`,
      toastMapUnlocked: (name) => `Открыта трасса: ${name}`,
      toastQuestClaimed: (reward, title) => `+${reward} 🪙 за «${title}»`,
      toastCopied: 'Результат скопирован',
      share: 'ПОДЕЛИТЬСЯ',
      rewardAd: '+150 🪙 Реклама',
      controlsHint: 'Управление: свайп влево/вправо, тап по краям экрана или кнопки внизу; на ПК — ← / → или A / D, Пробел — турбо, P — пауза.',
      levelPrefix: 'Ур.',
      shieldPopShort: '🛡️ ЩИТ',
      magnetPopShort: '🧲 МАГНИТ',
      doublePopShort: '✨ ×2 МОНЕТЫ',
      shareText: (score, coins, best) => `Турбо Полоса: ${score} очков, ${coins} монет, рекорд ${best}!`,
      inRun: 'В заезде',
      bought: 'Куплено',
      selectCar: 'ВЫБРАТЬ АВТО',
      selectedCar: 'ВЫБРАНО В ЗАЕЗД',
      buyFor: 'КУПИТЬ ЗА',
      openFor: 'ОТКРЫТЬ ЗА',
      selectMap: 'ВЫБРАТЬ ТРАССУ',
      selectedMap: 'ТРАССА ВЫБРАНА',
      openMap: 'Открыта',
      activeMap: 'Активна',
      trackPrefix: 'Трасса',
      carPrefix: 'Авто',
      lightingPrefix: 'Освещение',
      upgradesTitle: 'Улучшения',
      upgradesSubBuy: 'Купите авто, чтобы прокачивать его',
      upgradesSubOk: 'Прокачивайте узлы для скорости и магнита',
      locked: 'Закрыто',
      engine: '⚙️ Двигатель',
      handling: '🛞 Подвеска',
      magnet: '🧲 Сборщик',
      speedShort: 'Скор.',
      steerShort: 'Руль',
      magnetShort: 'Магнит',
      shieldBuff: '🛡️ Щит',
      turboBuff: '⚡ Турбо',
      overtake: 'ОБГОН',
      dodge: 'УВОРОТ',
      bypass: 'ОБЪЕЗД',
      smash: 'СНОС',
      breach: 'ПРОРЫВ',
      milestone: 'РУБЕЖ',
      turboPop: '⚡ ТУРБО!',
      shieldPop: 'ЩИТ СПАС!',
      crashSign: 'АВАРИЯ',
      roadworkSign: 'РЕМОНТ',
      endSubCoins: (n) => `В банк добавлено ${n} 🪙. Отличный заезд!`,
      endSubZero: 'Попробуй ловить монеты и обгонять вплотную для бонусов.',
      claimed: 'Получено',
      claim: 'Забрать',
      inProgress: 'В процессе',
      doneTag: '✓ Завершено',
      readyTag: '★ Готово',
      claimedSummary: (c, t) => `Выполнено: ${c}/${t}`,
      readySummary: (r, c, t) => `К получению: ${r} · Готово: ${c}/${t}`,
      cars: {
        apex: { badge: 'Старт', desc: 'Сбалансированный фастбэк с точным откликом на узких полосах.' },
        valkyrie: { badge: 'Дрифт', desc: 'Лёгкая тарга с цепкой подвеской и быстрой сменой полос.' },
        titan: { badge: 'Мощь', desc: 'Тяжёлый маслкар с повышенным бонусом монет за рискованные обгоны.' },
        phantom: { badge: 'Турбо', desc: 'Гиперкар с острым рулём и максимальным множителем наград.' }
      },
      maps: {
        winter: { name: 'Зимний экспресс', desc: 'Снежные обочины, гирлянды и морозный асфальт.' },
        highway: { name: 'Солнечное шоссе', desc: 'Зелёные откосы, тёплый свет и быстрый поток.' },
        canyon: { name: 'Красный каньон', desc: 'Скалы, кактусы и закатные блики.' },
        coast: { name: 'Прибрежный бриз', desc: 'Пальмы, набережная и волны у дороги.' },
        neocity: { name: 'Неоновый город', desc: 'Световые разметки и ночной ритм мегаполиса.' }
      },
      quests: {
        q_runs_1: { title: 'Первый старт', desc: 'Проведи 8 заездов на трассе' },
        q_runs_2: { title: 'Завсегдатай потока', desc: 'Проведи 30 заездов на трассе' },
        q_coins_1: { title: 'Мелкая выручка', desc: 'Накопи 450 монет за всё время' },
        q_coins_2: { title: 'Капитал гонщика', desc: 'Накопи 2 500 монет за всё время' },
        q_coins_3: { title: 'Магнат трассы', desc: 'Накопи 9 000 монет за всё время' },
        q_near_1: { title: 'Снайпер потока', desc: 'Соверши 35 обгонов вплотную' },
        q_near_2: { title: 'Призрак полосы', desc: 'Соверши 140 обгонов вплотную' },
        q_turbo_1: { title: 'Второе дыхание', desc: 'Включи турбо 12 раз' },
        q_score_1: { title: 'Красная зона', desc: 'Набери 4 500 очков за один заезд' },
        q_score_2: { title: 'Рекордсмен шоссе', desc: 'Набери 12 000 очков за один заезд' },
        q_cars_2: { title: 'Свой гараж', desc: 'Собери 3 автомобиля в коллекции' },
        q_maps_3: { title: 'Картограф', desc: 'Открой 4 трассы' },
        q_upg_6: { title: 'Тюнинг-цех', desc: 'Установи 12 улучшений на авто' }
      }
    },
    en: {
      badge: '⚡ 2D Arcade Runner',
      title: 'Turbo Lane',
      subtitle: 'Weave through oncoming traffic, grab coins, pull close overtakes, and unleash turbo overdrive.',
      bankPrefix: 'Coin Bank: ',
      recordPrefix: 'Best: ',
      totalBank: 'Total Bank',
      bestScore: 'Best Score',
      langLabel: 'Language / Язык',
      langBtn: '🇷🇺 Русский',
      langHud: 'RU',
      modeLabel: 'Drive Mode',
      modeEndless: 'Traffic',
      modeFuel: 'Fuel',
      timeLabel: 'Time of Day',
      themeAuto: '🌗 Auto',
      themeDay: '☀️ Day',
      themeSunset: '🌅 Sunset',
      themeNight: '🌃 Night',
      garage: '🏎️ GARAGE',
      maps: '🗺️ MAPS',
      quests: '🎯 QUESTS',
      garageBadge: '🏎️ Garage',
      garageTitle: 'Select Vehicle',
      garageSub: 'Each model has its own silhouette, details, and handling feel.',
      mapsBadge: '🗺️ Maps & Tracks',
      mapsTitle: 'Select Track & Lighting',
      mapsSub: 'Each track changes the scenery and calm soundtrack.',
      questsBadgeTitle: '🎯 Contracts & Quests',
      questsTitle: 'Quests & Rewards',
      questsSub: 'Complete contracts to earn coins and unlock every car and track.',
      back: 'BACK',
      start: 'DRIVE',
      left: '◀ LEFT',
      right: 'RIGHT ▶',
      hudScore: 'Score',
      pauseBadge: '⏸ Paused',
      pauseTitle: 'Run Paused',
      pauseSub: 'Switch time of day, open menu/garage, or resume the run.',
      resume: 'RESUME',
      menu: 'MENU',
      endBadge: '🏁 Run Complete',
      endScore: 'Run Score',
      endBest: 'Best Result',
      endCoins: 'Coins Collected',
      endNear: 'Close Overtakes',
      restart: 'RUN AGAIN',
      toMenu: 'MAIN MENU',
      crashDefault: 'Crash!',
      noFuel: 'Out of fuel!',
      crashBlockade: 'Lane crash!',
      roadwork: 'Roadwork!',
      toastFuel: 'Mode: Fuel (cans)',
      toastEndless: 'Mode: Traffic',
      toastLang: 'Language: English',
      toastBought: (name) => `Purchased: ${name}`,
      toastMapUnlocked: (name) => `Track unlocked: ${name}`,
      toastQuestClaimed: (reward, title) => `+${reward} 🪙 for “${title}”`,
      toastCopied: 'Result copied',
      share: 'SHARE',
      rewardAd: '+150 🪙 Ad',
      controlsHint: 'Controls: swipe left/right, tap screen edges or bottom buttons; PC — ← / → or A / D, Space — turbo, P — pause.',
      levelPrefix: 'Lv.',
      shieldPopShort: '🛡️ SHIELD',
      magnetPopShort: '🧲 MAGNET',
      doublePopShort: '✨ ×2 COINS',
      shareText: (score, coins, best) => `Turbo Lane: ${score} pts, ${coins} coins, best ${best}!`,
      inRun: 'Active',
      bought: 'Owned',
      selectCar: 'SELECT CAR',
      selectedCar: 'SELECTED',
      buyFor: 'BUY FOR',
      openFor: 'UNLOCK FOR',
      selectMap: 'SELECT TRACK',
      selectedMap: 'TRACK SELECTED',
      openMap: 'Unlocked',
      activeMap: 'Active',
      trackPrefix: 'Track',
      carPrefix: 'Cars',
      lightingPrefix: 'Lighting',
      upgradesTitle: 'Upgrades',
      upgradesSubBuy: 'Buy this car to unlock upgrades',
      upgradesSubOk: 'Upgrade systems for speed and magnet range',
      locked: 'Locked',
      engine: '⚙️ Engine',
      handling: '🛞 Handling',
      magnet: '🧲 Magnet',
      speedShort: 'Spd',
      steerShort: 'Steer',
      magnetShort: 'Magnet',
      shieldBuff: '🛡️ Shield',
      turboBuff: '⚡ Turbo',
      overtake: 'OVERTAKE',
      dodge: 'DODGE',
      bypass: 'BYPASS',
      smash: 'SMASH',
      breach: 'BREACH',
      milestone: 'MILESTONE',
      turboPop: '⚡ TURBO!',
      shieldPop: 'SHIELD SAVED!',
      crashSign: 'CRASH',
      roadworkSign: 'WORK',
      endSubCoins: (n) => `Added ${n} 🪙 to your bank. Great run!`,
      endSubZero: 'Grab coins and pull close overtakes for bonus points.',
      claimed: 'Claimed',
      claim: 'Claim',
      inProgress: 'In progress',
      doneTag: '✓ Done',
      readyTag: '★ Ready',
      claimedSummary: (c, t) => `Completed: ${c}/${t}`,
      readySummary: (r, c, t) => `Claimable: ${r} · Done: ${c}/${t}`,
      cars: {
        apex: { badge: 'Starter', desc: 'Balanced fastback with crisp response in tight lanes.' },
        valkyrie: { badge: 'Drift', desc: 'Light targa with grippy suspension and snappy lane shifts.' },
        titan: { badge: 'Power', desc: 'Heavy muscle car with extra coin bonus on risky passes.' },
        phantom: { badge: 'Turbo', desc: 'Hypercar with razor steering and top reward multiplier.' }
      },
      maps: {
        winter: { name: 'Winter Express', desc: 'Snowy shoulders, string lights, and frosty asphalt.' },
        highway: { name: 'Sunny Highway', desc: 'Green embankments, warm sun, and brisk traffic.' },
        canyon: { name: 'Red Canyon', desc: 'Canyons, cacti, and sunset glare.' },
        coast: { name: 'Coastal Breeze', desc: 'Palms, boardwalk, and rolling waves.' },
        neocity: { name: 'Neon City', desc: 'Glowing lane markers and night city pulse.' }
      },
      quests: {
        q_runs_1: { title: 'First Launch', desc: 'Complete 8 runs on the track' },
        q_runs_2: { title: 'Traffic Regular', desc: 'Complete 30 runs on the track' },
        q_coins_1: { title: 'Small Change', desc: 'Earn 450 coins in total' },
        q_coins_2: { title: 'Racer Bankroll', desc: 'Earn 2,500 coins in total' },
        q_coins_3: { title: 'Track Tycoon', desc: 'Earn 9,000 coins in total' },
        q_near_1: { title: 'Traffic Sniper', desc: 'Pull 35 close overtakes' },
        q_near_2: { title: 'Lane Ghost', desc: 'Pull 140 close overtakes' },
        q_turbo_1: { title: 'Second Wind', desc: 'Activate turbo 12 times' },
        q_score_1: { title: 'Redline', desc: 'Score 4,500 points in a single run' },
        q_score_2: { title: 'Highway Legend', desc: 'Score 12,000 points in a single run' },
        q_cars_2: { title: 'Own Garage', desc: 'Collect 3 vehicles' },
        q_maps_3: { title: 'Cartographer', desc: 'Unlock 4 tracks' },
        q_upg_6: { title: 'Tuning Shop', desc: 'Install 12 car upgrades' }
      }
    }
  };

  function t(key) {
    const lang = save.lang === 'en' ? 'en' : 'ru';
    return (I18N[lang] && I18N[lang][key]) || I18N.ru[key] || key;
  }

  function getMapName(mapObj) {
    if (!mapObj) return '';
    const lang = save.lang === 'en' ? 'en' : 'ru';
    const loc = I18N[lang] && I18N[lang].maps && I18N[lang].maps[mapObj.id];
    return (loc && loc.name) || mapObj.name;
  }

  function getMapDesc(mapObj) {
    if (!mapObj) return '';
    const lang = save.lang === 'en' ? 'en' : 'ru';
    const loc = I18N[lang] && I18N[lang].maps && I18N[lang].maps[mapObj.id];
    return (loc && loc.desc) || mapObj.desc;
  }

  function getCarBadge(carObj) {
    if (!carObj) return '';
    const lang = save.lang === 'en' ? 'en' : 'ru';
    const loc = I18N[lang] && I18N[lang].cars && I18N[lang].cars[carObj.id];
    return (loc && loc.badge) || carObj.badge;
  }

  function getCarDesc(carObj) {
    if (!carObj) return '';
    const lang = save.lang === 'en' ? 'en' : 'ru';
    const loc = I18N[lang] && I18N[lang].cars && I18N[lang].cars[carObj.id];
    return (loc && loc.desc) || carObj.desc;
  }

  function getQuestInfo(q) {
    const lang = save.lang === 'en' ? 'en' : 'ru';
    const loc = I18N[lang] && I18N[lang].quests && I18N[lang].quests[q.id];
    return {
      title: (loc && loc.title) || q.title,
      desc: (loc && loc.desc) || q.desc
    };
  }

  function toggleLanguage() {
    save.lang = save.lang === 'en' ? 'ru' : 'en';
    persistSave();
    syncMenuUI();
    if (state.activeSubModal === 'garage') renderGarageModal();
    if (state.activeSubModal === 'maps') renderMapsModal();
    if (state.activeSubModal === 'quests') renderQuestsModal();
    if (state.phase === 'playing') updateHud();
    showToast(t('toastLang'));
  }

  function applyLanguageUI() {
    const lang = save.lang === 'en' ? 'en' : 'ru';
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (k === 'maps' || k === 'quests') return;
      const val = t(k);
      if (typeof val === 'string') el.textContent = val;
    });
    const mapsSpan = dom.btnOpenMaps ? dom.btnOpenMaps.querySelector('[data-i18n="maps"]') : null;
    if (mapsSpan) mapsSpan.textContent = save.lang === 'en' ? '🗺️ MAPS' : '🗺️ КАРТЫ';
    const questsSpan = dom.btnOpenQuests ? dom.btnOpenQuests.querySelector('[data-i18n="quests"]') : null;
    if (questsSpan) questsSpan.textContent = save.lang === 'en' ? '🎯 QUESTS' : '🎯 ЗАДАНИЯ';
    const setText = (sel, txt) => {
      const el = document.querySelector(sel);
      if (el) el.textContent = txt;
    };
    setText('#startModal .title-badge', t('badge'));
    setText('#startModal .modal-title', t('title'));
    setText('#startModal .modal-subtitle', t('subtitle'));
    const statLabels = document.querySelectorAll('#startModal .stat-box .k');
    if (statLabels[0]) statLabels[0].textContent = t('totalBank');
    if (statLabels[1]) statLabels[1].textContent = t('bestScore');
    setText('#hudTop .hud-pill .label', t('hudScore'));
    setText('#btnLeft', t('left'));
    setText('#btnRight', t('right'));
    setText('#btnStart', t('start'));
    setText('#pauseModal .modal-title', t('pauseTitle'));
    setText('#pauseModal .modal-subtitle', t('pauseSub'));
    setText('#btnResume', t('resume'));
    setText('#btnPauseMenu', t('menu'));
    setText('#gameOverModal .title-badge', t('endBadge'));
    const endLabels = document.querySelectorAll('#gameOverModal .stat-box .k');
    if (endLabels[0]) endLabels[0].textContent = t('endScore');
    if (endLabels[1]) endLabels[1].textContent = t('endBest');
    if (endLabels[2]) endLabels[2].textContent = t('endCoins');
    if (endLabels[3]) endLabels[3].textContent = t('endNear');
    setText('#btnRestart', t('restart'));
    setText('#btnEndMenu', t('toMenu'));

    const modeChips = dom.menuModeSelector ? dom.menuModeSelector.querySelectorAll('.mode-chip') : [];
    modeChips.forEach((btn) => {
      const lbl = btn.querySelector('.mode-chip-label');
      if (!lbl) return;
      lbl.textContent = btn.dataset.mode === 'fuel' ? t('modeFuel') : t('modeEndless');
    });

    if (dom.btnMenuLang) dom.btnMenuLang.textContent = t('langBtn');
    if (dom.btnHudLang) dom.btnHudLang.textContent = t('langHud');

    const upgLabels = document.querySelectorAll('#garageUpgradeBox .upgrade-btn > span');
    if (upgLabels[0]) upgLabels[0].textContent = t('engine');
    if (upgLabels[1]) upgLabels[1].textContent = t('handling');
    if (upgLabels[2]) upgLabels[2].textContent = t('magnet');

    document.title = save.lang === 'en' ? 'Turbo Lane — 2D Arcade Racer' : 'Турбо Полоса — Мобильная 2D Гонка';
    const menuBankEl = document.getElementById('menuBankLabel');
    if (menuBankEl) menuBankEl.textContent = t('bankPrefix');
    const garageBankEl = document.getElementById('garageBankLabel');
    if (garageBankEl) garageBankEl.textContent = save.lang === 'en' ? 'Balance:' : 'Баланс:';
    const mapsBankEl = document.getElementById('mapsBankLabel');
    if (mapsBankEl) mapsBankEl.textContent = save.lang === 'en' ? 'Balance:' : 'Баланс:';
    const questsBankEl = document.getElementById('questsBankLabel');
    if (questsBankEl) questsBankEl.textContent = save.lang === 'en' ? 'Bank:' : 'Банк:';
    if (dom.btnCloseGarage) dom.btnCloseGarage.textContent = t('back');
    if (dom.btnCloseMaps) dom.btnCloseMaps.textContent = t('back');
    if (dom.btnCloseQuests) dom.btnCloseQuests.textContent = t('back');
    if (dom.btnShareResult) dom.btnShareResult.textContent = t('share');
    if (typeof window.__turboSyncAdLang === 'function') window.__turboSyncAdLang();
    if (dom.btnHudSound) {
      const sTitle = save.lang === 'en' ? 'Sound & Music (M)' : 'Звук и музыка (M)';
      dom.btnHudSound.title = sTitle;
      dom.btnHudSound.setAttribute('aria-label', sTitle);
    }
    if (dom.btnHudPause) {
      const pTitle = save.lang === 'en' ? 'Pause (P)' : 'Пауза (P)';
      dom.btnHudPause.title = pTitle;
      dom.btnHudPause.setAttribute('aria-label', pTitle);
    }
    if (dom.btnTurboSide) {
      const tTitle = save.lang === 'en' ? 'Activate Turbo' : 'Активировать турбо';
      dom.btnTurboSide.setAttribute('aria-label', tTitle);
    }
  }

  window.__turboGrantAdCoins = function(amount) {
    const add = Math.max(0, Number(amount) || 0);
    if (add <= 0) return;
    save.coins += add;
    save.totalCoinsEarned += add;
    persistSave();
    syncMenuUI();
    showToast(save.lang === 'en' ? `+${add} 🪙 ad bonus!` : `+${add} 🪙 за рекламу!`);
  };
  window.__turboIsEn = function() {
    return save.lang === 'en';
  };
  window.__turboGoToMenu = function() {
    if (typeof setPhase === 'function') setPhase('menu');
  };

  function updateSoundButtons() {
    if (!dom.btnHudSound) return;
    dom.btnHudSound.textContent = audio.muted ? '🔇' : '🔊';
    dom.btnHudSound.classList.toggle('muted', audio.muted);
  }

  function showToast(text) {
    let el = document.getElementById('questToast');
    if (!el && dom.deviceFrame) {
      el = document.createElement('div');
      el.id = 'questToast';
      el.className = 'quest-toast';
      dom.deviceFrame.appendChild(el);
    }
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 2200);
  }

  function getActiveMap() {
    return MAPS[save.selectedMap] || MAPS[DEFAULT_MAP_ID] || Object.values(MAPS)[0] || {
      id: 'winter',
      name: 'Зимний экспресс',
      scenery: 'winter',
      grassA: '#d8e8f2',
      grassB: '#c2d9e8',
      roadTop: '#2c384a',
      roadBot: '#192230',
      curbA: '#94a3b8',
      curbB: '#f1f5f9',
      line: 'rgba(241, 245, 249, 0.48)',
      edge: 'rgba(226, 232, 240, 0.65)',
      lighting: {
        day: { skyTop: '#5b9bd5', skyBot: '#e3f2fd', tint: 'rgba(224,242,254,0.06)', glow: 'rgba(254,240,138,0.55)', ambient: 0.0 },
        sunset: { skyTop: '#4a3568', skyBot: '#f3a683', tint: 'rgba(244,114,182,0.18)', glow: 'rgba(253,224,71,0.85)', ambient: 0.22 },
        night: { skyTop: '#081326', skyBot: '#172c4d', tint: 'rgba(8,22,48,0.50)', glow: 'rgba(254,240,138,0.95)', ambient: 0.56 }
      }
    };
  }

  function getEffectiveLightingId() {
    if (save.themeMode !== 'auto') return save.themeMode;
    const cycle = (state.time % 90) / 90;
    if (cycle < 0.45) return 'day';
    if (cycle < 0.68) return 'sunset';
    return 'night';
  }

  function getCarUpgrades(carId) {
    const u = save.upgrades && save.upgrades[carId];
    return {
      engine: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u && u.engine) || 0)),
      handling: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u && u.handling) || 0)),
      magnet: Math.max(0, Math.min(UPGRADE_MAX_LEVEL, Number(u && u.magnet) || 0))
    };
  }

  function getUpgradeCost(stat, level) {
    const base = UPGRADE_BASE_COST[stat] || 300;
    return Math.round(base * (1 + level * 0.85));
  }

  function getTotalUpgradesCount() {
    let total = 0;
    for (const id of CAR_ORDER) {
      const u = getCarUpgrades(id);
      total += u.engine + u.handling + u.magnet;
    }
    return total;
  }

  function getQuestStatValue(stat) {
    switch (stat) {
      case 'runs': return save.totalRuns;
      case 'coinsTotal': return save.totalCoinsEarned;
      case 'nearMissTotal': return save.totalNearMiss;
      case 'turbosTotal': return save.totalTurbos;
      case 'bestScore': return save.bestScore;
      case 'carsOwned': return save.ownedCars.length;
      case 'mapsOwned': return save.ownedMaps.length;
      case 'upgradesTotal': return getTotalUpgradesCount();
      default: return 0;
    }
  }

  function getQuestCounts() {
    let claimable = 0;
    let claimed = 0;
    for (const q of QUEST_DEFS) {
      const isClaimed = save.claimedQuests.includes(q.id);
      if (isClaimed) {
        claimed += 1;
      } else if (getQuestStatValue(q.stat) >= q.target) {
        claimable += 1;
      }
    }
    return { claimable, claimed, total: QUEST_DEFS.length };
  }

  function resizeCanvas() {
    const frame = dom.deviceFrame || dom.canvas.parentElement;
    const rect = frame ? frame.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    state.width = Math.max(300, Math.round(rect.width));
    state.height = Math.max(460, Math.round(rect.height));
    state.dpr = Math.min(2, window.devicePixelRatio || 1);

    dom.canvas.width = Math.round(state.width * state.dpr);
    dom.canvas.height = Math.round(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    const margin = Math.max(24, Math.min(54, state.width * 0.085));
    state.roadLeft = margin;
    state.roadRight = state.width - margin;
    state.roadWidth = state.roadRight - state.roadLeft;
    state.laneWidth = state.roadWidth / LANE_COUNT;

    state.player.w = Math.max(36, Math.min(50, state.laneWidth * 0.62));
    state.player.h = Math.round(state.player.w * 1.84);
    state.player.y = state.height - Math.max(142, state.player.h + 74);
    state.player.x = getLaneCenter(state.player.lane);

    initAmbientParticles();
  }

  function getLaneCenter(lane) {
    const clamped = Math.max(0, Math.min(LANE_COUNT - 1, lane));
    return state.roadLeft + (clamped + 0.5) * state.laneWidth;
  }

  function initAmbientParticles() {
    const count = 26;
    state.ambient = [];
    for (let i = 0; i < count; i += 1) {
      state.ambient.push({
        x: Math.random() * state.width,
        y: Math.random() * state.height,
        r: 1.4 + Math.random() * 2.4,
        speed: 24 + Math.random() * 48,
        drift: (Math.random() - 0.5) * 20,
        alpha: 0.35 + Math.random() * 0.55
      });
    }
  }

  function resetRun() {
    finishingRun = false;
    const car = CARS[save.selectedCar] || CARS.apex;
    const upg = getCarUpgrades(car.id);

    state.score = 0;
    state.runCoins = 0;
    state.nearMissCount = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.turboCharge = 0;
    state.turboActive = 0;
    state.shield = false;
    state.magnetTimer = 0;
    state.doubleTimer = 0;
    state.shakeTimer = 0;
    state.shakeIntensity = 0;
    state.flashAlpha = 0;
    state.hitstopTimer = 0;
    state.fuel = 100;
    state.maxFuel = 100;
    state.crashReason = t('crashDefault');

    state.baseSpeed = 345 * car.wheelBaseSpeed * (1 + upg.engine * 0.055);
    state.speed = state.baseSpeed;

    state.player.lane = 1;
    state.player.x = getLaneCenter(1);
    state.player.vx = 0;
    state.player.tilt = 0;
    state.player.pitch = 0;
    state.player.skidTimer = 0;
    state.player.invuln = 0.8;

    state.traffic = [];
    state.obstacles = [];
    state.wrecks = [];
    state.fuelCans = [];
    state.skidMarks = [];
    state.coinsList = [];
    state.powerups = [];
    state.particles = [];
    state.popups = [];

    state.spawnTrafficTimer = 0.35;
    state.spawnObstacleTimer = 4.5;
    state.spawnFuelTimer = 2.6;
    state.spawnCoinTimer = 0.55;
    state.spawnPowerupTimer = 5.5;
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    if (nextPhase === 'playing') {
      state.activeSubModal = null;
      closeAllModals();
    } else if (nextPhase === 'paused') {
      closeAllModals();
      if (dom.pauseModal) dom.pauseModal.classList.add('open');
    } else if (nextPhase === 'gameover') {
      closeAllModals();
      state.speed = 0;
      state.shakeTimer = 0;
      state.shakeIntensity = 0;
      state.flashAlpha = 0;
      document.querySelectorAll('.overlay-backdrop').forEach((el) => {
        if (el.id !== 'gameOverModal') el.classList.remove('open');
      });
      const goEl = dom.gameOverModal || document.getElementById('gameOverModal');
      if (goEl) {
        goEl.classList.add('open');
        goEl.style.display = 'flex';
        goEl.style.opacity = '1';
        goEl.style.pointerEvents = 'auto';
        goEl.style.zIndex = '90';
      }
    } else if (nextPhase === 'menu') {
      state.activeSubModal = null;
      closeAllModals();
      if (dom.startModal) dom.startModal.classList.add('open');
      syncMenuUI();
    }
    syncThemeChips();
    audio.syncMusicState();
  }

  function closeAllModals() {
    for (const m of [
      dom.startModal,
      dom.garageModal,
      dom.mapsModal,
      dom.questsModal,
      dom.pauseModal,
      dom.gameOverModal
    ]) {
      if (m) m.classList.remove('open');
    }
  }

  function openSubModal(name) {
    state.activeSubModal = name;
    closeAllModals();
    if (name === 'garage' && dom.garageModal) {
      state.garagePreviewCar = save.selectedCar;
      dom.garageModal.classList.add('open');
      renderGarageModal();
    } else if (name === 'maps' && dom.mapsModal) {
      state.mapPreviewId = save.selectedMap;
      dom.mapsModal.classList.add('open');
      renderMapsModal();
    } else if (name === 'quests' && dom.questsModal) {
      dom.questsModal.classList.add('open');
      renderQuestsModal();
    }
    syncThemeChips();
    audio.syncMusicState();
  }

  function closeSubModal() {
    state.activeSubModal = null;
    setPhase('menu');
  }

  function startRun() {
    if (dom.gameOverModal) {
      dom.gameOverModal.classList.remove('open');
      dom.gameOverModal.style.display = '';
      dom.gameOverModal.style.opacity = '';
      dom.gameOverModal.style.pointerEvents = '';
      dom.gameOverModal.style.zIndex = '';
    }
    save.totalRuns += 1;
    persistSave();
    resetRun();
    setPhase('playing');
    updateHud();
  }

  function triggerTurbo() {
    if (state.phase !== 'playing') return;
    if (state.turboCharge < 100 || state.turboActive > 0) return;
    const curCar = CARS[save.selectedCar] || CARS.apex;
    const curUpg = getCarUpgrades(curCar.id);
    state.turboCharge = 0;
    state.turboActive = 4.2 + curUpg.engine * 0.55;
    state.player.invuln = Math.max(state.player.invuln, state.turboActive + 0.25);
    save.totalTurbos += 1;
    persistSave();
    audio.playTurbo();
    spawnPopup(state.player.x, state.player.y - 44, t('turboPop'), '#fde047');
    state.shakeTimer = 0.25;
    state.shakeIntensity = 6;
  }

  function shiftLane(delta) {
    if (state.phase !== 'playing') return;
    const next = Math.max(0, Math.min(LANE_COUNT - 1, state.player.lane + delta));
    if (next !== state.player.lane) {
      state.player.lane = next;
      audio.playLaneShift();
    }
  }

  function spawnTraffic() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = getLaneCenter(lane);
    const totalWeight = TRAFFIC_PALETTE.reduce((acc, item) => acc + (item.weight || 1), 0);
    let pick = Math.random() * totalWeight;
    let pal = TRAFFIC_PALETTE[0];
    for (const item of TRAFFIC_PALETTE) {
      pick -= (item.weight || 1);
      if (pick <= 0) {
        pal = item;
        break;
      }
    }
    const sizeMap = {
      truck: [1.14, 1.56],
      bus: [1.16, 1.62],
      ambulance: [1.08, 1.32],
      suv: [1.06, 1.12],
      van: [1.05, 1.18],
      police: [1.0, 1.02],
      taxi: [0.99, 1.0],
      coupe: [0.97, 0.96],
      hatch: [0.96, 0.92],
      sedan: [0.98, 1.0]
    };
    const [wMult, hMult] = sizeMap[pal.kind] || [0.98, 0.98];
    const w = state.player.w * wMult;
    const h = state.player.h * hMult;

    const tooClose = state.traffic.some((t) => t.lane === lane && t.y < h + 130);
    if (tooClose) return;

    const timeFactor = Math.min(0.65, state.time / 110);
    const difficulty = Math.min(1.95, 1 + state.score / 2600 + timeFactor);
    const relSpeed = (120 + Math.random() * 105) * difficulty;

    state.traffic.push({
      lane,
      x,
      y: -h - 20,
      w,
      h,
      speed: relSpeed,
      color: pal.body,
      roof: pal.roof,
      kind: pal.kind,
      passed: false,
      dodged: false,
      startLane: lane,
      changedLaneNear: false,
      wasAheadOfTraffic: false,
      wasBehindTraffic: false,
      hadParallelContact: false
    });
  }

  function spawnObstacle() {
    if (state.score < 250) return;
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = getLaneCenter(lane);
    const w = state.laneWidth * 0.84;
    const h = Math.max(46, Math.round(state.player.h * 0.62));

    const blockedByTraffic = state.traffic.some((t) => Math.abs(t.lane - lane) <= 0 && t.y < h + 170);
    const blockedByObs = state.obstacles.some((o) => o.y < h + 260);
    if (blockedByTraffic || blockedByObs) return;

    const kind = Math.random() < 0.62 ? 'crash_blockade' : 'roadwork';
    state.obstacles.push({
      lane,
      x,
      y: -h - 30,
      w,
      h,
      kind,
      passed: false,
      beaconPhase: Math.random() * Math.PI * 2
    });
  }

  function spawnWreck(x, y, w, h, color, isObstacle = false) {
    const ang = (Math.random() - 0.5) * 0.9;
    const vx = (Math.random() - 0.5) * 290;
    const vy = -120 - Math.random() * 140;
    state.wrecks.push({
      x,
      y,
      w: w * 0.88,
      h: h * 0.78,
      vx,
      vy,
      ang,
      vAng: (Math.random() - 0.5) * 10.5,
      color: color || '#f97316',
      isObstacle,
      life: 1.05,
      maxLife: 1.05
    });
  }

  function spawnFuelCan() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = getLaneCenter(lane);
    const tooClose = state.traffic.some((t) => t.lane === lane && t.y < 110) ||
                     state.obstacles.some((o) => o.lane === lane && o.y < 110);
    if (tooClose) return;
    state.fuelCans.push({
      lane,
      x,
      y: -44,
      r: 17,
      amount: 32,
      bob: Math.random() * Math.PI * 2
    });
  }

  function spawnCoinPattern() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = getLaneCenter(lane);
    const count = Math.random() < 0.35 ? 3 : 1;
    for (let i = 0; i < count; i += 1) {
      state.coinsList.push({
        x,
        y: -36 - i * 44,
        r: 13,
        value: 1,
        bob: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnPowerup() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    const x = getLaneCenter(lane);
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    state.powerups.push({
      lane,
      x,
      y: -40,
      r: 18,
      type,
      bob: 0
    });
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2.5 + Math.random() * 3.5,
        color
      });
    }
  }

  function spawnPopup(x, y, text, color = '#ffffff') {
    state.popups.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }

  let finishingRun = false;
  function finishRun() {
    if (finishingRun && state.phase === 'gameover') {
      const go = document.getElementById('gameOverModal');
      if (go && !go.classList.contains('open')) {
        go.classList.add('open');
        go.style.display = 'flex';
        go.style.opacity = '1';
        go.style.pointerEvents = 'auto';
        go.style.zIndex = '999';
      }
      return;
    }
    finishingRun = true;
    state.phase = 'gameover';
    state.speed = 0;
    state.hitstopTimer = 0;
    state.shake = 0;
    state.keys.left = false;
    state.keys.right = false;
    state.touchSteer.left = false;
    state.touchSteer.right = false;
    state.pointerSwipe.active = false;
    try {
      const finalScore = Math.floor(state.score);
      const finalCoins = Math.floor(state.runCoins);

      save.coins += finalCoins;
      save.totalCoinsEarned += finalCoins;
      save.totalNearMiss += state.nearMissCount;
      if (save.gameMode === 'fuel') {
        if (finalScore > save.bestFuelScore) save.bestFuelScore = finalScore;
      } else if (finalScore > save.bestScore) {
        save.bestScore = finalScore;
      }
      persistSave();

      if (dom.gameOverTitle) dom.gameOverTitle.textContent = state.crashReason || t('crashDefault');
      if (dom.gameOverSubtitle) {
        dom.gameOverSubtitle.textContent = finalCoins > 0
          ? t('endSubCoins')(finalCoins)
          : t('endSubZero');
      }
      if (dom.endScore) dom.endScore.textContent = String(finalScore);
      const activeBest = save.gameMode === 'fuel' ? save.bestFuelScore : save.bestScore;
      if (dom.endBest) dom.endBest.textContent = String(activeBest);
      if (dom.endCoins) dom.endCoins.textContent = String(finalCoins);
      if (dom.endNearMiss) dom.endNearMiss.textContent = String(state.nearMissCount);

      if (typeof closeAllModals === 'function') closeAllModals();
      document.querySelectorAll('.overlay-backdrop.open').forEach((el) => el.classList.remove('open'));
      document.querySelectorAll('.overlay-backdrop').forEach((el) => {
        if (el.id !== 'gameOverModal') el.classList.remove('open');
      });
      const goEl = dom.gameOverModal || document.getElementById('gameOverModal');
      if (goEl) {
        goEl.classList.add('open');
        goEl.style.display = 'flex';
        goEl.style.opacity = '1';
        goEl.style.pointerEvents = 'auto';
        goEl.style.zIndex = '90';
      }
      if (typeof syncThemeChips === 'function') syncThemeChips();
      if (audio && typeof audio.syncMusicState === 'function') audio.syncMusicState();
      if (typeof updateHud === 'function') updateHud();
    } catch (_err) {
      document.querySelectorAll('.overlay-backdrop').forEach((el) => {
        if (el.id !== 'gameOverModal') el.classList.remove('open');
      });
      const goEl = dom.gameOverModal || document.getElementById('gameOverModal');
      if (goEl) {
        goEl.classList.add('open');
        goEl.style.display = 'flex';
        goEl.style.opacity = '1';
        goEl.style.pointerEvents = 'auto';
        goEl.style.zIndex = '90';
      }
    }
  }

  function updatePlaying(dt) {
    const car = CARS[save.selectedCar] || CARS.apex;
    const upg = getCarUpgrades(car.id);

    const steerLeft = state.keys.left || state.touchSteer.left;
    const steerRight = state.keys.right || state.touchSteer.right;
    if (steerLeft && !steerRight) {
      state.player.lane = Math.max(0, state.player.lane - 1);
      state.keys.left = false;
      state.touchSteer.left = false;
      audio.playLaneShift();
    } else if (steerRight && !steerLeft) {
      state.player.lane = Math.min(LANE_COUNT - 1, state.player.lane + 1);
      state.keys.right = false;
      state.touchSteer.right = false;
      audio.playLaneShift();
    }

    const targetX = getLaneCenter(state.player.lane);
    const stiffness = 160 + car.handling * 85 + upg.handling * 52;
    const damping = 18 + car.handling * 4.5 + upg.handling * 1.4;
    const displacement = targetX - state.player.x;
    const ax = displacement * stiffness - state.player.vx * damping;
    state.player.vx += ax * dt;
    state.player.x += state.player.vx * dt;

    const targetTilt = Math.max(-0.24, Math.min(0.24, state.player.vx * 0.00046));
    state.player.tilt += (targetTilt - state.player.tilt) * Math.min(1, dt * 18);

    const targetPitch = state.turboActive > 0 ? -0.055 : (Math.abs(displacement) > 10 ? 0.025 : 0);
    state.player.pitch += (targetPitch - state.player.pitch) * Math.min(1, dt * 10);

    if (Math.abs(state.player.vx) > 175 || state.turboActive > 0) {
      state.player.skidTimer -= dt;
      if (state.player.skidTimer <= 0) {
        state.player.skidTimer = 0.032;
        state.skidMarks.push({
          x: state.player.x,
          y: state.player.y + state.player.h * 0.34,
          w: state.player.w * 0.76,
          alpha: state.turboActive > 0 ? 0.22 : 0.32
        });
        if (state.skidMarks.length > 90) state.skidMarks.shift();
      }
    }

    if (state.player.invuln > 0) state.player.invuln = Math.max(0, state.player.invuln - dt);
    if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
    if (state.doubleTimer > 0) state.doubleTimer = Math.max(0, state.doubleTimer - dt);
    if (state.turboActive > 0) state.turboActive = Math.max(0, state.turboActive - dt);

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    if (save.gameMode === 'fuel') {
      const drainRate = state.turboActive > 0 ? 8.6 : 6.1;
      state.fuel = Math.max(0, state.fuel - drainRate * dt);
      if (state.fuel <= 0) {
        audio.playCrash();
        state.crashReason = t('noFuel');
        finishRun();
        return;
      }
    }

    const turboMult = state.turboActive > 0 ? 1.55 : 1.0;
    const ramp = Math.min(240, state.score * 0.045);
    state.speed = (state.baseSpeed + ramp) * turboMult;
    state.roadScroll = (state.roadScroll + state.speed * dt) % 120;

    const prevMilestone = Math.floor(state.score / 1800);
    state.score += state.speed * dt * 0.085 * state.combo * (state.turboActive > 0 ? 1.4 : 1.0);
    const nextMilestone = Math.floor(state.score / 1800);
    if (nextMilestone > prevMilestone && nextMilestone >= 1) {
      const bonusCoins = (nextMilestone % 2 === 0) ? 2 : 1;
      state.runCoins += bonusCoins;
      spawnPopup(state.player.x, state.player.y - 60, `${t('milestone')} +${bonusCoins} 🪙`, '#fde047');
    }
    state.turboCharge = Math.min(100, state.turboCharge + dt * (state.turboActive > 0 ? 0 : (5.2 + upg.engine * 1.45)));

    state.spawnTrafficTimer -= dt;
    if (state.spawnTrafficTimer <= 0) {
      const densityRamp = Math.min(1.0, state.time / 75);
      spawnTraffic();
      if (densityRamp > 0.55 && Math.random() < (densityRamp - 0.55) * 0.55) {
        spawnTraffic();
      }
      const minGap = Math.max(0.24, 0.92 - state.score / 4200 - densityRamp * 0.34);
      state.spawnTrafficTimer = minGap + Math.random() * Math.max(0.14, 0.42 - densityRamp * 0.22);
    }

    state.spawnCoinTimer -= dt;
    if (state.spawnCoinTimer <= 0) {
      spawnCoinPattern();
      state.spawnCoinTimer = 3.1 + Math.random() * 2.1;
    }

    state.spawnPowerupTimer -= dt;
    if (state.spawnPowerupTimer <= 0) {
      spawnPowerup();
      state.spawnPowerupTimer = 9 + Math.random() * 6;
    }

    state.spawnObstacleTimer -= dt;
    if (state.spawnObstacleTimer <= 0) {
      spawnObstacle();
      state.spawnObstacleTimer = 6.8 + Math.random() * 5.2;
    }

    if (save.gameMode === 'fuel') {
      state.spawnFuelTimer -= dt;
      if (state.spawnFuelTimer <= 0) {
        spawnFuelCan();
        state.spawnFuelTimer = (state.fuel < 38 ? 2.4 : 4.2) + Math.random() * 1.8;
      }
    }

    const px = state.player.x;
    const py = state.player.y;
    const pw = state.player.w * 0.76;
    const ph = state.player.h * 0.82;

    for (let i = state.skidMarks.length - 1; i >= 0; i -= 1) {
      const s = state.skidMarks[i];
      s.y += state.speed * dt;
      s.alpha -= dt * 0.36;
      if (s.alpha <= 0 || s.y > state.height + 60) {
        state.skidMarks.splice(i, 1);
      }
    }

    for (let i = state.traffic.length - 1; i >= 0; i -= 1) {
      const tr = state.traffic[i];
      tr.y += (state.speed - tr.speed * 0.42) * dt;

      const dy = tr.y - py; // >0: traffic behind player; <0: traffic ahead of player
      const dx = Math.abs(tr.x - px);
      const sameLaneTight = tr.lane === state.player.lane && dx < state.laneWidth * 0.58;
      const tightSideGap = dx < (tr.w + state.player.w) * 0.62;
      const verticalOverlap = Math.abs(dy) < (tr.h + state.player.h) * 0.54;

      if ((sameLaneTight || tightSideGap) && verticalOverlap) {
        tr.hadParallelContact = true;
        if (state.player.lane !== tr.startLane) {
          tr.changedLaneNear = true;
        }
      }

      if (sameLaneTight) {
        if (dy < -(tr.h + state.player.h) * 0.55) {
          tr.wasBehindTraffic = true; // player was behind traffic (traffic ahead)
        }
        if (dy > (tr.h + state.player.h) * 0.55) {
          tr.wasAheadOfTraffic = true; // player was ahead of traffic (traffic behind)
        }
      }

      // Count ONLY tight overtakes in the same lane (or cutting right across tight gap), never casual passes on another lane
      if (!tr.dodged) {
        const passedInFrontTight = tr.wasBehindTraffic && sameLaneTight && dy > (tr.h + state.player.h) * 0.52;
        const dodgedRearTight = tr.wasAheadOfTraffic && sameLaneTight && tr.changedLaneNear && dy < -(tr.h + state.player.h) * 0.52;
        if (passedInFrontTight || dodgedRearTight) {
          tr.dodged = true;
          tr.passed = true;
          state.nearMissCount += 1;
          state.combo = Math.min(6, state.combo + 1);
          state.comboTimer = 3.2;
          state.turboCharge = Math.min(100, state.turboCharge + 14);
          state.score += 45 * state.combo;
          audio.playNearMiss();
          const label = dodgedRearTight ? `${t('dodge')} ×${state.combo}` : `${t('overtake')} ×${state.combo}`;
          spawnPopup(px, py - 38, label, '#67e8f9');
        }
      }

      if (state.phase !== 'playing') break;
      const hit = Math.abs(tr.x - px) < (tr.w * 0.90 + pw) * 0.5 &&
                  Math.abs(tr.y - py) < (tr.h * 0.90 + ph) * 0.5;
            if (hit) {
        if (state.turboActive > 0) {
          state.shakeTimer = Math.max(state.shakeTimer, 0.22);
          state.shakeIntensity = Math.max(state.shakeIntensity, 6.5);
          state.hitstopTimer = 0.035;
          state.score += 120 * state.combo;
          state.runCoins += (state.doubleTimer > 0 ? 2 : 1);
          audio.playShieldBreak();
          spawnWreck(tr.x, tr.y, tr.w, tr.h, tr.color, false);
          spawnParticles(tr.x, tr.y, '#38bdf8', 22);
          spawnPopup(tr.x, tr.y - 26, `${t('smash')} ×${state.combo}`, '#38bdf8');
          state.traffic.splice(i, 1);
          continue;
        }
        if (state.shield) {
          state.shield = false;
          state.player.invuln = 1.4;
          audio.playShieldBreak();
          spawnParticles(tr.x, tr.y, '#67e8f9', 18);
          spawnPopup(px, py - 42, t('shieldPop'), '#67e8f9');
          state.traffic.splice(i, 1);
          continue;
        }
        try { audio.playCrash(); } catch (_e) {}
        spawnParticles(px, py, '#fb7185', 26);
        state.crashReason = t('crashDefault');
        state.phase = 'gameover';
        state.speed = 0;
        finishRun();
        const go = document.getElementById('gameOverModal');
        if (go) {
          go.classList.add('open');
          go.style.display = 'flex';
          go.style.opacity = '1';
          go.style.pointerEvents = 'auto';
          go.style.zIndex = '999';
        }
        return;
      }

      if (tr.y > state.height + 160) {
        state.traffic.splice(i, 1);
      }
    }

    const magnetRadius = 38 + upg.magnet * 22 + (state.magnetTimer > 0 ? 68 : 0);
    for (let i = state.coinsList.length - 1; i >= 0; i -= 1) {
      const c = state.coinsList[i];
      c.y += state.speed * dt;
      c.bob += dt * 6;

      const dist = Math.hypot(px - c.x, py - c.y);
      if (dist < magnetRadius) {
        const pull = Math.min(1, dt * 11);
        c.x += (px - c.x) * pull;
        c.y += (py - c.y) * pull;
      }

      if (dist < c.r + state.player.w * 0.55) {
        const comboBonus = state.combo >= 4 ? 1.2 : 1.0;
        const mult = car.coinMult * comboBonus * (state.doubleTimer > 0 ? 2 : 1);
        const raw = c.value * mult;
        const gained = raw >= 1 ? Math.floor(raw) : (Math.random() < raw ? 1 : 0);
        if (gained > 0) {
          state.runCoins += gained;
        }
        state.turboCharge = Math.min(100, state.turboCharge + 5.5);
        state.score += 25 * state.combo;
        audio.playCoin(state.combo);
        spawnParticles(c.x, c.y, '#fbbf24', 8);
        spawnPopup(c.x, c.y - 14, `+${gained} 🪙`, '#fde047');
        state.coinsList.splice(i, 1);
        continue;
      }

      if (c.y > state.height + 80) {
        state.coinsList.splice(i, 1);
      }
    }

    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const p = state.powerups[i];
      p.y += state.speed * dt;
      p.bob += dt * 4;

      const dist = Math.hypot(px - p.x, py - p.y);
      if (dist < p.r + state.player.w * 0.6) {
        audio.playPowerup();
        if (p.type === 'shield') {
          state.shield = true;
          spawnPopup(p.x, p.y - 24, t('shieldPopShort'), '#67e8f9');
        } else if (p.type === 'magnet') {
          state.magnetTimer = 9.0;
          spawnPopup(p.x, p.y - 24, t('magnetPopShort'), '#fda4af');
        } else {
          state.doubleTimer = 9.0;
          spawnPopup(p.x, p.y - 24, t('doublePopShort'), '#fde047');
        }
        spawnParticles(p.x, p.y, '#22d3ee', 12);
        state.powerups.splice(i, 1);
        continue;
      }

      if (p.y > state.height + 80) {
        state.powerups.splice(i, 1);
      }
    }

    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const obs = state.obstacles[i];
      obs.y += state.speed * dt;
      obs.beaconPhase += dt * 11;

      if (!obs.passed && obs.y - obs.h * 0.5 > py + ph * 0.5) {
        obs.passed = true;
        if (obs.lane === state.player.lane) {
          state.nearMissCount += 1;
          state.combo = Math.min(6, state.combo + 1);
          state.comboTimer = 3.2;
          state.turboCharge = Math.min(100, state.turboCharge + 16);
          state.score += 65 * state.combo;
          audio.playNearMiss();
          spawnPopup(px, py - 42, `${t('bypass')} ×${state.combo}`, '#fde047');
        }
      }

      if (state.phase !== 'playing') break;
      const hitObs = Math.abs(obs.x - px) < (obs.w * 0.86 + pw) * 0.5 &&
                     Math.abs(obs.y - py) < (obs.h * 0.78 + ph) * 0.5;
      if (hitObs) {
        if (state.turboActive > 0) {
          state.shakeTimer = Math.max(state.shakeTimer, 0.24);
          state.shakeIntensity = Math.max(state.shakeIntensity, 7);
          state.hitstopTimer = 0.035;
          state.score += 140 * state.combo;
          audio.playShieldBreak();
          spawnWreck(obs.x, obs.y, obs.w, obs.h, obs.kind === 'crash_blockade' ? '#ef4444' : '#f59e0b', true);
          spawnParticles(obs.x, obs.y, '#fde047', 22);
          spawnPopup(obs.x, obs.y - 26, `${t('breach')} ×${state.combo}`, '#fde047');
          state.obstacles.splice(i, 1);
          continue;
        }
        if (state.player.invuln > 0.45) continue;
        if (state.shield) {
          state.shield = false;
          state.player.invuln = 1.4;
          state.shakeTimer = 0.28;
          state.shakeIntensity = 7;
          audio.playShieldBreak();
          spawnParticles(obs.x, obs.y, '#67e8f9', 20);
          spawnPopup(px, py - 42, t('shieldPop'), '#67e8f9');
          state.obstacles.splice(i, 1);
          continue;
        }
        audio.playCrash();
        spawnParticles(px, py, '#f97316', 28);
        state.crashReason = obs.kind === 'crash_blockade' ? t('crashBlockade') : t('roadwork');
        finishRun();
        return;
      }

      if (obs.y > state.height + 140) {
        state.obstacles.splice(i, 1);
      }
    }

    for (let i = state.fuelCans.length - 1; i >= 0; i -= 1) {
      const fc = state.fuelCans[i];
      fc.y += state.speed * dt;
      fc.bob += dt * 5;
      const dist = Math.hypot(px - fc.x, py - fc.y);
      if (dist < fc.r + state.player.w * 0.62) {
        state.fuel = Math.min(state.maxFuel, state.fuel + fc.amount);
        state.score += 60 * state.combo;
        audio.playPowerup();
        spawnParticles(fc.x, fc.y, '#4ade80', 14);
        spawnPopup(fc.x, fc.y - 24, `⛽ +${fc.amount}%`, '#4ade80');
        state.fuelCans.splice(i, 1);
        continue;
      }
      if (fc.y > state.height + 80) {
        state.fuelCans.splice(i, 1);
      }
    }

    for (let i = state.wrecks.length - 1; i >= 0; i -= 1) {
      const wr = state.wrecks[i];
      wr.x += wr.vx * dt;
      wr.y += (wr.vy + state.speed * 0.52) * dt;
      wr.vx *= Math.pow(0.18, dt);
      wr.vy *= Math.pow(0.25, dt);
      wr.ang += wr.vAng * dt;
      wr.life -= dt;
      if (wr.life <= 0 || wr.y > state.height + 180) {
        state.wrecks.splice(i, 1);
      }
    }
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pop = state.popups[i];
      pop.y -= 42 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }
    if (state.phase === 'playing' && state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.6);

    const map = getActiveMap();
    const isSnow = map.scenery === 'winter';
    for (const a of state.ambient) {
      a.y += (a.speed + (state.phase === 'playing' ? state.speed * 0.12 : 0)) * dt;
      a.x += Math.sin(state.time * 1.4 + a.y * 0.02) * a.drift * dt;
      if (a.y > state.height + 10) {
        a.y = -10;
        a.x = Math.random() * state.width;
      }
      if (!isSnow && a.x < -10) a.x = state.width + 10;
      if (!isSnow && a.x > state.width + 10) a.x = -10;
    }
  }

  function drawRoundedRect(c, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  function drawCarSprite(c, cx, cy, w, h, car, tilt = 0, lightingId = 'day', turboActive = 0, pitch = 0) {
    c.save();
    c.translate(cx, cy);
    c.rotate(tilt);
    const scaleY = 1 + pitch;
    c.scale(1, scaleY);

    // 1. Multi-layered 2.5D contact shadow
    c.fillStyle = 'rgba(15, 23, 42, 0.16)';
    drawRoundedRect(c, -w * 0.56 + 6, -h * 0.45 + 11, w * 1.12, h * 0.98, 17);
    c.fill();
    c.fillStyle = 'rgba(15, 23, 42, 0.38)';
    drawRoundedRect(c, -w * 0.49 + 3, -h * 0.45 + 6, w * 0.98, h * 0.95, 15);
    c.fill();

    // 2. Turbo exhaust flame & volumetric headlight cones
    if (turboActive > 0) {
      for (const side of [-1, 1]) {
        const ex = side * w * 0.22;
        const flameLen = h * (0.34 + Math.sin(state.time * 48 + side) * 0.09);
        const fGrad = c.createLinearGradient(ex, h * 0.48, ex, h * 0.48 + flameLen);
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.35, '#38bdf8');
        fGrad.addColorStop(1, 'rgba(56,189,248,0)');
        c.fillStyle = fGrad;
        c.beginPath();
        c.moveTo(ex - w * 0.09, h * 0.48);
        c.lineTo(ex + w * 0.09, h * 0.48);
        c.lineTo(ex, h * 0.48 + flameLen);
        c.closePath();
        c.fill();
      }
    }

    if (lightingId === 'night' || lightingId === 'sunset' || turboActive > 0) {
      const len = lightingId === 'night' ? h * 1.35 : h * 0.72;
      const a = lightingId === 'night' ? 0.25 : 0.12;
      for (const side of [-1, 1]) {
        const hx = side * w * 0.26;
        const cone = c.createLinearGradient(hx, -h * 0.48, hx, -h * 0.48 - len);
        cone.addColorStop(0, `rgba(254, 249, 195, ${a})`);
        cone.addColorStop(1, 'rgba(254, 249, 195, 0)');
        c.fillStyle = cone;
        c.beginPath();
        c.moveTo(hx - w * 0.1, -h * 0.48);
        c.lineTo(hx + w * 0.1, -h * 0.48);
        c.lineTo(hx + w * 0.44, -h * 0.48 - len);
        c.lineTo(hx - w * 0.44, -h * 0.48 - len);
        c.closePath();
        c.fill();
      }
    }

    // Underglow / tuning aura based on turbo & lighting
    if (turboActive > 0 || lightingId === 'night') {
      c.save();
      const glowColor = turboActive > 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(167, 139, 250, 0.16)';
      c.fillStyle = glowColor;
      drawRoundedRect(c, -w * 0.62, -h * 0.48, w * 1.24, h * 1.02, 22);
      c.fill();
      c.restore();
    }

    // 3. Chassis base & flared wheel arches
    const sil = car.silhouette || 'fastback';
    const flare = sil === 'muscle' ? 1.04 : (sil === 'hyper' ? 1.06 : 1.0);
    c.fillStyle = '#090d16';
    drawRoundedRect(c, -w * 0.5 * flare, -h * 0.44, w * flare, h * 0.94, 15);
    c.fill();

    // 4. Sculpted body shell with 3D cross-lighting
    const bodyGrad = c.createLinearGradient(-w * 0.52, -h * 0.5, w * 0.52, h * 0.5);
    bodyGrad.addColorStop(0, car.accent || '#e0f2fe');
    bodyGrad.addColorStop(0.24, car.color || '#38bdf8');
    bodyGrad.addColorStop(0.72, car.color || '#0284c7');
    bodyGrad.addColorStop(1, '#0f172a');
    c.fillStyle = bodyGrad;
    drawRoundedRect(c, -w * 0.48 * flare, -h * 0.5, w * 0.96 * flare, h * 0.96, 15);
    c.fill();

    // Rim highlight
    const bevel = c.createLinearGradient(-w * 0.48, -h * 0.5, w * 0.48, h * 0.46);
    bevel.addColorStop(0, 'rgba(255,255,255,0.68)');
    bevel.addColorStop(0.4, 'rgba(255,255,255,0.1)');
    bevel.addColorStop(1, 'rgba(15,23,42,0.35)');
    c.strokeStyle = bevel;
    c.lineWidth = 1.8;
    drawRoundedRect(c, -w * 0.47 * flare, -h * 0.49, w * 0.94 * flare, h * 0.94, 14);
    c.stroke();

    // Racing stripes tailored by silhouette
    c.fillStyle = car.stripe || '#ffffff';
    c.globalAlpha = 0.72;
    if (sil === 'muscle') {
      drawRoundedRect(c, -w * 0.22, -h * 0.46, w * 0.14, h * 0.9, 2);
      c.fill();
      drawRoundedRect(c, w * 0.08, -h * 0.46, w * 0.14, h * 0.9, 2);
      c.fill();
    } else {
      drawRoundedRect(c, -w * 0.07, -h * 0.46, w * 0.14, h * 0.9, 3);
      c.fill();
    }
    c.globalAlpha = 1;

    // 5. Raised 2.5D cabin + glass reflection
    const cabY = sil === 'hyper' ? -h * 0.22 : -h * 0.26;
    const cabH = sil === 'hyper' ? h * 0.46 : h * 0.54;
    c.fillStyle = 'rgba(2, 6, 23, 0.48)';
    drawRoundedRect(c, -w * 0.36, cabY + 3, w * 0.72, cabH, 9);
    c.fill();

    const glassGrad = c.createLinearGradient(-w * 0.36, cabY, w * 0.36, cabY + cabH);
    glassGrad.addColorStop(0, '#334155');
    glassGrad.addColorStop(0.35, '#0f172a');
    glassGrad.addColorStop(1, '#020617');
    c.fillStyle = glassGrad;
    drawRoundedRect(c, -w * 0.35, cabY, w * 0.7, cabH, 8);
    c.fill();

    // Diagonal reflection
    c.save();
    drawRoundedRect(c, -w * 0.35, cabY, w * 0.7, cabH, 8);
    c.clip();
    const refl = c.createLinearGradient(-w * 0.35, cabY, w * 0.3, cabY + cabH * 0.65);
    refl.addColorStop(0, 'rgba(255,255,255,0.52)');
    refl.addColorStop(0.5, 'rgba(186,230,253,0.14)');
    refl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = refl;
    c.beginPath();
    c.moveTo(-w * 0.42, cabY);
    c.lineTo(w * 0.16, cabY);
    c.lineTo(-w * 0.14, cabY + cabH * 0.72);
    c.lineTo(-w * 0.48, cabY + cabH * 0.72);
    c.closePath();
    c.fill();
    c.restore();

    // Roof shell (open/targa vs full roof)
    if (sil !== 'targa') {
      const roofGrad = c.createLinearGradient(-w * 0.27, cabY + h * 0.14, w * 0.27, cabY + h * 0.38);
      roofGrad.addColorStop(0, car.accent || '#bae6fd');
      roofGrad.addColorStop(0.35, car.color || '#38bdf8');
      roofGrad.addColorStop(1, '#0369a1');
      c.fillStyle = roofGrad;
      drawRoundedRect(c, -w * 0.27, cabY + h * 0.15, w * 0.54, h * 0.22, 6);
      c.fill();
    }

    // 6. Aero wing / spoiler on hyper & fastback
    const wingW = sil === 'hyper' ? w * 1.04 : w * 0.88;
    c.fillStyle = 'rgba(2, 6, 23, 0.5)';
    drawRoundedRect(c, -wingW * 0.5, h * 0.38, wingW, h * 0.1, 4);
    c.fill();
    c.fillStyle = sil === 'hyper' ? (car.stripe || '#22d3ee') : (car.color || '#0284c7');
    drawRoundedRect(c, -wingW * 0.48, h * 0.36, wingW * 0.96, h * 0.065, 3);
    c.fill();

    // 7. Lamps
    c.fillStyle = '#fef9c3';
    drawRoundedRect(c, -w * 0.37, -h * 0.49, w * 0.2, 5.5, 2.5);
    c.fill();
    drawRoundedRect(c, w * 0.17, -h * 0.49, w * 0.2, 5.5, 2.5);
    c.fill();

    c.fillStyle = lightingId === 'night' ? '#ff3b5c' : '#fb7185';
    drawRoundedRect(c, -w * 0.37, h * 0.42, w * 0.2, 4.5, 2);
    c.fill();
    drawRoundedRect(c, w * 0.17, h * 0.42, w * 0.2, 4.5, 2);
    c.fill();

    c.restore();
  }

  function drawRoadObstacle(c, obs) {
    c.save();
    c.translate(obs.x, obs.y);

    // Ground shadow
    c.fillStyle = 'rgba(2, 6, 23, 0.42)';
    drawRoundedRect(c, -obs.w * 0.52 + 3, -obs.h * 0.42 + 7, obs.w * 1.04, obs.h * 0.92, 10);
    c.fill();

    // Hazard glow aura on asphalt
    const pulse = 0.5 + 0.5 * Math.sin(obs.beaconPhase);
    const glowGrad = c.createRadialGradient(0, 0, 6, 0, 0, obs.w * 0.72);
    glowGrad.addColorStop(0, obs.kind === 'crash_blockade' ? `rgba(239, 68, 68, ${0.24 + pulse * 0.22})` : `rgba(245, 158, 11, ${0.2 + pulse * 0.2})`);
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = glowGrad;
    c.beginPath();
    c.arc(0, 0, obs.w * 0.72, 0, Math.PI * 2);
    c.fill();

    // Chevron barrier frame
    const bw = obs.w * 0.96;
    const bh = obs.h * 0.56;
    const by = -bh * 0.5;
    c.fillStyle = '#0f172a';
    drawRoundedRect(c, -bw * 0.5, by, bw, bh, 7);
    c.fill();

    // Diagonal hazard stripes
    c.save();
    drawRoundedRect(c, -bw * 0.47, by + 2, bw * 0.94, bh - 4, 6);
    c.clip();
    const stripeColor = obs.kind === 'crash_blockade' ? '#ef4444' : '#f59e0b';
    for (let sx = -bw; sx < bw * 1.5; sx += 16) {
      c.fillStyle = stripeColor;
      c.beginPath();
      c.moveTo(sx, by + bh);
      c.lineTo(sx + 8, by);
      c.lineTo(sx + 16, by);
      c.lineTo(sx + 8, by + bh);
      c.closePath();
      c.fill();
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.moveTo(sx + 16, by + bh);
      c.lineTo(sx + 24, by);
      c.lineTo(sx + 32, by);
      c.lineTo(sx + 24, by + bh);
      c.closePath();
      c.fill();
    }
    c.restore();

    // Center sign pill
    c.fillStyle = '#090d16';
    drawRoundedRect(c, -bw * 0.36, -10, bw * 0.72, 20, 6);
    c.fill();
    c.strokeStyle = obs.kind === 'crash_blockade' ? '#fca5a5' : '#fde047';
    c.lineWidth = 1.4;
    drawRoundedRect(c, -bw * 0.36, -10, bw * 0.72, 20, 6);
    c.stroke();

    c.fillStyle = obs.kind === 'crash_blockade' ? '#fecaca' : '#fef08a';
    c.font = '800 9.5px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(obs.kind === 'crash_blockade' ? t('crashSign') : t('roadworkSign'), 0, 0.5);

    // Side traffic cones + blinking amber/red beacons
    for (const side of [-1, 1]) {
      const cx = side * (bw * 0.44);
      const cy = bh * 0.58;
      c.fillStyle = '#f97316';
      c.beginPath();
      c.moveTo(cx, cy - 11);
      c.lineTo(cx - 7, cy + 5);
      c.lineTo(cx + 7, cy + 5);
      c.closePath();
      c.fill();
      c.fillStyle = '#f8fafc';
      c.fillRect(cx - 4.5, cy - 3, 9, 3);

      // Flashing beacon light
      const lit = (side < 0 && pulse > 0.5) || (side > 0 && pulse <= 0.5);
      c.fillStyle = lit ? (obs.kind === 'crash_blockade' ? '#ff3b5c' : '#fde047') : 'rgba(148,163,184,0.35)';
      c.beginPath();
      c.arc(side * (bw * 0.46), by + 2, lit ? 5.2 : 3.2, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  function drawTrafficCar(c, t, lightingId = 'day') {
    c.save();
    c.translate(t.x, t.y);

    // 2.5D contact shadow
    c.fillStyle = 'rgba(15, 23, 42, 0.14)';
    drawRoundedRect(c, -t.w * 0.52 + 5, -t.h * 0.46 + 8, t.w * 1.04, t.h * 0.96, 14);
    c.fill();
    c.fillStyle = 'rgba(15, 23, 42, 0.30)';
    drawRoundedRect(c, -t.w * 0.47 + 2.5, -t.h * 0.46 + 4.5, t.w * 0.94, t.h * 0.94, 12);
    c.fill();

    const bodyColor = (t.kind === 'van' || t.kind === 'ambulance') ? '#f1f5f9' : t.color;

    // Lower chassis bevel
    c.fillStyle = '#0f172a';
    drawRoundedRect(c, -t.w * 0.48, -t.h * 0.45, t.w * 0.96, t.h * 0.95, 12);
    c.fill();

    // 3D cross-lit body
    const grad = c.createLinearGradient(-t.w * 0.5, -t.h * 0.5, t.w * 0.5, t.h * 0.5);
    grad.addColorStop(0, t.roof || '#f8fafc');
    grad.addColorStop(0.28, bodyColor);
    grad.addColorStop(0.82, bodyColor);
    grad.addColorStop(1, '#1e293b');
    c.fillStyle = grad;
    drawRoundedRect(c, -t.w * 0.47, -t.h * 0.5, t.w * 0.94, t.h * 0.96, 11);
    c.fill();

    // Top-left rim highlight
    c.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    c.lineWidth = 1.3;
    drawRoundedRect(c, -t.w * 0.46, -t.h * 0.49, t.w * 0.92, t.h * 0.94, 11);
    c.stroke();

    if (t.kind === 'truck' || t.kind === 'bus') {
      // Cab front
      c.fillStyle = t.kind === 'bus' ? '#0284c7' : '#334155';
      drawRoundedRect(c, -t.w * 0.43, t.h * 0.22, t.w * 0.86, t.h * 0.25, 6);
      c.fill();
      // Cargo / passenger roof box
      c.fillStyle = t.kind === 'bus' ? '#e0f2fe' : '#cbd5e1';
      drawRoundedRect(c, -t.w * 0.43, -t.h * 0.46, t.w * 0.86, t.h * 0.66, 6);
      c.fill();
      // Ribs / windows
      c.strokeStyle = t.kind === 'bus' ? '#0f172a' : 'rgba(15,23,42,0.28)';
      c.lineWidth = 1.4;
      for (let ry = -t.h * 0.36; ry <= t.h * 0.12; ry += t.h * 0.12) {
        c.beginPath();
        c.moveTo(-t.w * 0.38, ry);
        c.lineTo(t.w * 0.38, ry);
        c.stroke();
      }
      if (t.kind === 'truck') {
        c.fillStyle = '#ef4444';
        c.fillRect(-t.w * 0.43, -t.h * 0.08, t.w * 0.86, 6);
      }
    } else if (t.kind === 'ambulance') {
      // Red side stripe & cross
      c.fillStyle = '#ef4444';
      c.fillRect(-t.w * 0.46, -t.h * 0.08, t.w * 0.92, 8);
      c.fillRect(-4, -t.h * 0.36, 8, 22);
      c.fillRect(-11, -t.h * 0.36 + 7, 22, 8);
      // Flashing siren bar
      const flash = Math.sin(state.time * 18) > 0;
      c.fillStyle = flash ? '#ef4444' : '#38bdf8';
      drawRoundedRect(c, -t.w * 0.34, t.h * 0.25, t.w * 0.68, 8, 3);
      c.fill();
    } else if (t.kind === 'police') {
      // White doors & strobe bar
      c.fillStyle = '#f8fafc';
      drawRoundedRect(c, -t.w * 0.36, -t.h * 0.12, t.w * 0.72, t.h * 0.26, 4);
      c.fill();
      const flash = Math.sin(state.time * 20) > 0;
      c.fillStyle = flash ? '#38bdf8' : '#ef4444';
      c.fillRect(-t.w * 0.3, -t.h * 0.04, t.w * 0.3, 6);
      c.fillStyle = flash ? '#ef4444' : '#38bdf8';
      c.fillRect(0, -t.h * 0.04, t.w * 0.3, 6);
    } else if (t.kind === 'taxi') {
      // Checkered belt & roof sign
      c.fillStyle = '#0f172a';
      for (let sx = -t.w * 0.42; sx < t.w * 0.4; sx += 9) {
        c.fillRect(sx, 0, 4.5, 5);
      }
      c.fillStyle = '#fef08a';
      drawRoundedRect(c, -10, -4, 20, 8, 3);
      c.fill();
      c.fillStyle = '#0f172a';
      c.font = 'bold 6px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('TAXI', 0, 2);
    } else {
      // Raised 2.5D cabin for sedan / hatch / coupe / suv / van
      const cabY = -t.h * 0.25;
      const cabH = t.h * 0.52;
      c.fillStyle = 'rgba(2, 6, 23, 0.42)';
      drawRoundedRect(c, -t.w * 0.35, cabY + 2.5, t.w * 0.7, cabH, 8);
      c.fill();

      const glass = c.createLinearGradient(-t.w * 0.35, cabY, t.w * 0.35, cabY + cabH);
      glass.addColorStop(0, '#334155');
      glass.addColorStop(0.5, '#0f172a');
      glass.addColorStop(1, '#020617');
      c.fillStyle = glass;
      drawRoundedRect(c, -t.w * 0.34, cabY, t.w * 0.68, cabH, 7);
      c.fill();

      c.save();
      drawRoundedRect(c, -t.w * 0.34, cabY, t.w * 0.68, cabH, 7);
      c.clip();
      const glare = c.createLinearGradient(-t.w * 0.34, cabY, t.w * 0.25, cabY + cabH * 0.6);
      glare.addColorStop(0, 'rgba(255,255,255,0.42)');
      glare.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = glare;
      c.fillRect(-t.w * 0.4, cabY, t.w * 0.8, cabH * 0.65);
      c.restore();

      c.fillStyle = bodyColor;
      drawRoundedRect(c, -t.w * 0.25, cabY + t.h * 0.14, t.w * 0.5, t.h * 0.22, 5);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.34)';
      c.lineWidth = 0.9;
      drawRoundedRect(c, -t.w * 0.25, cabY + t.h * 0.14, t.w * 0.5, t.h * 0.22, 5);
      c.stroke();
    }

    // Headlights
    c.fillStyle = lightingId === 'night' ? '#fef08a' : '#fde68a';
    drawRoundedRect(c, -t.w * 0.34, t.h * 0.41, t.w * 0.19, 4.5, 2);
    c.fill();
    drawRoundedRect(c, t.w * 0.15, t.h * 0.41, t.w * 0.19, 4.5, 2);
    c.fill();

    c.restore();
  }

  function drawMapSceneryDetails(c, w, h, map, lightingId, roadLeft, roadRight, laneW, scroll, isPreview) {
    const scenery = map.scenery || map.id;
    const isNight = lightingId === 'night';
    const isSunset = lightingId === 'sunset';
    const roadWidth = roadRight - roadLeft;

    if (scenery === 'highway') {
      const stripH = isPreview ? 38 : 64;
      const off = scroll % stripH;
      for (let y = -stripH + off; y < h + stripH; y += stripH) {
        const idx = Math.floor((y - off) / stripH);
        c.fillStyle = idx % 2 === 0 ? 'rgba(132, 204, 22, 0.16)' : 'rgba(217, 119, 6, 0.14)';
        c.fillRect(0, y, Math.max(0, roadLeft - 14), stripH);
        c.fillRect(roadRight + 14, y, Math.max(0, w - roadRight - 14), stripH);

        c.strokeStyle = 'rgba(254, 240, 138, 0.12)';
        c.lineWidth = 1;
        for (let f = 1; f <= 2; f += 1) {
          const fy = y + (stripH / 3) * f;
          c.beginPath();
          c.moveTo(0, fy);
          c.lineTo(Math.max(0, roadLeft - 18), fy);
          c.moveTo(roadRight + 18, fy);
          c.lineTo(w, fy);
          c.stroke();
        }
      }
    } else if (scenery === 'coast') {
      const promW = isPreview ? 16 : 24;
      const sandW = isPreview ? 28 : 42;
      c.fillStyle = isNight ? '#334155' : '#e2e8f0';
      c.fillRect(0, 0, Math.max(0, roadLeft - 10), h);
      c.fillRect(roadRight + 10, 0, Math.max(0, w - roadRight - 10), h);

      c.fillStyle = isNight ? '#78350f' : '#e6cfa3';
      c.fillRect(0, 0, Math.max(0, roadLeft - promW), h);
      c.fillRect(roadRight + promW, 0, Math.max(0, w - roadRight - promW), h);

      if (roadLeft - sandW > 4) {
        c.fillStyle = isNight ? '#0c4a6e' : '#0284c7';
        c.fillRect(0, 0, roadLeft - sandW, h);
      }
      if (w - roadRight - sandW > 4) {
        c.fillStyle = isNight ? '#0c4a6e' : '#0284c7';
        c.fillRect(roadRight + sandW, 0, w - roadRight - sandW, h);
      }

      const waveStep = isPreview ? 28 : 44;
      const wOff = scroll % waveStep;
      c.strokeStyle = 'rgba(224, 242, 254, 0.45)';
      c.lineWidth = 1.6;
      for (let y = -waveStep + wOff; y < h + waveStep; y += waveStep) {
        const shift = Math.sin(state.time * 2.4 + y * 0.04) * 3;
        if (roadLeft - sandW > 6) {
          c.beginPath();
          c.moveTo(4 + shift, y);
          c.quadraticCurveTo(roadLeft - sandW * 0.5, y - 5, roadLeft - sandW - 2 + shift, y);
          c.stroke();
        }
        if (w - roadRight - sandW > 6) {
          c.beginPath();
          c.moveTo(roadRight + sandW + 2 + shift, y);
          c.quadraticCurveTo(roadRight + sandW * 1.4, y + 5, w - 4 + shift, y);
          c.stroke();
        }
      }
    }

    const propStep = isPreview ? 58 : 96;
    const propOffset = scroll % propStep;
    for (let y = -propStep + propOffset; y < h + propStep; y += propStep) {
      const rowIdx = Math.floor((y - propOffset) / propStep);
      for (const side of [-1, 1]) {
        const hash = Math.abs(Math.sin(rowIdx * 12.9898 + side * 78.233));
        if (hash < 0.16) continue;
        const marginSide = side < 0 ? roadLeft : (w - roadRight);
        if (marginSide < 18) continue;

        const px = side < 0
          ? roadLeft - Math.min(marginSide * 0.58, 16 + (hash * 26))
          : roadRight + Math.min(marginSide * 0.58, 16 + (hash * 26));
        const scale = isPreview ? 0.62 : 0.92;

        c.save();
        c.translate(px, y);
        c.scale(scale, scale);

        if (scenery === 'winter') {
          c.fillStyle = 'rgba(255,255,255,0.55)';
          c.beginPath();
          c.ellipse(0, 10, 12, 5, 0, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#475569';
          c.fillRect(-2, 5, 4, 7);

          c.fillStyle = '#245e4f';
          for (let tier = 0; tier < 3; tier += 1) {
            const ty = -10 + tier * 6.5;
            const tw = 7 + tier * 3.5;
            c.beginPath();
            c.moveTo(0, ty - 7);
            c.lineTo(-tw, ty + 4);
            c.lineTo(tw, ty + 4);
            c.closePath();
            c.fill();
          }
          c.fillStyle = 'rgba(255,255,255,0.82)';
          c.beginPath();
          c.moveTo(0, -17);
          c.lineTo(-4.5, -10);
          c.lineTo(4.5, -10);
          c.closePath();
          c.fill();

          const bulbAlpha = isNight ? 0.95 : (isSunset ? 0.75 : 0.45);
          const colors = ['#fb7185', '#fbbf24', '#38bdf8', '#34d399'];
          for (let b = 0; b < 4; b += 1) {
            const blink = 0.5 + 0.5 * Math.sin(state.time * 5 + rowIdx + b);
            c.fillStyle = colors[(rowIdx + b) % colors.length];
            c.globalAlpha = bulbAlpha * (0.35 + 0.65 * blink);
            c.beginPath();
            c.arc((b % 2 === 0 ? -1 : 1) * (3 + b * 1.2), -11 + b * 4.5, 2.1, 0, Math.PI * 2);
            c.fill();
          }
          c.globalAlpha = 1;
        } else if (scenery === 'highway') {
          if (hash > 0.72) {
            c.fillStyle = '#d97706';
            drawRoundedRect(c, -10, -6, 20, 14, 6);
            c.fill();
          } else {
            c.fillStyle = 'rgba(15,23,42,0.22)';
            c.beginPath();
            c.arc(2, 3, 10, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#15803d';
            c.beginPath();
            c.arc(0, 0, 10, 0, Math.PI * 2);
            c.fill();
            c.fillStyle = '#4ade80';
            c.beginPath();
            c.arc(-3, -3, 5, 0, Math.PI * 2);
            c.fill();
          }
        } else if (scenery === 'canyon') {
          if (hash > 0.68) {
            c.fillStyle = '#2f855a';
            drawRoundedRect(c, -3, -12, 6, 22, 3);
            c.fill();
            drawRoundedRect(c, -8, -7, 6, 4, 2);
            c.fill();
            drawRoundedRect(c, 2, -4, 6, 4, 2);
            c.fill();
          } else {
            c.fillStyle = '#7c2d12';
            drawRoundedRect(c, -12, -14, 24, 28, 5);
            c.fill();
            c.fillStyle = '#c2410c';
            c.fillRect(-10, -8, 20, 5);
            c.fillStyle = '#fdba74';
            c.globalAlpha = 0.35;
            c.fillRect(-10, 2, 20, 4);
            c.globalAlpha = 1;
          }
        } else if (scenery === 'coast') {
          c.fillStyle = '#166534';
          for (let p = 0; p < 5; p += 1) {
            const ang = (p / 5) * Math.PI * 2 + state.time * 0.4;
            c.beginPath();
            c.ellipse(Math.cos(ang) * 5, Math.sin(ang) * 5, 7, 3, ang, 0, Math.PI * 2);
            c.fill();
          }
        } else if (scenery === 'neocity') {
          const bh = 38 + (hash * 24);
          const bw = Math.min(26, marginSide * 0.65);
          c.fillStyle = '#0f172a';
          drawRoundedRect(c, -bw * 0.5, -bh * 0.5, bw, bh, 4);
          c.fill();

          const winColor = (rowIdx + (side > 0 ? 1 : 0)) % 2 === 0 ? '#22d3ee' : '#f472b6';
          c.fillStyle = winColor;
          c.globalAlpha = isNight ? 0.85 : 0.42;
          for (let wy = -bh * 0.35; wy < bh * 0.35; wy += 9) {
            c.fillRect(-bw * 0.28, wy, 4, 4);
            c.fillRect(bw * 0.08, wy, 4, 4);
          }
          c.globalAlpha = 1;
        }
        c.restore();
      }
    }

    const isNeon = scenery === 'neocity' || scenery === 'neon' || scenery === 'cyber';
    if (isNeon) {
      c.save();
      const baseAlpha = isNight ? 0.82 : (isSunset ? 0.55 : 0.32);

      c.strokeStyle = `rgba(34, 211, 238, ${baseAlpha})`;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(roadLeft, 0);
      c.lineTo(roadLeft, h);
      c.stroke();

      c.strokeStyle = `rgba(244, 114, 182, ${baseAlpha})`;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(roadRight, 0);
      c.lineTo(roadRight, h);
      c.stroke();

      const chevStep = isPreview ? 56 : 88;
      const cOff = scroll % chevStep;
      for (let i = 0; i < LANE_COUNT; i += 1) {
        const cx = roadLeft + (i + 0.5) * laneW;
        const laneColor = i % 2 === 0 ? '34, 211, 238' : '244, 114, 182';

        const grad = c.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `rgba(${laneColor}, 0)`);
        grad.addColorStop(0.5, `rgba(${laneColor}, ${baseAlpha * 0.22})`);
        grad.addColorStop(1, `rgba(${laneColor}, 0)`);
        c.fillStyle = grad;
        c.fillRect(cx - 3, 0, 6, h);

        for (let y = -chevStep + cOff; y < h + chevStep; y += chevStep) {
          const pulse = 0.45 + 0.55 * Math.sin(state.time * 5 + i + y * 0.04);
          c.strokeStyle = `rgba(${laneColor}, ${baseAlpha * 0.55 * pulse})`;
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(cx - laneW * 0.16, y + 6);
          c.lineTo(cx, y);
          c.lineTo(cx + laneW * 0.16, y + 6);
          c.stroke();
        }
      }

      const barStep = isPreview ? 110 : 180;
      const bOff = scroll % barStep;
      for (let y = -barStep + bOff; y < h + barStep; y += barStep) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.2 + y * 0.02);
        c.fillStyle = `rgba(167, 139, 250, ${baseAlpha * 0.28 * pulse})`;
        c.fillRect(roadLeft, y, roadWidth, 3);
      }
      c.restore();
    } else if (isNight || isSunset) {
      const lampStep = isPreview ? 80 : 130;
      const lOff = scroll % lampStep;
      c.save();
      for (let y = -lampStep + lOff; y < h + lampStep; y += lampStep) {
        const alpha = isNight ? 0.22 : 0.12;
        c.fillStyle = `rgba(254, 240, 138, ${alpha})`;
        c.fillRect(roadLeft + 2, y, 10, 26);
        c.fillRect(roadRight - 12, y + 20, 10, 26);
      }
      c.restore();
    }
  }

  function drawRoadScene(c, w, h, mapId, lightingId, scroll, showEntities = true) {
    const map = MAPS[mapId] || getActiveMap();
    const light = (map.lighting && map.lighting[lightingId]) || (map.lighting && map.lighting.day) || {
      skyTop: '#5b9bd5',
      skyBot: '#e3f2fd',
      tint: 'rgba(0,0,0,0)',
      ambient: 0
    };

    const isPreview = !showEntities;
    const isSnow = map.scenery === 'winter';
    const isNeon = map.scenery === 'neocity' || map.scenery === 'neon' || map.scenery === 'cyber';
    const margin = isPreview
      ? Math.max(46, Math.min(92, w * 0.22))
      : Math.max(26, Math.min(56, w * 0.095));
    const roadLeft = margin;
    const roadRight = w - margin;
    const roadWidth = roadRight - roadLeft;
    const laneW = roadWidth / LANE_COUNT;

    const grassGrad = c.createLinearGradient(0, 0, 0, h);
    grassGrad.addColorStop(0, map.grassA || '#cbd5e1');
    grassGrad.addColorStop(1, map.grassB || '#b8c7d6');
    c.fillStyle = grassGrad;
    c.fillRect(0, 0, w, h);

    // Subtle shoulder / sidewalk strips
    const shoulderW = isPreview ? Math.min(22, margin * 0.38) : Math.min(16, margin * 0.34);
    c.fillStyle = lightingId === 'night' ? 'rgba(148,163,184,0.16)' : 'rgba(241,245,249,0.62)';
    c.fillRect(roadLeft - shoulderW, 0, shoulderW, h);
    c.fillRect(roadRight, 0, shoulderW, h);

    drawMapSceneryDetails(c, w, h, map, lightingId, roadLeft, roadRight, laneW, scroll, isPreview);

    // Asphalt road surface
    const roadGrad = c.createLinearGradient(0, 0, 0, h);
    roadGrad.addColorStop(0, map.roadTop || '#2c384a');
    roadGrad.addColorStop(1, map.roadBot || '#192230');
    c.fillStyle = roadGrad;
    c.fillRect(roadLeft, 0, roadWidth, h);

    // Alternating curbs (red/white or slate/white)
    const curbW = isPreview ? 7 : 10;
    const curbSeg = isPreview ? 28 : 44;
    const curbOff = scroll % (curbSeg * 2);
    for (let y = -curbSeg * 2 + curbOff; y < h + curbSeg * 2; y += curbSeg) {
      const idx = Math.floor((y - curbOff) / curbSeg);
      const isAlt = Math.abs(idx) % 2 === 0;
      c.fillStyle = isNeon
        ? (isAlt ? '#22d3ee' : '#f472b6')
        : (isAlt ? (map.curbA || '#ef4444') : (map.curbB || '#f8fafc'));
      c.fillRect(roadLeft - curbW * 0.6, y, curbW, curbSeg);
      c.fillRect(roadRight - curbW * 0.4, y, curbW, curbSeg);
    }

    // Solid outer edge lines
    c.strokeStyle = map.edge || 'rgba(248, 250, 252, 0.82)';
    c.lineWidth = isPreview ? 2 : 3;
    c.beginPath();
    c.moveTo(roadLeft + 2, 0);
    c.lineTo(roadLeft + 2, h);
    c.moveTo(roadRight - 2, 0);
    c.lineTo(roadRight - 2, h);
    c.stroke();

    // Dashed lane dividers
    const dashH = isPreview ? 24 : 42;
    const gapH = isPreview ? 24 : 38;
    const period = dashH + gapH;
    const dashOff = scroll % period;
    c.strokeStyle = map.line || 'rgba(248, 250, 252, 0.68)';
    c.lineWidth = isPreview ? 2 : 3;
    c.setLineDash([dashH, gapH]);
    c.lineDashOffset = -dashOff;
    for (let i = 1; i < LANE_COUNT; i += 1) {
      const lx = roadLeft + i * laneW;
      c.beginPath();
      c.moveTo(lx, 0);
      c.lineTo(lx, h);
      c.stroke();
    }
    c.setLineDash([]);

    for (const a of state.ambient) {
      if (isSnow) {
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.globalAlpha = a.alpha * (lightingId === 'night' ? 0.95 : 0.85);
        c.beginPath();
        c.arc(a.x, a.y, a.r * 1.15, 0, Math.PI * 2);
        c.fill();
      } else if (isNeon) {
        c.fillStyle = (Math.floor(a.x) % 2 === 0) ? '#22d3ee' : '#f472b6';
        c.globalAlpha = a.alpha * (lightingId === 'night' ? 0.78 : 0.45);
        c.fillRect(a.x, a.y, a.r * 1.4, a.r * 3.2);
      } else {
        c.fillStyle = 'rgba(254,243,199,0.5)';
        c.globalAlpha = a.alpha * (lightingId === 'night' ? 0.85 : 0.55);
        c.beginPath();
        c.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.globalAlpha = 1;

    if (light.tint && light.tint !== 'rgba(0,0,0,0)') {
      c.fillStyle = light.tint;
      c.fillRect(0, 0, w, h);
    }
    if (light.ambient > 0) {
      c.fillStyle = `rgba(4, 9, 20, ${light.ambient * 0.48})`;
      c.fillRect(0, 0, w, h);
    }

    // Soft studio vignette + warm/cool atmospheric bloom
    const vig = c.createRadialGradient(
      w * 0.5,
      h * 0.46,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    if (lightingId === 'sunset') {
      vig.addColorStop(0, 'rgba(255, 228, 196, 0.06)');
      vig.addColorStop(1, 'rgba(42, 18, 52, 0.34)');
    } else if (lightingId === 'night') {
      vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
      vig.addColorStop(1, 'rgba(2, 6, 23, 0.48)');
    } else {
      vig.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
      vig.addColorStop(1, 'rgba(15, 23, 42, 0.16)');
    }
    c.fillStyle = vig;
    c.fillRect(0, 0, w, h);

    if (showEntities) {
      // Skid marks
      for (const s of state.skidMarks) {
        c.fillStyle = `rgba(15, 23, 42, ${Math.max(0, s.alpha)})`;
        c.fillRect(s.x - s.w * 0.42, s.y, s.w * 0.2, 12);
        c.fillRect(s.x + s.w * 0.22, s.y, s.w * 0.2, 12);
      }

      // Coins
      for (const coin of state.coinsList) {
        const pulse = 0.85 + 0.15 * Math.sin(coin.bob);
        c.save();
        c.translate(coin.x, coin.y);
        c.fillStyle = 'rgba(251, 191, 36, 0.28)';
        c.beginPath();
        c.arc(0, 0, coin.r * 1.35, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fbbf24';
        c.beginPath();
        c.ellipse(0, 0, coin.r * pulse, coin.r, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fef08a';
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = '#92400e';
        c.font = 'bold 12px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('₽', 0, 0.5);
        c.restore();
      }

      // Powerups
      for (const p of state.powerups) {
        const bobY = Math.sin(p.bob) * 4;
        c.save();
        c.translate(p.x, p.y + bobY);
        const bg = p.type === 'shield' ? '#06b6d4' : (p.type === 'magnet' ? '#f43f5e' : '#eab308');
        const icon = p.type === 'shield' ? '🛡️' : (p.type === 'magnet' ? '🧲' : '✨');
        c.fillStyle = bg;
        c.beginPath();
        c.arc(0, 0, p.r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2.2;
        c.stroke();
        c.font = '16px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(icon, 0, 1);
        c.restore();
      }

      // Road obstacles (crash blockades & roadwork)
      for (const obs of state.obstacles) {
        drawRoadObstacle(c, obs);
      }

      // Fuel cans
      for (const fc of state.fuelCans) {
        const bobY = Math.sin(fc.bob) * 4;
        c.save();
        c.translate(fc.x, fc.y + bobY);
        c.fillStyle = 'rgba(74, 222, 128, 0.25)';
        c.beginPath();
        c.arc(0, 0, fc.r * 1.45, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#16a34a';
        drawRoundedRect(c, -12, -15, 24, 30, 5);
        c.fill();
        c.strokeStyle = '#dcfce7';
        c.lineWidth = 2;
        drawRoundedRect(c, -12, -15, 24, 30, 5);
        c.stroke();
        c.fillStyle = '#0f172a';
        c.fillRect(-5, -19, 10, 5);
        c.fillStyle = '#ffffff';
        c.font = 'bold 11px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('⛽', 0, 1);
        c.restore();
      }

      // Flying wrecks from turbo smash
      for (const wr of state.wrecks) {
        const alpha = Math.max(0, wr.life / wr.maxLife);
        c.save();
        c.globalAlpha = alpha;
        c.translate(wr.x, wr.y);
        c.rotate(wr.ang);
        c.fillStyle = '#0f172a';
        drawRoundedRect(c, -wr.w * 0.45, -wr.h * 0.45, wr.w * 0.9, wr.h * 0.9, 8);
        c.fill();
        c.fillStyle = wr.color;
        drawRoundedRect(c, -wr.w * 0.42, -wr.h * 0.42, wr.w * 0.84, wr.h * 0.84, 7);
        c.fill();
        c.strokeStyle = '#fef08a';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-wr.w * 0.25, -wr.h * 0.25);
        c.lineTo(wr.w * 0.25, wr.h * 0.25);
        c.moveTo(wr.w * 0.25, -wr.h * 0.25);
        c.lineTo(-wr.w * 0.25, wr.h * 0.25);
        c.stroke();
        c.restore();
      }

      // Traffic cars
      for (const t of state.traffic) {
        drawTrafficCar(c, t, lightingId);
      }

      // Player car
      const curCar = CARS[save.selectedCar] || CARS.apex;
      const blinkSkip = state.player.invuln > 0 && state.turboActive <= 0 && Math.floor(state.time * 18) % 2 === 0;
      if (!blinkSkip) {
        drawCarSprite(
          c,
          state.player.x,
          state.player.y,
          state.player.w,
          state.player.h,
          curCar,
          state.player.tilt,
          lightingId,
          state.turboActive,
          state.player.pitch
        );
      }

      // Magnet pull field
      if (state.magnetTimer > 0) {
        const upgMag = getCarUpgrades((CARS[save.selectedCar] || CARS.apex).id).magnet;
        const fieldR = Math.min(state.roadWidth * 0.62, 66 + upgMag * 18 + Math.sin(state.time * 6) * 5);
        const pulseA = 0.24 + 0.1 * Math.sin(state.time * 8);
        c.save();
        c.translate(state.player.x, state.player.y);
        const radGrad = c.createRadialGradient(0, 0, state.player.w * 0.4, 0, 0, fieldR);
        radGrad.addColorStop(0, 'rgba(251, 113, 133, 0.02)');
        radGrad.addColorStop(0.72, `rgba(251, 113, 133, ${pulseA * 0.55})`);
        radGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        c.fillStyle = radGrad;
        c.beginPath();
        c.arc(0, 0, fieldR, 0, Math.PI * 2);
        c.fill();

        c.setLineDash([10, 8]);
        c.lineDashOffset = -state.time * 58;
        c.strokeStyle = `rgba(253, 164, 175, ${0.55 + 0.2 * Math.sin(state.time * 7)})`;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, fieldR * 0.88, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);

        // Rotating magnet wave arcs
        for (let k = 0; k < 2; k += 1) {
          const ang = state.time * 2.6 + k * Math.PI;
          c.strokeStyle = 'rgba(253, 224, 71, 0.55)';
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(0, 0, fieldR * 0.64, ang, ang + 0.75);
          c.stroke();
        }
        c.restore();
      }

      // Shield bubble
      if (state.shield) {
        c.save();
        c.strokeStyle = 'rgba(103, 232, 249, 0.85)';
        c.fillStyle = 'rgba(34, 211, 238, 0.14)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(state.player.x, state.player.y, state.player.h * 0.62, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }

      // Particles
      for (const pt of state.particles) {
        c.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        c.fillStyle = pt.color;
        c.beginPath();
        c.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;

      // Popups
      for (const pop of state.popups) {
        c.save();
        c.globalAlpha = Math.max(0, pop.life / pop.maxLife);
        c.font = '800 14px system-ui, sans-serif';
        c.textAlign = 'center';
        c.fillStyle = 'rgba(2, 6, 23, 0.75)';
        c.fillText(pop.text, pop.x + 1, pop.y + 1);
        c.fillStyle = pop.color;
        c.fillText(pop.text, pop.x, pop.y);
        c.restore();
      }
    }

    // Dynamic speed lines during turbo
    if (showEntities && state.turboActive > 0) {
      c.save();
      c.strokeStyle = 'rgba(224, 242, 254, 0.34)';
      c.lineWidth = 2;
      for (let i = 0; i < 14; i += 1) {
        const lx = ((i * 73 + state.time * 410) % w);
        const ly = ((i * 137 + state.time * 1850) % h);
        c.beginPath();
        c.moveTo(lx, ly);
        c.lineTo(lx, ly + 46);
        c.stroke();
      }
      c.restore();
    }
  }

  function renderPreviewCanvas(canvasEl, mode) {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const w = Math.max(220, Math.round(rect.width || canvasEl.clientWidth || 320));
    const h = Math.max(110, Math.round(rect.height || canvasEl.clientHeight || 150));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvasEl.width !== Math.round(w * dpr) || canvasEl.height !== Math.round(h * dpr)) {
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
    }
    const c = canvasEl.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lightId = getEffectiveLightingId();
    const activeMapId = mode === 'map' ? (state.mapPreviewId || save.selectedMap) : save.selectedMap;
    drawRoadScene(c, w, h, activeMapId, lightId, state.time * 190, false);

    if (mode === 'map') return;

    const carId = mode === 'garage' ? (state.garagePreviewCar || save.selectedCar) : save.selectedCar;
    const car = CARS[carId] || CARS.apex;

    const margin = Math.max(42, Math.min(86, w * 0.2));
    const roadLeft = margin;
    const laneW = (w - margin * 2) / LANE_COUNT;
    const route = [0, 2, 3, 1, 0, 3, 1, 2];
    const segDur = 1.15;
    const totalT = state.time / segDur;
    const segIdx = Math.floor(totalT) % route.length;
    const nextIdx = (segIdx + 1) % route.length;
    const rawT = totalT - Math.floor(totalT);
    const ease = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
    const easeDeriv = rawT < 0.5 ? 12 * rawT * rawT : 12 * Math.pow(1 - rawT, 2);

    const fromX = roadLeft + (route[segIdx] + 0.5) * laneW;
    const toX = roadLeft + (route[nextIdx] + 0.5) * laneW;
    const carX = fromX + (toX - fromX) * ease;
    const carY = h * 0.56 + Math.sin(state.time * 2.6) * 2.2;
    const vxNorm = ((toX - fromX) * easeDeriv) / (laneW * segDur);
    const tilt = Math.max(-0.24, Math.min(0.24, vxNorm * 0.14));
    const turboGlow = (segIdx === 2 || segIdx === 5) && rawT > 0.35 ? 1 : 0;

    c.save();
    c.fillStyle = lightId === 'night' ? 'rgba(2, 6, 23, 0.44)' : 'rgba(15, 23, 42, 0.2)';
    for (let i = 1; i <= 6; i += 1) {
      const tBack = Math.max(0, totalT - i * 0.085);
      const sIdx = Math.floor(tBack) % route.length;
      const nIdx = (sIdx + 1) % route.length;
      const rT = tBack - Math.floor(tBack);
      const eB = rT < 0.5 ? 4 * rT * rT * rT : 1 - Math.pow(-2 * rT + 2, 3) / 2;
      const bx = (roadLeft + (route[sIdx] + 0.5) * laneW) + ((roadLeft + (route[nIdx] + 0.5) * laneW) - (roadLeft + (route[sIdx] + 0.5) * laneW)) * eB;
      const by = carY + i * 10;
      c.fillRect(bx - 12, by, 5, 7);
      c.fillRect(bx + 7, by, 5, 7);
    }
    c.restore();

    drawCarSprite(c, carX, carY, 38, 68, car, tilt, lightId, turboGlow, -0.02);
  }

  function updateHud() {
    if (dom.hudScore) dom.hudScore.textContent = String(Math.floor(state.score));
    if (dom.hudRunCoins) dom.hudRunCoins.textContent = String(Math.floor(state.runCoins));

    const pct = Math.max(0, Math.min(100, Math.round(state.turboCharge)));
    if (dom.turboFill) {
      dom.turboFill.style.width = `${pct}%`;
      dom.turboFill.classList.toggle('ready', pct >= 100 || state.turboActive > 0);
    }
    if (dom.turboSideLabel) {
      dom.turboSideLabel.textContent = state.turboActive > 0 ? 'ON' : `${pct}%`;
    }
    if (dom.btnTurboSide) {
      dom.btnTurboSide.classList.toggle('ready', pct >= 100 || state.turboActive > 0);
    }

    if (dom.buffsRow) {
      const chips = [];
      if (state.shield) chips.push(`<span class="buff-chip shield">${t('shieldBuff')}</span>`);
      if (state.magnetTimer > 0) chips.push(`<span class="buff-chip magnet">🧲 ${state.magnetTimer.toFixed(1)}s</span>`);
      if (state.doubleTimer > 0) chips.push(`<span class="buff-chip double">✨ ×2 ${state.doubleTimer.toFixed(1)}s</span>`);
      if (state.combo > 1) chips.push(`<span class="buff-chip combo">🔥 ×${state.combo}</span>`);
      if (save.gameMode === 'fuel') {
        const fuelPct = Math.max(0, Math.min(100, Math.round(state.fuel)));
        const lowClass = fuelPct <= 25 ? ' low' : '';
        chips.push(`<span class="buff-chip fuel${lowClass}">⛽ ${fuelPct}%</span>`);
      }
      if (state.turboActive > 0) chips.push(`<span class="buff-chip overdrive">${t('turboBuff')} ${state.turboActive.toFixed(1)}s</span>`);
      dom.buffsRow.innerHTML = chips.join('');
    }
  }

  function syncThemeChips() {
    const selectors = [dom.menuThemeSelector, dom.mapsThemeSelector, dom.pauseThemeSelector];
    for (const root of selectors) {
      if (!root) continue;
      root.querySelectorAll('.theme-chip').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.theme === save.themeMode);
      });
    }
  }

  function syncMenuUI() {
    const car = CARS[save.selectedCar] || CARS.apex;
    const map = getActiveMap();
    const lightLabel = getThemeLabel(getEffectiveLightingId());
    const qCounts = getQuestCounts();

    applyLanguageUI();
    if (dom.menuCoins) dom.menuCoins.textContent = `${save.coins} 🪙`;
    const activeBest = save.gameMode === 'fuel' ? save.bestFuelScore : save.bestScore;
    if (dom.menuBest) dom.menuBest.textContent = `${t('recordPrefix')}${activeBest}`;
    if (dom.menuTotalCoinsVal) dom.menuTotalCoinsVal.textContent = `${save.coins} 🪙`;
    if (dom.menuBestVal) dom.menuBestVal.textContent = String(activeBest);
    if (dom.menuModeSelector) {
      dom.menuModeSelector.querySelectorAll('.mode-chip').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mode === save.gameMode);
      });
    }
    if (dom.menuCarLabel) dom.menuCarLabel.textContent = car.name;
    if (dom.menuMapLabel) dom.menuMapLabel.textContent = `${t('trackPrefix')}: ${getMapName(map)} · ${lightLabel}`;
    if (dom.menuGarageCount) dom.menuGarageCount.textContent = `${t('carPrefix')}: ${save.ownedCars.length}/${CAR_ORDER.length}`;

    if (dom.questsBadge) {
      dom.questsBadge.textContent = qCounts.claimable > 0 ? `+${qCounts.claimable}` : `${qCounts.claimed}/${qCounts.total}`;
      dom.questsBadge.classList.toggle('claimable', qCounts.claimable > 0);
    }
  }

  function renderGarageModal() {
    const carId = state.garagePreviewCar || save.selectedCar;
    const car = CARS[carId] || CARS.apex;
    const owned = save.ownedCars.includes(car.id);
    const selected = save.selectedCar === car.id;
    const upg = getCarUpgrades(car.id);

    if (dom.garageCoins) dom.garageCoins.textContent = `${save.coins} 🪙`;
    if (dom.garageSelectedName) dom.garageSelectedName.textContent = `${t('inRun')}: ${(CARS[save.selectedCar] || CARS.apex).name}`;
    if (dom.garagePreviewTitle) dom.garagePreviewTitle.textContent = `${car.name} · ${getCarBadge(car)}`;
    if (dom.garagePreviewSpec) {
      const spdPct = Math.round((car.wheelBaseSpeed * (1 + upg.engine * 0.055) - 1) * 100);
      const magRad = 38 + upg.magnet * 22;
      const spdLabel = spdPct >= 0 ? `+${spdPct}%` : `${spdPct}%`;
      dom.garagePreviewSpec.textContent = `${t('speedShort')} ${spdLabel} · ${t('steerShort')} ${Math.round(car.handling * 100)}% · ${t('magnetShort')} ${magRad}px · ×${car.coinMult.toFixed(2)}`;
    }

    if (dom.garageCarGrid) {
      dom.garageCarGrid.innerHTML = CAR_ORDER.map((id) => {
        const c = CARS[id];
        const isOwned = save.ownedCars.includes(id);
        const isSel = id === car.id;
        const tag = isOwned ? (save.selectedCar === id ? t('inRun') : t('bought')) : `${c.price} 🪙`;
        return `
          <button type="button" class="item-card ${isSel ? 'selected' : ''}" data-car="${id}">
            <div class="item-top">
              <span class="item-swatch" style="background:${c.color}"></span>
              <span class="item-tag ${!isOwned ? 'price' : ''}">${tag}</span>
            </div>
            <div class="item-name">${c.name}</div>
            <div class="item-desc">${getCarDesc(c)}</div>
          </button>
        `;
      }).join('');

      dom.garageCarGrid.querySelectorAll('.item-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.garagePreviewCar = btn.dataset.car;
          renderGarageModal();
        });
      });
    }

    const totalLvl = upg.engine + upg.handling + upg.magnet;
    if (dom.upgradeTitle) dom.upgradeTitle.textContent = `${t('upgradesTitle')} ${car.name}`;
    if (dom.upgradeSub) dom.upgradeSub.textContent = owned ? t('upgradesSubOk') : t('upgradesSubBuy');
    if (dom.upgradeLevelBadge) dom.upgradeLevelBadge.textContent = `${t('levelPrefix')} ${totalLvl}/${UPGRADE_MAX_LEVEL * 3}`;

    const setUpgBtn = (btn, labelEl, stat, lvl) => {
      if (!btn || !labelEl) return;
      if (!owned) {
        btn.disabled = true;
        labelEl.textContent = t('locked');
        return;
      }
      if (lvl >= UPGRADE_MAX_LEVEL) {
        btn.disabled = true;
        labelEl.textContent = 'MAX';
        return;
      }
      const cost = getUpgradeCost(stat, lvl);
      labelEl.textContent = `${lvl}/${UPGRADE_MAX_LEVEL} · ${cost} 🪙`;
      btn.disabled = save.coins < cost;
    };

    setUpgBtn(dom.btnUpgradeEngine, dom.upgradeEngineCost, 'engine', upg.engine);
    setUpgBtn(dom.btnUpgradeHandling, dom.upgradeHandlingCost, 'handling', upg.handling);
    setUpgBtn(dom.btnUpgradeMagnet, dom.upgradeMagnetCost, 'magnet', upg.magnet);

    if (dom.btnGarageAction) {
      if (!owned) {
        dom.btnGarageAction.textContent = `${t('buyFor')} ${car.price} 🪙`;
        dom.btnGarageAction.disabled = save.coins < car.price;
      } else if (selected) {
        dom.btnGarageAction.textContent = t('selectedCar');
        dom.btnGarageAction.disabled = true;
      } else {
        dom.btnGarageAction.textContent = t('selectCar');
        dom.btnGarageAction.disabled = false;
      }
    }
  }

  function renderMapsModal() {
    const mapId = state.mapPreviewId || save.selectedMap;
    const map = MAPS[mapId] || getActiveMap();
    const owned = save.ownedMaps.includes(map.id);
    const selected = save.selectedMap === map.id;

    if (dom.mapsCoins) dom.mapsCoins.textContent = `${save.coins} 🪙`;
    if (dom.mapsSelectedName) dom.mapsSelectedName.textContent = `${t('inRun')}: ${getMapName(getActiveMap())}`;
    if (dom.mapPreviewTitle) dom.mapPreviewTitle.textContent = getMapName(map);
    if (dom.mapPreviewLight) {
      const statusTxt = owned ? (selected ? t('activeMap') : t('openMap')) : `${t('openFor')} ${map.price} 🪙`;
      dom.mapPreviewLight.textContent = `${t('lightingPrefix')}: ${getThemeLabel(save.themeMode)} · ${statusTxt}`;
    }

    if (dom.mapsGrid) {
      dom.mapsGrid.innerHTML = MAP_ORDER.map((id) => {
        const m = MAPS[id];
        if (!m) return '';
        const isOwned = save.ownedMaps.includes(id);
        const isSel = id === map.id;
        const tag = isOwned ? (save.selectedMap === id ? t('inRun') : t('openMap')) : `${m.price} 🪙`;
        return `
          <button type="button" class="item-card ${isSel ? 'selected' : ''}" data-map="${id}">
            <div class="item-top">
              <span class="item-swatch" style="background:linear-gradient(90deg,${m.grassA},${m.roadTop})"></span>
              <span class="item-tag ${!isOwned ? 'price' : ''}">${tag}</span>
            </div>
            <div class="item-name">${getMapName(m)}</div>
            <div class="item-desc">${getMapDesc(m)}</div>
          </button>
        `;
      }).join('');

      dom.mapsGrid.querySelectorAll('.item-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.mapPreviewId = btn.dataset.map;
          renderMapsModal();
        });
      });
    }

    if (dom.btnMapAction) {
      if (!owned) {
        dom.btnMapAction.textContent = `${t('openFor')} ${map.price} 🪙`;
        dom.btnMapAction.disabled = save.coins < map.price;
      } else if (selected) {
        dom.btnMapAction.textContent = t('selectedMap');
        dom.btnMapAction.disabled = true;
      } else {
        dom.btnMapAction.textContent = t('selectMap');
        dom.btnMapAction.disabled = false;
      }
    }
  }

  function renderQuestsModal() {
    const counts = getQuestCounts();
    if (dom.questsCoins) dom.questsCoins.textContent = `${save.coins} 🪙`;
    if (dom.questsProgressSummary) {
      dom.questsProgressSummary.textContent = counts.claimable > 0
        ? t('readySummary')(counts.claimable, counts.claimed, counts.total)
        : t('claimedSummary')(counts.claimed, counts.total);
    }
    if (!dom.questsList) return;

    const sorted = QUEST_DEFS.slice().sort((a, b) => {
      const aClaimed = save.claimedQuests.includes(a.id);
      const bClaimed = save.claimedQuests.includes(b.id);
      const aReady = !aClaimed && getQuestStatValue(a.stat) >= a.target;
      const bReady = !bClaimed && getQuestStatValue(b.stat) >= b.target;
      if (aReady !== bReady) return aReady ? -1 : 1;
      if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
      return (getQuestStatValue(b.stat) / b.target) - (getQuestStatValue(a.stat) / a.target);
    });

    dom.questsList.innerHTML = sorted.map((q) => {
      const val = getQuestStatValue(q.stat);
      const pct = Math.max(0, Math.min(100, Math.round((val / q.target) * 100)));
      const claimed = save.claimedQuests.includes(q.id);
      const ready = !claimed && val >= q.target;
      const tag = claimed ? t('doneTag') : (ready ? t('readyTag') : `${pct}%`);
      const qInfo = getQuestInfo(q);
      return `
        <div class="quest-card ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
          <div class="quest-top">
            <div>
              <div class="quest-title">${qInfo.title} <span class="quest-tag">${tag}</span></div>
              <div class="quest-desc">${qInfo.desc}</div>
            </div>
            <div class="quest-reward">+${q.reward} 🪙</div>
          </div>
          <div class="quest-bar-wrap">
            <div class="quest-bar-fill" style="width:${pct}%"></div>
          </div>
          <div class="quest-bottom">
            <span>${Math.min(val, q.target)} / ${q.target}</span>
            <button type="button" class="quest-claim-btn" data-quest="${q.id}" ${ready ? '' : 'disabled'}>
              ${claimed ? t('claimed') : (ready ? t('claim') : t('inProgress'))}
            </button>
          </div>
        </div>
      `;
    }).join('');

    if (!dom.questsList.dataset.claimBound) {
      dom.questsList.dataset.claimBound = '1';
      const handleQuestClaim = (e) => {
        const btn = e.target && e.target.closest && e.target.closest('.quest-claim-btn');
        if (!btn || btn.disabled) return;
        e.preventDefault();
        e.stopPropagation();
        const questId = btn.dataset.quest;
        const q = QUEST_DEFS.find((item) => item.id === questId);
        if (!q || save.claimedQuests.includes(q.id)) return;
        if (getQuestStatValue(q.stat) < q.target) return;
        const qInfo = getQuestInfo(q);
        save.claimedQuests.push(q.id);
        save.coins += q.reward;
        persistSave();
        audio.playPowerup();
        showToast(t('toastQuestClaimed')(q.reward, qInfo.title));
        renderQuestsModal();
        syncMenuUI();
      };
      dom.questsList.addEventListener('click', handleQuestClaim);
    }
  }

  function bindEvents() {
    const blockScroll = (e) => {
      if (e.target && e.target.closest && e.target.closest('.modal-card, .quests-list, .selector-grid')) return;
      if (e.cancelable) e.preventDefault();
    };
    window.addEventListener('touchmove', blockScroll, { passive: false });
    window.addEventListener('wheel', blockScroll, { passive: false });

    document.addEventListener('touchmove', blockScroll, { passive: false });
    window.addEventListener('resize', resizeCanvas);

    if (dom.btnStart) dom.btnStart.addEventListener('click', startRun);
    if (dom.btnRestart) dom.btnRestart.addEventListener('click', startRun);
    if (dom.btnResume) dom.btnResume.addEventListener('click', () => setPhase('playing'));
    if (dom.btnPauseMenu) dom.btnPauseMenu.addEventListener('click', () => setPhase('menu'));
    if (dom.btnEndMenu) dom.btnEndMenu.addEventListener('click', () => setPhase('menu'));

    if (dom.btnHudPause) {
      dom.btnHudPause.addEventListener('click', () => {
        if (state.phase === 'playing') setPhase('paused');
        else if (state.phase === 'paused') setPhase('playing');
      });
    }
    if (dom.btnHudLang) dom.btnHudLang.addEventListener('click', toggleLanguage);
    if (dom.btnMenuLang) dom.btnMenuLang.addEventListener('click', toggleLanguage);
    if (dom.btnHudSound) dom.btnHudSound.addEventListener('click', () => audio.toggleMute());
    if (dom.btnTurboSide) dom.btnTurboSide.addEventListener('click', triggerTurbo);

    if (dom.btnOpenGarage) dom.btnOpenGarage.addEventListener('click', () => openSubModal('garage'));
    if (dom.btnOpenMaps) dom.btnOpenMaps.addEventListener('click', () => openSubModal('maps'));
    if (dom.btnOpenQuests) dom.btnOpenQuests.addEventListener('click', () => openSubModal('quests'));

    if (dom.btnCloseGarage) dom.btnCloseGarage.addEventListener('click', closeSubModal);
    if (dom.btnCloseMaps) dom.btnCloseMaps.addEventListener('click', closeSubModal);
    if (dom.btnCloseQuests) dom.btnCloseQuests.addEventListener('click', closeSubModal);

    if (dom.btnGarageAction) {
      dom.btnGarageAction.addEventListener('click', () => {
        const id = state.garagePreviewCar || save.selectedCar;
        const car = CARS[id];
        if (!car) return;
        if (!save.ownedCars.includes(id)) {
          if (save.coins < car.price) return;
          save.coins -= car.price;
          save.ownedCars.push(id);
          save.selectedCar = id;
          persistSave();
          audio.playPowerup();
          showToast(t('toastBought')(car.name));
        } else {
          save.selectedCar = id;
          persistSave();
        }
        renderGarageModal();
        syncMenuUI();
      });
    }

    const buyUpgrade = (stat) => {
      const id = state.garagePreviewCar || save.selectedCar;
      if (!save.ownedCars.includes(id)) return;
      const upg = getCarUpgrades(id);
      const lvl = upg[stat];
      if (lvl >= UPGRADE_MAX_LEVEL) return;
      const cost = getUpgradeCost(stat, lvl);
      if (save.coins < cost) return;
      save.coins -= cost;
      upg[stat] = lvl + 1;
      save.upgrades[id] = upg;
      persistSave();
      audio.playPowerup();
      renderGarageModal();
      syncMenuUI();
    };

    if (dom.btnUpgradeEngine) dom.btnUpgradeEngine.addEventListener('click', () => buyUpgrade('engine'));
    if (dom.btnUpgradeHandling) dom.btnUpgradeHandling.addEventListener('click', () => buyUpgrade('handling'));
    if (dom.btnUpgradeMagnet) dom.btnUpgradeMagnet.addEventListener('click', () => buyUpgrade('magnet'));

    if (dom.btnMapAction) {
      dom.btnMapAction.addEventListener('click', () => {
        const id = state.mapPreviewId || save.selectedMap;
        const map = MAPS[id];
        if (!map) return;
        if (!save.ownedMaps.includes(id)) {
          if (save.coins < map.price) return;
          save.coins -= map.price;
          save.ownedMaps.push(id);
          save.selectedMap = id;
          persistSave();
          audio.playPowerup();
          showToast(t('toastMapUnlocked')(getMapName(map)));
        } else {
          save.selectedMap = id;
          persistSave();
        }
        renderMapsModal();
        syncMenuUI();
        audio.syncMusicState();
      });
    }

    if (dom.menuModeSelector) {
      dom.menuModeSelector.querySelectorAll('.mode-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = btn.dataset.mode;
          if (m !== 'endless' && m !== 'fuel') return;
          save.gameMode = m;
          persistSave();
          syncMenuUI();
          showToast(m === 'fuel' ? t('toastFuel') : t('toastEndless'));
        });
      });
    }

    for (const root of [dom.menuThemeSelector, dom.mapsThemeSelector, dom.pauseThemeSelector]) {
      if (!root) continue;
      root.querySelectorAll('.theme-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const themeVal = btn.dataset.theme;
          if (!THEMES.includes(themeVal)) return;
          save.themeMode = themeVal;
          persistSave();
          syncThemeChips();
          syncMenuUI();
          renderMapsModal();
        });
      });
    }

    if (dom.btnShareResult) {
      dom.btnShareResult.addEventListener('click', async () => {
        const text = t('shareText')(Math.floor(state.score), Math.floor(state.runCoins), save.gameMode === 'fuel' ? save.bestFuelScore : save.bestScore);
        try {
          if (navigator.share) {
            await navigator.share({ title: 'Турбо Полоса', text });
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(text);
            showToast(t('toastCopied'));
          }
        } catch (_err) {}
      });
    }

    const bindSteerBtn = (btn, dir) => {
      if (!btn) return;
      const press = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        shiftLane(dir);
      };
      const release = () => btn.classList.remove('pressed');
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    };
    bindSteerBtn(dom.btnLeft, -1);
    bindSteerBtn(dom.btnRight, 1);

    dom.canvas.addEventListener('pointerdown', (e) => {
      if (state.phase !== 'playing') return;
      state.pointerSwipe.active = true;
      state.pointerSwipe.startX = e.clientX;
      state.pointerSwipe.startY = e.clientY;
      state.pointerSwipe.triggered = false;
    });
    dom.canvas.addEventListener('pointermove', (e) => {
      if (!state.pointerSwipe.active || state.pointerSwipe.triggered || state.phase !== 'playing') return;
      const dx = e.clientX - state.pointerSwipe.startX;
      if (Math.abs(dx) > 28) {
        shiftLane(dx > 0 ? 1 : -1);
        state.pointerSwipe.triggered = true;
      }
    });
    const endSwipe = (e) => {
      if (!state.pointerSwipe.active) return;
      if (!state.pointerSwipe.triggered && state.phase === 'playing') {
        const rect = dom.canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        shiftLane(relX < 0.5 ? -1 : 1);
      }
      state.pointerSwipe.active = false;
    };
    dom.canvas.addEventListener('pointerup', endSwipe);
    dom.canvas.addEventListener('pointercancel', endSwipe);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
        e.preventDefault();
        shiftLane(1);
      } else if (e.key === ' ') {
        e.preventDefault();
        triggerTurbo();
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (state.phase === 'playing') setPhase('paused');
        else if (state.phase === 'paused') setPhase('playing');
      } else if (e.key === 'm' || e.key === 'M') {
        audio.toggleMute();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.phase === 'playing') {
        setPhase('paused');
      }
      audio.syncMusicState();
    });
  }

  let lastTs = performance.now();
  function loop(now) {
    try {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    state.time += dt;

    if (state.phase === 'playing') {
      if (false) {
        state.hitstopTimer = 0;
      } else {
        updatePlaying(dt);
      }
      updateHud();
    } else if (state.phase === 'menu') {
      state.roadScroll = (state.roadScroll + 150 * dt) % 120;
    } else if (state.phase === 'gameover') {
      state.speed = 0;
    }

    updateEffects(dt);

    ctx.save();
    if (state.phase === 'playing' && state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    drawRoadScene(
      ctx,
      state.width,
      state.height,
      save.selectedMap,
      getEffectiveLightingId(),
      state.roadScroll,
      state.phase === 'playing' || state.phase === 'paused'
    );

    if (state.flashAlpha > 0) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(0, 0, state.width, state.height);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    if (state.phase === 'menu' && !state.activeSubModal) {
      renderPreviewCanvas(dom.menuPreviewCanvas, 'menu');
    } else if (state.activeSubModal === 'garage') {
      renderPreviewCanvas(dom.garagePreviewCanvas, 'garage');
    } else if (state.activeSubModal === 'maps') {
      renderPreviewCanvas(dom.mapPreviewCanvas, 'map');
    }

    } catch (err) {
      console.error('Turbo Polosa loop error:', err);
    }
    requestAnimationFrame(loop);
  }

  try {
    resizeCanvas();
    bindEvents();
    updateSoundButtons();
    syncThemeChips();
    syncMenuUI();
    updateHud();
    requestAnimationFrame(loop);
  } catch (err) {
    console.error('Turbo Polosa init error:', err);
  }
})();


  // Hard no-scroll guard (wheel, touchmove, space/arrow scroll keys)
  ['wheel', 'touchmove'].forEach((evName) => {
    window.addEventListener(evName, (e) => {
      const target = e.target;
      const scrollable = target && target.closest && target.closest('.modal-card, .quests-list, .selector-grid');
      if (scrollable) return;
      e.preventDefault();
    }, { passive: false });
  });
  window.addEventListener('scroll', () => {
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, { passive: true });



/* === Ad Integration (Self-contained overlay + transition to menu) === */
(function initAdSystem() {
  const AD_REWARD_COINS = (window.TURBO_ADS_CONFIG && window.TURBO_ADS_CONFIG.rewardCoins) || 150;
  let adClaimedThisRun = false;
  let adOverlayEl = null;
  let adTimer = null;

  function isEn() {
    if (typeof window.__turboIsEn === 'function') return window.__turboIsEn();
    return Boolean(document && document.documentElement && document.documentElement.lang === 'en');
  }

  function ensureAdOverlay() {
    if (adOverlayEl && adOverlayEl.isConnected) return adOverlayEl;
    const existing = document.getElementById('adModalOverlay');
    if (existing) {
      adOverlayEl = existing;
      return existing;
    }
    const wrap = document.createElement('div');
    wrap.id = 'adModalOverlay';
    wrap.className = 'overlay-backdrop';
    wrap.style.zIndex = '9999';
    wrap.innerHTML = `
      <div class="modal-card" style="max-width:360px;text-align:center;gap:12px;">
        <div class="title-badge" id="adBadge">РЕКЛАМА</div>
        <h2 class="modal-title" id="adModalTitle">Рекламный блок</h2>
        <p class="modal-subtitle" id="adModalSub" style="margin-bottom:4px;">Дождитесь окончания таймера, чтобы забрать бонусные монеты.</p>
        <div style="border-radius:16px;padding:18px 14px;background:linear-gradient(135deg,rgba(34,211,238,0.16),rgba(99,102,241,0.2));border:1px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;gap:6px;">
          <div style="font-size:28px;">📺</div>
          <div style="font-size:14px;font-weight:900;color:#fde047;" id="adBonusPreview">+${AD_REWARD_COINS} 🪙</div>
          <div style="font-size:12px;color:#cbd5e1;" id="adCountdownText">3s</div>
        </div>
        <div class="action-row">
          <button type="button" class="btn-primary" id="adActionBtn" disabled>3s</button>
          <button type="button" class="btn-secondary" id="adCloseBtn" style="display:none;">Закрыть</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    adOverlayEl = wrap;
    return wrap;
  }

  function syncAdBtnState() {
    const btn = document.getElementById('btnRewardAd');
    if (btn) {
      if (adClaimedThisRun) {
        btn.dataset.claimed = '1';
        btn.disabled = true;
        btn.textContent = isEn() ? 'Bonus claimed ✓' : 'Бонус получен ✓';
      } else {
        delete btn.dataset.claimed;
        btn.disabled = false;
        btn.textContent = isEn() ? `+${AD_REWARD_COINS} 🪙 Ad` : `+${AD_REWARD_COINS} 🪙 Реклама`;
      }
    }
    const badge = document.getElementById('adBadge');
    if (badge) badge.textContent = isEn() ? 'AD' : 'РЕКЛАМА';
  }
  window.__turboSyncAdLang = syncAdBtnState;

  function openMockAdModal({ mode, durationSec, rewardCoins, onComplete }) {
    const overlay = ensureAdOverlay();
    const badgeEl = document.getElementById('adBadge');
    const titleEl = document.getElementById('adModalTitle');
    const subEl = document.getElementById('adModalSub');
    const bonusEl = document.getElementById('adBonusPreview');
    const cdEl = document.getElementById('adCountdownText');
    const actionBtn = document.getElementById('adActionBtn');
    const closeBtn = document.getElementById('adCloseBtn');

    if (adTimer) {
      clearInterval(adTimer);
      adTimer = null;
    }

    const en = isEn();
    if (badgeEl) badgeEl.textContent = en ? 'AD' : 'РЕКЛАМА';
    titleEl.textContent = en ? 'Sponsored Break' : 'Рекламный блок';
    if (mode === 'rewarded') {
      subEl.textContent = en
        ? 'Watch until the timer finishes to claim your bonus coins.'
        : 'Дождитесь окончания таймера, чтобы получить бонус в меню.';
      bonusEl.textContent = `+${rewardCoins} 🪙`;
      closeBtn.style.display = 'none';
    } else {
      subEl.textContent = en
        ? 'Post-crash ad break. You can skip after the countdown.'
        : 'Реклама после поражения. Можно пропустить после отсчёта.';
      bonusEl.textContent = en ? 'TURBO LANE' : 'ТУРБО ПОЛОСА';
      closeBtn.style.display = '';
      closeBtn.textContent = en ? 'Skip' : 'Пропустить';
    }

    let left = Math.max(1, Number(durationSec) || (mode === 'rewarded' ? 3 : 2));
    actionBtn.disabled = true;
    actionBtn.textContent = `${left}s`;
    cdEl.textContent = en ? `Remaining: ${left}s` : `Осталось: ${left} сек`;

    overlay.classList.add('open');
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'auto';
    overlay.style.zIndex = '9999';

    function finish(rewarded) {
      if (adTimer) { clearInterval(adTimer); adTimer = null; }
      overlay.classList.remove('open');
      overlay.style.display = 'none';
      if (typeof onComplete === 'function') onComplete(rewarded);
    }

    actionBtn.onclick = () => finish(true);
    closeBtn.onclick = () => finish(false);

    adTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(adTimer);
        adTimer = null;
        actionBtn.disabled = false;
        if (mode === 'rewarded') {
          actionBtn.textContent = en ? `Claim +${rewardCoins} 🪙` : `Забрать +${rewardCoins} 🪙`;
          cdEl.textContent = en ? 'Ready to claim!' : 'Бонус готов!';
        } else {
          actionBtn.textContent = en ? 'Continue' : 'Продолжить';
          cdEl.textContent = en ? 'You can continue' : 'Можно продолжить';
        }
      } else {
        actionBtn.textContent = `${left}s`;
        cdEl.textContent = en ? `Remaining: ${left}s` : `Осталось: ${left} сек`;
      }
    }, 1000);
  }

  window.__turboOpenMockAdModal = openMockAdModal;

  function grantAdCoins(amount) {
    if (typeof window.__turboGrantAdCoins === 'function') {
      window.__turboGrantAdCoins(amount);
    }
    const cfg = window.TURBO_ADS_CONFIG || {};
    if (typeof cfg.onRewardGranted === 'function') {
      try { cfg.onRewardGranted(amount); } catch (_e) {}
    }
  }

  function showRewardedFallback() {
    // 1. Сразу закрываем окно поражения и переходим в главное меню
    const goEl = document.getElementById('gameOverModal');
    if (goEl) {
      goEl.classList.remove('open');
      goEl.style.display = '';
      goEl.style.opacity = '';
      goEl.style.pointerEvents = '';
      goEl.style.zIndex = '';
    }
    if (typeof window.__turboGoToMenu === 'function') {
      window.__turboGoToMenu();
    }

    // 2. Поверх главного меню запускаем рекламу с баннером «Забрать +150 🪙»
    openMockAdModal({
      mode: 'rewarded',
      durationSec: 3,
      rewardCoins: AD_REWARD_COINS,
      onComplete: (rewarded) => {
        if (rewarded && !adClaimedThisRun) {
          adClaimedThisRun = true;
          grantAdCoins(AD_REWARD_COINS);
          syncAdBtnState();
        }
      }
    });
  }

  function bindRewardButton() {
    const btn = document.getElementById('btnRewardAd');
    if (!btn || btn.dataset.boundAd) return;
    btn.dataset.boundAd = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (adClaimedThisRun) return;
      showRewardedFallback();
    });
  }

  const gameOverEl = document.getElementById('gameOverModal');
  if (gameOverEl) {
    let lastShownAt = 0;
    const obs = new MutationObserver(() => {
      const isOpen = gameOverEl.classList.contains('open');
      if (isOpen) {
        bindRewardButton();
        const now = Date.now();
        if (now - lastShownAt > 1200) {
          lastShownAt = now;
          adClaimedThisRun = false;
          syncAdBtnState();
        }
      }
    });
    obs.observe(gameOverEl, { attributes: true, attributeFilter: ['class'] });
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
      bindRewardButton();
      syncAdBtnState();
    });
  } else {
    bindRewardButton();
    syncAdBtnState();
  }
})();
