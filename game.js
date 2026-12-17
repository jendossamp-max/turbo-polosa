(() => {
  'use strict';

  const PACK = window.TURBO_TRACKS_PACK || { order: ['winter'], tracks: {} };
  const MAPS = PACK.tracks || {};
  const MAP_IDS = Array.isArray(PACK.order) && PACK.order.length ? PACK.order : Object.keys(MAPS);
  const FIRST_MAP_ID = MAP_IDS[0] || 'winter';

  const STORAGE_KEY = 'turbo_polosa_2d_v8';
  const memoryStorage = {};
  const CAR_IDS = ['apex', 'kunoichi', 'titan', 'valkyrie'];
  const THEME_MODES = ['auto', 'day', 'sunset', 'night'];

  const DEFAULT_SAVE = {
    bestScore: 0,
    totalCoins: 0,
    selectedCar: 'apex',
    ownedCars: ['apex'],
    selectedMap: FIRST_MAP_ID,
    ownedMaps: [FIRST_MAP_ID],
    themeMode: 'auto',
    muted: false
  };

  function sanitizeStringArray(arr, allowed, fallback) {
    if (!Array.isArray(arr)) return [...fallback];
    const clean = arr.filter((item) => typeof item === 'string' && allowed.includes(item));
    return Array.from(new Set([...fallback, ...clean]));
  }

  function loadSave() {
    let rawText = null;
    try {
      if (window.localStorage) rawText = window.localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      rawText = Object.prototype.hasOwnProperty.call(memoryStorage, STORAGE_KEY)
        ? memoryStorage[STORAGE_KEY]
        : null;
    }
    if (!rawText) return { ...DEFAULT_SAVE };
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SAVE };
      const ownedCars = sanitizeStringArray(parsed.ownedCars, CAR_IDS, ['apex']);
      const ownedMaps = sanitizeStringArray(parsed.ownedMaps, MAP_IDS, [FIRST_MAP_ID]);
      return {
        bestScore: Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
        totalCoins: Number.isFinite(parsed.totalCoins) ? Math.max(0, Math.floor(parsed.totalCoins)) : 0,
        selectedCar: ownedCars.includes(parsed.selectedCar) ? parsed.selectedCar : 'apex',
        ownedCars,
        selectedMap: ownedMaps.includes(parsed.selectedMap) ? parsed.selectedMap : FIRST_MAP_ID,
        ownedMaps,
        themeMode: THEME_MODES.includes(parsed.themeMode) ? parsed.themeMode : 'auto',
        muted: Boolean(parsed.muted)
      };
    } catch (_err) {
      return { ...DEFAULT_SAVE };
    }
  }

  function saveState(data) {
    const serialized = JSON.stringify(data);
    memoryStorage[STORAGE_KEY] = serialized;
    try {
      if (window.localStorage) window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch (_err) {}
  }

  const save = loadSave();

  const CARS = {
    apex: {
      id: 'apex',
      shape: 'fastback',
      name: 'APEX GT',
      tag: 'Фастбэк · Старт',
      price: 0,
      desc: 'Плавный покатый кузов фастбэк и точный баланс управления',
      bodyLight: '#38bdf8',
      bodyDark: '#0369a1',
      accent: '#7dd3fc',
      glassTop: '#e0f2fe',
      glassBot: '#0f172a',
      caliper: '#38bdf8',
      widthScale: 0.96,
      lengthScale: 0.98,
      laneSpeed: 13.5,
      tiltMax: 0.16,
      coinChanceMult: 1.0,
      odGain: 1.0,
      speedAdd: 0
    },
    kunoichi: {
      id: 'kunoichi',
      shape: 'roadster',
      name: 'KUNOICHI R',
      tag: 'Родстер · Турбо +30%',
      price: 60,
      desc: 'Узкий вытянутый родстер с острым носом, открытым кокпитом и антикрылом',
      bodyLight: '#fb7185',
      bodyDark: '#be123c',
      accent: '#fda4af',
      glassTop: '#ffe4e6',
      glassBot: '#1e1b4b',
      caliper: '#fbbf24',
      widthScale: 0.9,
      lengthScale: 1.04,
      laneSpeed: 17.2,
      tiltMax: 0.2,
      coinChanceMult: 1.05,
      odGain: 1.3,
      speedAdd: 10
    },
    titan: {
      id: 'titan',
      shape: 'muscle',
      name: 'TITAN V8',
      tag: 'Маслкар · Монеты +20%',
      price: 110,
      desc: 'Широкий квадратный маслкар с воздухозаборником на капоте и двойными полосами',
      bodyLight: '#fbbf24',
      bodyDark: '#b45309',
      accent: '#fde68a',
      glassTop: '#fef9c3',
      glassBot: '#1e293b',
      caliper: '#f97316',
      widthScale: 1.08,
      lengthScale: 1.0,
      laneSpeed: 12.2,
      tiltMax: 0.14,
      coinChanceMult: 1.2,
      odGain: 1.05,
      speedAdd: 14
    },
    valkyrie: {
      id: 'valkyrie',
      shape: 'hypercar',
      name: 'VALKYRIE X',
      tag: 'Гиперкар · Прототип +35%',
      price: 175,
      desc: 'Стреловидный гиперкар с каплевидной кабиной, боковыми воздуховодами и спойлером',
      bodyLight: '#c084fc',
      bodyDark: '#6b21a8',
      accent: '#e9d5ff',
      glassTop: '#f3e8ff',
      glassBot: '#090d1a',
      caliper: '#22d3ee',
      widthScale: 1.02,
      lengthScale: 1.06,
      laneSpeed: 18.2,
      tiltMax: 0.19,
      coinChanceMult: 1.35,
      odGain: 1.38,
      speedAdd: 20
    }
  };

  const TRAFFIC_TYPES = [
    {
      kind: 'sedan',
      wRatio: 0.68,
      hRatio: 1.72,
      speedMult: 0.72,
      palettes: [
        { top: '#e2e8f0', bot: '#64748b', glass: '#334155' },
        { top: '#93c5fd', bot: '#2563eb', glass: '#1e3a8a' },
        { top: '#fca5a5', bot: '#dc2626', glass: '#7f1d1d' }
      ]
    },
    {
      kind: 'hatchback',
      wRatio: 0.66,
      hRatio: 1.54,
      speedMult: 0.8,
      palettes: [
        { top: '#86efac', bot: '#15803d', glass: '#14532d' },
        { top: '#fde68a', bot: '#d97706', glass: '#78350f' },
        { top: '#cbd5e1', bot: '#475569', glass: '#1e293b' }
      ]
    },
    {
      kind: 'suv',
      wRatio: 0.74,
      hRatio: 1.88,
      speedMult: 0.66,
      palettes: [
        { top: '#cbd5e1', bot: '#334155', glass: '#0f172a' },
        { top: '#fdba74', bot: '#c2410c', glass: '#431407' },
        { top: '#a5b4fc', bot: '#4338ca', glass: '#1e1b4b' }
      ]
    },
    {
      kind: 'coupe',
      wRatio: 0.7,
      hRatio: 1.68,
      speedMult: 0.88,
      palettes: [
        { top: '#f9a8d4', bot: '#be185d', glass: '#500724' },
        { top: '#67e8f9', bot: '#0e7490', glass: '#083344' },
        { top: '#e5e7eb', bot: '#374151', glass: '#111827' }
      ]
    }
  ];

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const deviceFrame = document.getElementById('deviceFrame');

  const menuPreviewCanvas = document.getElementById('menuPreviewCanvas');
  const menuPreviewCtx = menuPreviewCanvas.getContext('2d');
  const garagePreviewCanvas = document.getElementById('garagePreviewCanvas');
  const garagePreviewCtx = garagePreviewCanvas.getContext('2d');
  const mapPreviewCanvas = document.getElementById('mapPreviewCanvas');
  const mapPreviewCtx = mapPreviewCanvas.getContext('2d');

  const ui = {
    hudScore: document.getElementById('hudScore'),
    hudCombo: document.getElementById('hudCombo'),
    hudCoins: document.getElementById('hudCoins'),
    turboFill: document.getElementById('turboFill'),
    btnTurbo: document.getElementById('btnTurbo'),
    buffsRow: document.getElementById('buffsRow'),
    btnHudSound: document.getElementById('btnHudSound'),
    btnHudPause: document.getElementById('btnHudPause'),
    btnLeft: document.getElementById('btnLeft'),
    btnRight: document.getElementById('btnRight'),
    startModal: document.getElementById('startModal'),
    menuCoins: document.getElementById('menuCoins'),
    menuBest: document.getElementById('menuBest'),
    menuCarLabel: document.getElementById('menuCarLabel'),
    menuMapLabel: document.getElementById('menuMapLabel'),
    menuBonusTag: document.getElementById('menuBonusTag'),
    btnOpenGarage: document.getElementById('btnOpenGarage'),
    btnOpenMaps: document.getElementById('btnOpenMaps'),
    btnStart: document.getElementById('btnStart'),
    garageModal: document.getElementById('garageModal'),
    garageCoins: document.getElementById('garageCoins'),
    garageSelectedName: document.getElementById('garageSelectedName'),
    garagePreviewTitle: document.getElementById('garagePreviewTitle'),
    garagePreviewSpec: document.getElementById('garagePreviewSpec'),
    garageCarGrid: document.getElementById('garageCarGrid'),
    btnGarageAction: document.getElementById('btnGarageAction'),
    btnCloseGarage: document.getElementById('btnCloseGarage'),
    mapsModal: document.getElementById('mapsModal'),
    mapsCoins: document.getElementById('mapsCoins'),
    mapsSelectedName: document.getElementById('mapsSelectedName'),
    mapPreviewTitle: document.getElementById('mapPreviewTitle'),
    mapPreviewLight: document.getElementById('mapPreviewLight'),
    mapsGrid: document.getElementById('mapsGrid'),
    mapsThemeSelector: document.getElementById('mapsThemeSelector'),
    btnMapAction: document.getElementById('btnMapAction'),
    btnCloseMaps: document.getElementById('btnCloseMaps'),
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
    btnEndMenu: document.getElementById('btnEndMenu')
  };

  const state = {
    phase: 'menu',
    activeSubModal: null,
    inspectedCar: save.selectedCar,
    inspectedMap: save.selectedMap,
    width: 390,
    height: 760,
    dpr: 1,
    roadLeft: 44,
    roadRight: 346,
    roadWidth: 302,
    laneCenters: [94, 195, 296],
    laneWidth: 100,
    baseSpeed: 315,
    maxBaseSpeed: 720,
    speed: 315,
    distance: 0,
    worldTime: 0,
    dayCycle: 0.25,
    shakeTime: 0,
    shakePower: 0,
    flashAlpha: 0,
    score: 0,
    runCoins: 0,
    nearMissCount: 0,
    combo: 1,
    comboTimer: 0,
    comboMax: 3.4,
    turboCharge: 0,
    turboActive: false,
    turboTimer: 0,
    turboDuration: 3.8,
    shieldActive: false,
    magnetTimer: 0,
    magnetDuration: 7.0,
    trafficCooldown: 0.72,
    coinCooldown: 1.65,
    powerupCooldown: 9.5,
    player: { lane: 1, x: 195, y: 590, w: 50, h: 88, tilt: 0, invulnTimer: 0, nearMissCooldown: 0 },
    traffic: [],
    coins: [],
    powerups: [],
    particles: [],
    popups: [],
    tireMarks: [],
    leftHeld: false,
    rightHeld: false,
    pointerId: null,
    pointerStartX: 0,
    pointerStartY: 0,
    pointerMoved: false,
    lastHudSync: 0
  };

  function updateSoundButton() {
    ui.btnHudSound.textContent = sound.muted ? '🔇' : '🔊';
    ui.btnHudSound.classList.toggle('muted', sound.muted);
  }

  const AudioEngineClass = window.TurboSoftAudioEngine;
  const sound = new AudioEngineClass(save, state, () => {
    saveState(save);
    updateSoundButton();
  });

  function getCurrentCar() { return CARS[save.selectedCar] || CARS.apex; }
  function getCurrentMap() { return MAPS[save.selectedMap] || MAPS[FIRST_MAP_ID]; }

  function syncThemeChips() {
    [ui.mapsThemeSelector, ui.pauseThemeSelector].forEach((group) => {
      if (!group) return;
      group.querySelectorAll('.theme-chip').forEach((chip) => {
        chip.classList.toggle('active', chip.dataset.theme === save.themeMode);
      });
    });
  }

  function getEffectiveLighting() {
    if (save.themeMode === 'day') return { mode: 'day', nightMix: 0, sunsetMix: 0 };
    if (save.themeMode === 'sunset') return { mode: 'sunset', nightMix: 0.25, sunsetMix: 1 };
    if (save.themeMode === 'night') return { mode: 'night', nightMix: 1, sunsetMix: 0.1 };
    const p = state.dayCycle % 1;
    if (p < 0.42) return { mode: 'day', nightMix: 0, sunsetMix: 0 };
    if (p < 0.56) {
      const t = (p - 0.42) / 0.14;
      return { mode: 'sunset', nightMix: t * 0.35, sunsetMix: t };
    }
    if (p < 0.86) {
      const t = p < 0.64 ? 0.35 + ((p - 0.56) / 0.08) * 0.65 : 1;
      return { mode: 'night', nightMix: t, sunsetMix: Math.max(0, 1 - (p - 0.56) / 0.14) };
    }
    return { mode: 'day', nightMix: Math.max(0, 1 - (p - 0.86) / 0.14), sunsetMix: 0 };
  }

  function resizeCanvas() {
    const rect = deviceFrame.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width || window.innerWidth || 390));
    const h = Math.max(420, Math.round(rect.height || window.innerHeight || 760));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = w; state.height = h; state.dpr = dpr;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const margin = Math.max(24, Math.min(54, w * 0.11));
    state.roadLeft = margin; state.roadRight = w - margin;
    state.roadWidth = Math.max(160, state.roadRight - state.roadLeft);
    state.laneWidth = state.roadWidth / 3;
    state.laneCenters = [
      state.roadLeft + state.laneWidth * 0.5,
      state.roadLeft + state.laneWidth * 1.5,
      state.roadLeft + state.laneWidth * 2.5
    ];

    const activeCar = getCurrentCar();
    const carW = Math.max(38, Math.min(58, state.laneWidth * 0.54 * (activeCar.widthScale || 1)));
    const carH = Math.round(carW * 1.76 * (activeCar.lengthScale || 1));
    state.player.w = carW; state.player.h = carH;
    state.player.y = Math.round(h - Math.max(122, carH + 34));
    state.player.x = state.laneCenters[state.player.lane] ?? state.laneCenters[1];
  }

  function setSubModal(name) {
    state.activeSubModal = name;
    ui.garageModal.classList.toggle('open', name === 'garage');
    ui.mapsModal.classList.toggle('open', name === 'maps');
    if (name === 'garage') { state.inspectedCar = save.selectedCar; renderGarageUI(); }
    else if (name === 'maps') { state.inspectedMap = save.selectedMap; renderMapsUI(); }
    sound.syncMusicState();
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    state.activeSubModal = null;
    state.shakeTime = 0; state.shakePower = 0;
    ui.startModal.classList.toggle('open', nextPhase === 'menu');
    ui.pauseModal.classList.toggle('open', nextPhase === 'paused');
    ui.gameOverModal.classList.toggle('open', nextPhase === 'gameover');
    ui.garageModal.classList.remove('open');
    ui.mapsModal.classList.remove('open');

    if (nextPhase !== 'playing') {
      state.leftHeld = false; state.rightHeld = false;
      ui.btnLeft.classList.remove('pressed'); ui.btnRight.classList.remove('pressed');
    }
    if (nextPhase === 'menu') renderMenuSummary();
    else if (nextPhase === 'gameover') {
      ui.endScore.textContent = String(Math.floor(state.score));
      ui.endBest.textContent = String(save.bestScore);
      ui.endCoins.textContent = String(state.runCoins);
      ui.endNearMiss.textContent = String(state.nearMissCount);
    }
    sound.syncMusicState();
  }

  function renderMenuSummary() {
    const car = getCurrentCar();
    const map = getCurrentMap();
    const light = getEffectiveLighting();
    const lightLabels = { day: 'День', sunset: 'Закат', night: 'Ночь' };
    ui.menuCoins.textContent = `${save.totalCoins} 🪙`;
    ui.menuBest.textContent = `Рекорд: ${save.bestScore}`;
    ui.menuCarLabel.textContent = car.name;
    ui.menuMapLabel.textContent = `Трасса: ${map.name} · ${lightLabels[light.mode] || 'Авто'}`;
    ui.menuBonusTag.textContent = `Монеты ×${car.coinChanceMult.toFixed(2)}`;
  }

  function renderGarageUI() {
    const car = CARS[state.inspectedCar] || CARS.apex;
    const owned = save.ownedCars.includes(car.id);
    const selected = save.selectedCar === car.id;
    ui.garageCoins.textContent = `${save.totalCoins} 🪙`;
    ui.garageSelectedName.textContent = `В заезде: ${getCurrentCar().name}`;
    ui.garagePreviewTitle.textContent = `${car.name} · ${car.tag}`;
    ui.garagePreviewSpec.textContent = `Руль ${Math.round((car.laneSpeed / 18.2) * 100)}% · Монеты ×${car.coinChanceMult.toFixed(2)}`;

    ui.garageCarGrid.innerHTML = '';
    CAR_IDS.forEach((id) => {
      const item = CARS[id];
      const isOwned = save.ownedCars.includes(id);
      const isSelected = save.selectedCar === id;
      const isInspected = state.inspectedCar === id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `item-card${isInspected || isSelected ? ' selected' : ''}`;
      const tagClass = !isOwned ? 'item-tag price' : 'item-tag';
      const tagText = !isOwned ? `${item.price} 🪙` : isSelected ? 'В заезде' : 'Открыто';
      btn.innerHTML = `<div class="item-top"><span class="item-swatch" style="background: linear-gradient(90deg, ${item.bodyLight}, ${item.bodyDark});"></span><span class="${tagClass}">${tagText}</span></div><div class="item-name">${item.name}</div><div class="item-desc">${item.desc}</div>`;
      btn.addEventListener('click', () => {
        sound.ensureContext();
        state.inspectedCar = id;
        if (save.ownedCars.includes(id)) {
          save.selectedCar = id; saveState(save); resetPlayerVisuals(); sound.playLaneShift();
        }
        renderGarageUI(); renderMenuSummary(); sound.syncMusicState();
      });
      ui.garageCarGrid.appendChild(btn);
    });

    if (selected) { ui.btnGarageAction.textContent = 'ВЫБРАНО В ЗАЕЗД'; ui.btnGarageAction.disabled = false; }
    else if (owned) { ui.btnGarageAction.textContent = 'ВЫБРАТЬ АВТО'; ui.btnGarageAction.disabled = false; }
    else if (save.totalCoins >= car.price) { ui.btnGarageAction.textContent = `КУПИТЬ ЗА ${car.price} 🪙`; ui.btnGarageAction.disabled = false; }
    else { ui.btnGarageAction.textContent = `НУЖНО ${car.price} 🪙`; ui.btnGarageAction.disabled = true; }
  }

  function onGarageActionClick() {
    sound.ensureContext();
    const car = CARS[state.inspectedCar] || CARS.apex;
    if (save.ownedCars.includes(car.id)) { save.selectedCar = car.id; saveState(save); resetPlayerVisuals(); sound.playPowerup(); }
    else if (save.totalCoins >= car.price) { save.totalCoins -= car.price; save.ownedCars.push(car.id); save.selectedCar = car.id; saveState(save); resetPlayerVisuals(); sound.playPowerup(); }
    renderGarageUI(); renderMenuSummary(); updateHud(true); sound.syncMusicState();
  }

  function renderMapsUI() {
    const map = MAPS[state.inspectedMap] || MAPS[FIRST_MAP_ID];
    const owned = save.ownedMaps.includes(map.id);
    const selected = save.selectedMap === map.id;
    const light = getEffectiveLighting();
    const lightNames = { day: 'День', sunset: 'Закат', night: 'Ночь' };
    ui.mapsCoins.textContent = `${save.totalCoins} 🪙`;
    ui.mapsSelectedName.textContent = `В заезде: ${getCurrentMap().name}`;
    ui.mapPreviewTitle.textContent = map.name;
    ui.mapPreviewLight.textContent = `Освещение: ${lightNames[light.mode] || 'Авто'}`;

    ui.mapsGrid.innerHTML = '';
    MAP_IDS.forEach((id) => {
      const item = MAPS[id];
      if (!item) return;
      const isOwned = save.ownedMaps.includes(id);
      const isSelected = save.selectedMap === id;
      const isInspected = state.inspectedMap === id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `item-card${isInspected || isSelected ? ' selected' : ''}`;
      const tagClass = !isOwned ? 'item-tag price' : 'item-tag';
      const tagText = !isOwned ? `${item.price} 🪙` : isSelected ? 'Активна' : 'Открыта';
      btn.innerHTML = `<div class="item-top"><span class="item-swatch" style="background: linear-gradient(90deg, ${item.grassA}, ${item.roadTop});"></span><span class="${tagClass}">${tagText}</span></div><div class="item-name">${item.name}</div><div class="item-desc">${item.desc}</div>`;
      btn.addEventListener('click', () => {
        sound.ensureContext();
        state.inspectedMap = id;
        if (save.ownedMaps.includes(id)) {
          save.selectedMap = id; saveState(save); sound.playLaneShift();
        }
        renderMapsUI(); renderMenuSummary(); sound.syncMusicState();
      });
      ui.mapsGrid.appendChild(btn);
    });

    if (selected) { ui.btnMapAction.textContent = 'ТРАССА ВЫБРАНА'; ui.btnMapAction.disabled = false; }
    else if (owned) { ui.btnMapAction.textContent = 'ВЫБРАТЬ ТРАССУ'; ui.btnMapAction.disabled = false; }
    else if (save.totalCoins >= map.price) { ui.btnMapAction.textContent = `КУПИТЬ ЗА ${map.price} 🪙`; ui.btnMapAction.disabled = false; }
    else { ui.btnMapAction.textContent = `НУЖНО ${map.price} 🪙`; ui.btnMapAction.disabled = true; }
  }

  function onMapActionClick() {
    sound.ensureContext();
    const map = MAPS[state.inspectedMap] || MAPS[FIRST_MAP_ID];
    if (save.ownedMaps.includes(map.id)) { save.selectedMap = map.id; saveState(save); sound.playPowerup(); }
    else if (save.totalCoins >= map.price) { save.totalCoins -= map.price; save.ownedMaps.push(map.id); save.selectedMap = map.id; saveState(save); sound.playPowerup(); }
    renderMapsUI(); renderMenuSummary(); sound.syncMusicState();
  }

  function resetPlayerVisuals() {
    const activeCar = getCurrentCar();
    const carW = Math.max(38, Math.min(58, state.laneWidth * 0.54 * (activeCar.widthScale || 1)));
    const carH = Math.round(carW * 1.76 * (activeCar.lengthScale || 1));
    state.player.w = carW; state.player.h = carH;
    state.player.y = Math.round(state.height - Math.max(122, carH + 34));
    state.player.lane = Math.max(0, Math.min(2, state.player.lane));
    state.player.x = state.laneCenters[state.player.lane] ?? state.width * 0.5;
    state.player.tilt = 0;
  }

  function startNewRun() {
    sound.ensureContext();
    const car = getCurrentCar();
    resetPlayerVisuals();
    state.baseSpeed = 325 + car.speedAdd; state.maxBaseSpeed = 740 + car.speedAdd;
    state.speed = state.baseSpeed; state.distance = 0;
    state.shakeTime = 0; state.shakePower = 0; state.flashAlpha = 0;
    state.score = 0; state.runCoins = 0; state.nearMissCount = 0;
    state.combo = 1; state.comboTimer = 0;
    state.turboCharge = 0; state.turboActive = false; state.turboTimer = 0;
    state.shieldActive = false; state.magnetTimer = 0;
    state.trafficCooldown = 0.7; state.coinCooldown = 1.6; state.powerupCooldown = 9.5;
    state.player.lane = 1;
    state.player.x = state.laneCenters[1] ?? state.width * 0.5;
    state.player.tilt = 0; state.player.invulnTimer = 0.6; state.player.nearMissCooldown = 0;
    state.traffic = []; state.coins = []; state.powerups = []; state.particles = []; state.popups = []; state.tireMarks = [];
    setPhase('playing'); updateHud(true); sound.playLaneShift();
  }

  function shiftLane(delta) {
    if (state.phase !== 'playing' || state.activeSubModal) return;
    const nextLane = Math.max(0, Math.min(2, state.player.lane + delta));
    if (nextLane !== state.player.lane) { state.player.lane = nextLane; sound.playLaneShift(); }
  }

  function activateTurbo() {
    if (state.phase !== 'playing' || state.activeSubModal) return;
    if (state.turboCharge >= 100 && !state.turboActive) {
      state.turboCharge = 0; state.turboActive = true; state.turboTimer = state.turboDuration;
      state.flashAlpha = 0.2; state.shakeTime = 0.12; state.shakePower = 3;
      spawnPopup(state.player.x, state.player.y - 36, 'ТУРБО ОВЕРДРАЙВ!', '#fde047');
      spawnBurst(state.player.x, state.player.y + state.player.h * 0.4, '#fbbf24', 16);
      sound.playTurbo(); updateHud(true);
    }
  }

  function addCombo(amount = 1) { state.combo = Math.min(12, state.combo + amount); state.comboTimer = state.comboMax; }
  function addTurboCharge(amount) { if (!state.turboActive) state.turboCharge = Math.min(100, state.turboCharge + amount * getCurrentCar().odGain); }
  function spawnPopup(x, y, text, color = '#ffffff') { state.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 }); }
  function spawnBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 70 + Math.random() * 190;
      state.particles.push({ x, y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 35, size: 3 + Math.random() * 3.5, color, life: 0.35 + Math.random() * 0.3, maxLife: 0.65 });
    }
  }

  function isLaneClearForSpawn(lane, yPos, minGap) {
    for (let i = 0; i < state.traffic.length; i++) if (state.traffic[i].lane === lane && Math.abs(state.traffic[i].y - yPos) < minGap) return false;
    return true;
  }

  function getSafeSpawnLanes(yPos, minGap) {
    const freeNow = [0, 1, 2].filter((ln) => isLaneClearForSpawn(ln, yPos, minGap));
    if (freeNow.length <= 1) return [];
    const recentlyOccupied = new Set();
    for (let i = 0; i < state.traffic.length; i++) if (state.traffic[i].y > -280 && state.traffic[i].y < 60) recentlyOccupied.add(state.traffic[i].lane);
    return freeNow.filter((ln) => !(recentlyOccupied.size >= 2 && !recentlyOccupied.has(ln)));
  }

  function createTrafficCar(lane, yTopOffset = -24) {
    const proto = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
    const pal = proto.palettes[Math.floor(Math.random() * proto.palettes.length)];
    const w = Math.max(36, Math.min(54, state.laneWidth * proto.wRatio * 0.72));
    const h = Math.round(w * (proto.hRatio / proto.wRatio) * 0.62);
    return { lane, x: state.laneCenters[lane], y: yTopOffset - h * 0.5, w, h, speedMult: proto.speedMult + (Math.random() - 0.5) * 0.08, kind: proto.kind, topColor: pal.top, botColor: pal.bot, glassColor: pal.glass, nearMissed: false, smashed: false };
  }

  function spawnTrafficRow() {
    const trafficRamp = Math.min(1, state.distance / 16000);
    const minGap = Math.max(175, 250 - trafficRamp * 75);
    const safeLanes = getSafeSpawnLanes(-120, minGap);
    if (safeLanes.length === 0) return;
    const chosenLane = safeLanes[Math.floor(Math.random() * safeLanes.length)];
    state.traffic.push(createTrafficCar(chosenLane, -24));
    const remaining = safeLanes.filter((ln) => ln !== chosenLane);
    if (remaining.length >= 1 && Math.random() < 0.06 + trafficRamp * 0.34) {
      state.traffic.push(createTrafficCar(remaining[Math.floor(Math.random() * remaining.length)], -96 - Math.random() * 48));
    }
  }

  function isCoinOverlappingTraffic(cx, cy, radius) {
    for (let i = 0; i < state.traffic.length; i++) {
      const car = state.traffic[i];
      if (Math.abs(cx - car.x) < car.w * 0.5 + radius + 6 && Math.abs(cy - car.y) < car.h * 0.5 + radius + 8) return true;
    }
    return false;
  }

  function spawnCoinPattern() {
    const car = getCurrentCar();
    if (Math.random() > 0.68 * Math.min(1.35, car.coinChanceMult)) return;
    const candidateLanes = [0, 1, 2].filter((ln) => {
      const lx = state.laneCenters[ln];
      return !isCoinOverlappingTraffic(lx, -30, 22) && !isCoinOverlappingTraffic(lx, -110, 22);
    });
    if (candidateLanes.length === 0) return;
    const lane = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
    const count = Math.random() < 0.72 ? 1 : 2;
    const homeX = state.laneCenters[lane];
    for (let i = 0; i < count; i++) {
      const yPos = -28 - i * 56;
      if (!isCoinOverlappingTraffic(homeX, yPos, 18)) {
        state.coins.push({ lane, homeX, x: homeX, y: yPos, vx: 0, vy: 0, r: 12, phase: Math.random() * Math.PI * 2, magnetized: false });
      }
    }
  }

  function spawnPowerup() {
    const lane = Math.floor(Math.random() * 3);
    const x = state.laneCenters[lane];
    const y = -36;
    if (!isCoinOverlappingTraffic(x, y, 24)) {
      state.powerups.push({ type: Math.random() < 0.52 ? 'shield' : 'magnet', lane, x, y, r: 17, bob: Math.random() * Math.PI * 2 });
    }
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh, shrink = 0.84) {
    return Math.abs(ax - bx) < (aw * shrink + bw * shrink) * 0.5 && Math.abs(ay - by) < (ah * shrink + bh * shrink) * 0.5;
  }

  function finishRun(reasonTitle, reasonSub) {
    if (state.phase === 'gameover') return;
    state.shakeTime = 0; state.shakePower = 0;
    const finalScore = Math.floor(state.score);
    if (finalScore > save.bestScore) save.bestScore = finalScore;
    saveState(save); updateHud(true);
    ui.gameOverTitle.textContent = reasonTitle; ui.gameOverSubtitle.textContent = reasonSub;
    ui.endScore.textContent = String(finalScore); ui.endBest.textContent = String(save.bestScore);
    ui.endCoins.textContent = String(state.runCoins); ui.endNearMiss.textContent = String(state.nearMissCount);
    setPhase('gameover');
  }

  function updateGame(dt) {
    const car = getCurrentCar();
    state.worldTime += dt;
    if (save.themeMode === 'auto') state.dayCycle = (state.dayCycle + dt * 0.0085) % 1;
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 0.9);

    const speedProgress = Math.min(1, state.distance / 18000);
    const targetBaseSpeed = state.baseSpeed + (state.maxBaseSpeed - state.baseSpeed) * speedProgress;
    if (state.turboActive) {
      state.turboTimer -= dt;
      state.speed += (targetBaseSpeed * 1.48 - state.speed) * Math.min(1, dt * 8);
      if (state.turboTimer <= 0) { state.turboActive = false; state.turboTimer = 0; }
    } else {
      state.speed += (targetBaseSpeed - state.speed) * Math.min(1, dt * 3.5);
    }

    if (state.combo > 1) { state.comboTimer -= dt; if (state.comboTimer <= 0) { state.combo = 1; state.comboTimer = 0; } }
    const wasMagnetOn = state.magnetTimer > 0;
    if (state.magnetTimer > 0) state.magnetTimer = Math.max(0, state.magnetTimer - dt);
    const magnetActive = state.magnetTimer > 0;

    const p = state.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.nearMissCooldown > 0) p.nearMissCooldown = Math.max(0, p.nearMissCooldown - dt);

    const targetX = state.laneCenters[p.lane] ?? state.width * 0.5;
    const prevX = p.x;
    p.x += (targetX - p.x) * (1 - Math.exp(-car.laneSpeed * dt));
    const vx = (p.x - prevX) / Math.max(0.001, dt);
    const desiredTilt = Math.max(-car.tiltMax, Math.min(car.tiltMax, (vx / 620) * car.tiltMax));
    p.tilt += (desiredTilt - p.tilt) * Math.min(1, dt * 14);

    const dz = state.speed * dt;
    state.distance += dz;
    state.score += dz * 0.042 * state.combo * (state.turboActive ? 1.45 : 1.0);
    addTurboCharge(dt * 1.35);

    if (Math.abs(p.x - targetX) > 6 && Math.random() < 0.65) state.tireMarks.push({ x: p.x, y: p.y + p.h * 0.36, w: p.w * 0.72, alpha: 0.24 });
    for (let i = state.tireMarks.length - 1; i >= 0; i--) {
      const tm = state.tireMarks[i]; tm.y += state.speed * dt; tm.alpha -= dt * 0.55;
      if (tm.alpha <= 0 || tm.y > state.height + 40) state.tireMarks.splice(i, 1);
    }

    state.trafficCooldown -= dt;
    if (state.trafficCooldown <= 0) {
      spawnTrafficRow();
      const pace = Math.max(0.46, 1.24 - Math.min(1, state.distance / 16000) * 0.72);
      state.trafficCooldown = pace * (0.88 + Math.random() * 0.3);
    }
    state.coinCooldown -= dt;
    if (state.coinCooldown <= 0) { spawnCoinPattern(); state.coinCooldown = 1.45 + Math.random() * 0.85; }
    state.powerupCooldown -= dt;
    if (state.powerupCooldown <= 0) { spawnPowerup(); state.powerupCooldown = 9.5 + Math.random() * 4.5; }

    for (let i = state.traffic.length - 1; i >= 0; i--) {
      const tr = state.traffic[i];
      tr.y += Math.max(120, state.speed - state.baseSpeed * 0.45 * tr.speedMult) * dt;
      if (!tr.smashed && !tr.nearMissed && tr.lane !== p.lane && p.nearMissCooldown <= 0) {
        const horizGap = Math.abs(tr.x - p.x) - (tr.w + p.w) * 0.5;
        if (tr.y > p.y - tr.h * 0.25 && tr.y < p.y + p.h * 0.95 && horizGap >= 2 && horizGap <= state.laneWidth * 0.42) {
          tr.nearMissed = true; p.nearMissCooldown = 1.15; state.nearMissCount += 1;
          addCombo(1); addTurboCharge(6.5); state.score += 35 * state.combo;
          spawnPopup(p.x, p.y - 44, `NEAR MISS +${Math.round(35 * state.combo)}`, '#67e8f9');
          sound.playNearMiss();
        }
      }
      if (!tr.smashed && rectsOverlap(p.x, p.y, p.w, p.h, tr.x, tr.y, tr.w, tr.h, 0.82)) {
        if (state.turboActive) {
          tr.smashed = true; addCombo(1); state.score += 60 * state.combo;
          state.shakeTime = 0.12; state.shakePower = 3.5;
          spawnBurst(tr.x, tr.y, '#fbbf24', 16); spawnPopup(tr.x, tr.y - 24, 'ТАРАН!', '#fde047');
          sound.playShieldBreak(); state.traffic.splice(i, 1); continue;
        } else if (state.shieldActive) {
          state.shieldActive = false; p.invulnTimer = 1.1; tr.smashed = true;
          state.shakeTime = 0.12; state.shakePower = 3.5;
          spawnBurst(p.x, p.y, '#22d3ee', 16); spawnPopup(p.x, p.y - 34, 'ЩИТ СПАС!', '#67e8f9');
          sound.playShieldBreak(); state.traffic.splice(i, 1); continue;
        } else if (p.invulnTimer <= 0) {
          spawnBurst(p.x, p.y, '#fb7185', 22); sound.playCrash();
          finishRun('Столкновение!', 'Будь внимательнее на встречных полосах.'); return;
        }
      }
      if (tr.y > state.height + tr.h + 90) state.traffic.splice(i, 1);
    }

    for (let i = state.coins.length - 1; i >= 0; i--) {
      const c = state.coins[i]; c.phase += dt * 5.2; c.y += state.speed * dt; c.homeX = state.laneCenters[c.lane] ?? c.homeX;
      const dx = p.x - c.x, dy = p.y - c.y, dist = Math.hypot(dx, dy);
      if (magnetActive && dist < Math.max(150, state.laneWidth * 1.9)) {
        c.magnetized = true; const inv = 1 / Math.max(1, dist);
        c.x += dx * inv * 520 * dt; c.y += dy * inv * 520 * 0.45 * dt;
      } else if (c.magnetized || wasMagnetOn || Math.abs(c.x - c.homeX) > 0.5) {
        c.x += (c.homeX - c.x) * (1 - Math.exp(-9.5 * dt));
        if (Math.abs(c.x - c.homeX) < 1.2) { c.x = c.homeX; c.magnetized = false; }
      } else c.x = c.homeX;

      for (let j = 0; j < state.traffic.length; j++) {
        const tr = state.traffic[j], halfW = tr.w * 0.5 + c.r + 3, halfH = tr.h * 0.5 + c.r + 4;
        if (Math.abs(c.x - tr.x) < halfW && Math.abs(c.y - tr.y) < halfH) {
          c.x = Math.max(state.roadLeft + c.r + 4, Math.min(state.roadRight - c.r - 4, tr.x + (c.x <= tr.x ? -1 : 1) * (halfW + 3)));
          if (c.y < tr.y) c.y = tr.y - halfH - 2;
        }
      }
      if (dist < Math.max(p.w, p.h) * 0.54 + c.r) {
        state.runCoins += 1; save.totalCoins += 1; saveState(save);
        addCombo(0.5); addTurboCharge(4.5); state.score += 15 * state.combo;
        spawnBurst(c.x, c.y, '#fbbf24', 8); spawnPopup(c.x, c.y - 16, '+1 🪙', '#fde047');
        sound.playCoin(Math.round(state.combo)); state.coins.splice(i, 1); continue;
      }
      if (c.y > state.height + 60) state.coins.splice(i, 1);
    }

    for (let i = state.powerups.length - 1; i >= 0; i--) {
      const pw = state.powerups[i]; pw.bob += dt * 4.5; pw.y += state.speed * dt; pw.x = state.laneCenters[pw.lane] ?? pw.x;
      if (Math.hypot(p.x - pw.x, p.y - pw.y) < Math.max(p.w, p.h) * 0.58 + pw.r) {
        if (pw.type === 'shield') { state.shieldActive = true; spawnPopup(pw.x, pw.y - 24, 'ЩИТ АКТИВЕН', '#67e8f9'); spawnBurst(pw.x, pw.y, '#22d3ee', 14); }
        else { state.magnetTimer = state.magnetDuration; spawnPopup(pw.x, pw.y - 24, 'МАГНИТ!', '#fda4af'); spawnBurst(pw.x, pw.y, '#fb7185', 14); }
        addTurboCharge(8); sound.playPowerup(); state.powerups.splice(i, 1); continue;
      }
      if (pw.y > state.height + 60) state.powerups.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) { const pt = state.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; if (pt.life <= 0) state.particles.splice(i, 1); }
    for (let i = state.popups.length - 1; i >= 0; i--) { const pop = state.popups[i]; pop.y -= 42 * dt; pop.life -= dt; if (pop.life <= 0) state.popups.splice(i, 1); }
  }

  function drawSceneryLayer(targetCtx, w, h, roadLeft, roadRight, mapCfg, light, scrollOffset) {
    const { nightMix, sunsetMix } = light;
    let skyTop = '#5b9bd5', skyBot = '#cfe6f7';
    if (mapCfg.scenery === 'winter') { skyTop = '#4b79a1'; skyBot = '#dcebf7'; }
    else if (mapCfg.scenery === 'canyon') { skyTop = '#6d8fb0'; skyBot = '#f2c69b'; }
    else if (mapCfg.scenery === 'coast') { skyTop = '#3b82c4'; skyBot = '#d7effa'; }
    else if (mapCfg.scenery === 'neocity') { skyTop = '#1e293b'; skyBot = '#3b4f73'; }
    if (sunsetMix > 0.01) { skyTop = '#3b3561'; skyBot = '#e89068'; }
    if (nightMix > 0.55) { skyTop = '#0c1324'; skyBot = '#1c2b4a'; }

    const skyGrad = targetCtx.createLinearGradient(0, 0, 0, h * 0.24);
    skyGrad.addColorStop(0, skyTop); skyGrad.addColorStop(1, skyBot);
    targetCtx.fillStyle = skyGrad; targetCtx.fillRect(0, 0, w, h);

    targetCtx.fillStyle = mapCfg.grassA;
    targetCtx.fillRect(0, 0, roadLeft, h); targetCtx.fillRect(roadRight, 0, w - roadLeft, h);

    const stripeH = 68;
    const offset = ((scrollOffset % stripeH) + stripeH) % stripeH;
    targetCtx.fillStyle = mapCfg.grassB;
    for (let y = offset - stripeH; y < h + stripeH; y += stripeH) {
      targetCtx.fillRect(0, y, roadLeft, stripeH * 0.45);
      targetCtx.fillRect(roadRight, y, w - roadRight, stripeH * 0.45);
    }

    if (mapCfg.scenery === 'winter') {
      let treeIdx = 0;
      for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 1.15) {
        const drawTree = (tx, ty, withLights) => {
          targetCtx.fillStyle = '#5c3a21';
          targetCtx.fillRect(tx - 2, ty + 6, 4, 4);
          targetCtx.fillStyle = '#1f5c43';
          targetCtx.beginPath();
          targetCtx.moveTo(tx, ty - 15);
          targetCtx.lineTo(tx - 10, ty + 6);
          targetCtx.lineTo(tx + 10, ty + 6);
          targetCtx.closePath();
          targetCtx.fill();

          targetCtx.fillStyle = 'rgba(248, 250, 252, 0.72)';
          targetCtx.beginPath();
          targetCtx.moveTo(tx, ty - 15);
          targetCtx.lineTo(tx - 6, ty - 4);
          targetCtx.lineTo(tx + 6, ty - 4);
          targetCtx.closePath();
          targetCtx.fill();

          if (withLights) {
            targetCtx.fillStyle = '#fde047';
            targetCtx.beginPath();
            targetCtx.arc(tx - 3, ty - 1, 1.8, 0, Math.PI * 2);
            targetCtx.fill();
            targetCtx.fillStyle = '#fda4af';
            targetCtx.beginPath();
            targetCtx.arc(tx + 3, ty + 2, 1.8, 0, Math.PI * 2);
            targetCtx.fill();
          }
        };
        if (roadLeft >= 20) drawTree(roadLeft * 0.45, y + 14, treeIdx % 2 === 0);
        if (w - roadRight >= 20) drawTree(roadRight + (w - roadRight) * 0.55, y + 36, treeIdx % 2 === 1);
        treeIdx++;
      }
    } else if (mapCfg.scenery === 'coast') {
      targetCtx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 0.5) {
        targetCtx.fillRect(0, y, Math.max(10, roadLeft - 14), 12);
        targetCtx.fillRect(roadRight + 14, y + 18, Math.max(10, w - roadRight - 14), 12);
      }
    } else if (mapCfg.scenery === 'canyon') {
      targetCtx.fillStyle = 'rgba(68, 34, 20, 0.28)';
      for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 1.4) {
        targetCtx.beginPath();
        targetCtx.roundRect(4, y, Math.max(12, roadLeft - 14), 26, 6);
        targetCtx.roundRect(roadRight + 10, y + 24, Math.max(12, w - roadRight - 14), 26, 6);
        targetCtx.fill();
      }
    } else if (mapCfg.scenery === 'neocity') {
      for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 1.2) {
        targetCtx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        targetCtx.fillRect(4, y, Math.max(10, roadLeft - 13), 42);
        targetCtx.fillRect(roadRight + 9, y + 16, Math.max(10, w - roadRight - 13), 42);
        if (nightMix > 0.25) {
          targetCtx.fillStyle = 'rgba(125, 211, 252, 0.28)';
          if (roadLeft > 22) { targetCtx.fillRect(9, y + 8, 5, 5); targetCtx.fillRect(9, y + 20, 5, 5); }
          if (w - roadRight > 22) { targetCtx.fillRect(roadRight + 14, y + 24, 5, 5); targetCtx.fillRect(roadRight + 14, y + 36, 5, 5); }
        }
      }
    } else {
      for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 1.35) {
        if (roadLeft >= 24) {
          targetCtx.fillStyle = 'rgba(20, 83, 45, 0.42)';
          targetCtx.beginPath(); targetCtx.arc(roadLeft * 0.45, y + 18, Math.min(14, roadLeft * 0.28), 0, Math.PI * 2); targetCtx.fill();
        }
        if (w - roadRight >= 24) {
          targetCtx.fillStyle = 'rgba(20, 83, 45, 0.42)';
          targetCtx.beginPath(); targetCtx.arc(roadRight + (w - roadRight) * 0.55, y + 42, Math.min(14, (w - roadRight) * 0.28), 0, Math.PI * 2); targetCtx.fill();
        }
      }
    }

    const roadW = roadRight - roadLeft;
    const roadGrad = targetCtx.createLinearGradient(0, 0, 0, h);
    roadGrad.addColorStop(0, mapCfg.roadTop); roadGrad.addColorStop(1, mapCfg.roadBot);
    targetCtx.fillStyle = roadGrad; targetCtx.fillRect(roadLeft, 0, roadW, h);

    const curbW = Math.max(5, Math.min(9, roadW * 0.025));
    for (let y = offset - stripeH; y < h + stripeH; y += stripeH * 0.5) {
      const isA = Math.floor((y + scrollOffset) / (stripeH * 0.5)) % 2 === 0;
      targetCtx.fillStyle = isA ? mapCfg.curbA : mapCfg.curbB;
      targetCtx.globalAlpha = 0.55;
      targetCtx.fillRect(roadLeft, y, curbW, stripeH * 0.5);
      targetCtx.fillRect(roadRight - curbW, y, curbW, stripeH * 0.5);
    }
    targetCtx.globalAlpha = 1;

    targetCtx.strokeStyle = mapCfg.edge; targetCtx.lineWidth = 2;
    targetCtx.beginPath();
    targetCtx.moveTo(roadLeft + curbW + 2, 0); targetCtx.lineTo(roadLeft + curbW + 2, h);
    targetCtx.moveTo(roadRight - curbW - 2, 0); targetCtx.lineTo(roadRight - curbW - 2, h);
    targetCtx.stroke();

    const laneW = roadW / 3, dashH = 34, gapH = 44, period = dashH + gapH;
    const dashOffset = ((scrollOffset % period) + period) % period;
    targetCtx.fillStyle = mapCfg.line;
    for (let laneDiv = 1; laneDiv <= 2; laneDiv++) {
      const lx = roadLeft + laneW * laneDiv - 1.5;
      for (let y = dashOffset - period; y < h + period; y += period) {
        targetCtx.beginPath(); targetCtx.roundRect(lx, y, 3, dashH, 2); targetCtx.fill();
      }
    }

    if (mapCfg.scenery === 'winter') {
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let i = 0; i < 24; i++) {
        const sx = (((i * 97 + Math.sin(state.worldTime * 1.2 + i) * 16) % w) + w) % w;
        const sy = (((i * 61 + state.worldTime * 78 + scrollOffset * 0.22) % h) + h) % h;
        targetCtx.beginPath();
        targetCtx.arc(sx, sy, i % 3 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
        targetCtx.fill();
      }
    }
  }

  function drawDetailedCar(targetCtx, opts) {
    const {
      x, y, w, h, tilt = 0,
      shape = 'fastback',
      bodyLight, bodyDark, accent = '#e2e8f0',
      glassTop = '#e0f2fe', glassBot = '#0f172a', caliper = '#38bdf8',
      isPlayer = false, wheelSpin = 0, turboOn = false, shieldOn = false, nightMix = 0
    } = opts;

    targetCtx.save();
    targetCtx.translate(x, y);
    targetCtx.rotate(tilt);

    // Тень под кузовом с учётом формы авто
    targetCtx.fillStyle = 'rgba(2, 6, 15, 0.44)';
    targetCtx.beginPath();
    if (shape === 'muscle') {
      targetCtx.roundRect(-w * 0.52, -h * 0.45 + 6, w * 1.04, h * 0.92, w * 0.14);
    } else if (shape === 'roadster') {
      targetCtx.roundRect(-w * 0.46, -h * 0.48 + 6, w * 0.92, h * 0.96, [w * 0.45, w * 0.45, w * 0.16, w * 0.16]);
    } else if (shape === 'hypercar') {
      targetCtx.moveTo(0, -h * 0.51 + 6);
      targetCtx.lineTo(w * 0.5, h * 0.14 + 6);
      targetCtx.lineTo(w * 0.42, h * 0.46 + 6);
      targetCtx.lineTo(-w * 0.42, h * 0.46 + 6);
      targetCtx.lineTo(-w * 0.5, h * 0.14 + 6);
      targetCtx.closePath();
    } else {
      targetCtx.roundRect(-w * 0.52, -h * 0.44 + 6, w * 1.04, h * 0.92, w * 0.28);
    }
    targetCtx.fill();

    // Колёса
    const wheelW = Math.max(6, w * 0.17);
    const wheelH = Math.max(14, h * 0.22);
    const frontX = shape === 'muscle' ? w * 0.5 : w * 0.47;
    const rearX = shape === 'muscle' ? w * 0.51 : w * 0.48;
    [
      { wx: -frontX, wy: -h * 0.27, front: true },
      { wx: frontX - wheelW, wy: -h * 0.27, front: true },
      { wx: -rearX, wy: h * 0.26 - wheelH * 0.5, front: false },
      { wx: rearX - wheelW, wy: h * 0.26 - wheelH * 0.5, front: false }
    ].forEach((wp) => {
      targetCtx.save();
      targetCtx.translate(wp.wx + wheelW * 0.5, wp.wy + wheelH * 0.5);
      if (wp.front && isPlayer) targetCtx.rotate(tilt * 0.65);
      targetCtx.fillStyle = '#0b0f19';
      targetCtx.beginPath();
      targetCtx.roundRect(-wheelW * 0.5, -wheelH * 0.5, wheelW, wheelH, 3);
      targetCtx.fill();
      targetCtx.fillStyle = '#273043';
      targetCtx.fillRect(-wheelW * 0.34, ((wheelSpin * 18) % 6) - 3 - 1.5, wheelW * 0.68, 3);
      targetCtx.fillStyle = caliper;
      targetCtx.fillRect(-wheelW * 0.28, -wheelH * 0.16, wheelW * 0.56, wheelH * 0.32);
      targetCtx.restore();
    });

    // Боковые зеркала
    const mirrorW = w * 0.15;
    const mirrorH = h * 0.085;
    const mirrorY = shape === 'roadster' ? -h * 0.07 : -h * 0.14;
    targetCtx.fillStyle = bodyDark;
    targetCtx.beginPath();
    targetCtx.roundRect(-w * 0.48 - mirrorW * 0.75, mirrorY, mirrorW, mirrorH, 3);
    targetCtx.roundRect(w * 0.48 - mirrorW * 0.25, mirrorY, mirrorW, mirrorH, 3);
    targetCtx.fill();

    // Основной силуэт кузова в зависимости от модели
    const bodyGrad = targetCtx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    bodyGrad.addColorStop(0, bodyDark);
    bodyGrad.addColorStop(0.28, bodyLight);
    bodyGrad.addColorStop(0.72, bodyLight);
    bodyGrad.addColorStop(1, bodyDark);
    targetCtx.fillStyle = bodyGrad;

    targetCtx.beginPath();
    if (shape === 'muscle') {
      // Широкий классический маслкар с выраженными углами
      targetCtx.roundRect(-w * 0.48, -h * 0.48, w * 0.96, h * 0.96, [w * 0.12, w * 0.12, w * 0.1, w * 0.1]);
    } else if (shape === 'roadster') {
      // Вытянутый родстер с заострённым капотом
      targetCtx.moveTo(0, -h * 0.51);
      targetCtx.quadraticCurveTo(w * 0.42, -h * 0.42, w * 0.45, -h * 0.05);
      targetCtx.lineTo(w * 0.44, h * 0.45);
      targetCtx.quadraticCurveTo(0, h * 0.49, -w * 0.44, h * 0.45);
      targetCtx.lineTo(-w * 0.45, -h * 0.05);
      targetCtx.quadraticCurveTo(-w * 0.42, -h * 0.42, 0, -h * 0.51);
      targetCtx.closePath();
    } else if (shape === 'hypercar') {
      // Агрессивный стреловидный гиперкар с боковыми скулами
      targetCtx.moveTo(0, -h * 0.52);
      targetCtx.lineTo(w * 0.47, -h * 0.08);
      targetCtx.lineTo(w * 0.5, h * 0.22);
      targetCtx.lineTo(w * 0.42, h * 0.47);
      targetCtx.lineTo(-w * 0.42, h * 0.47);
      targetCtx.lineTo(-w * 0.5, h * 0.22);
      targetCtx.lineTo(-w * 0.47, -h * 0.08);
      targetCtx.closePath();
    } else {
      // Плавный фастбэк / купе
      targetCtx.roundRect(-w * 0.46, -h * 0.48, w * 0.92, h * 0.96, [w * 0.34, w * 0.34, w * 0.18, w * 0.18]);
    }
    targetCtx.fill();
    targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    targetCtx.lineWidth = 1.2;
    targetCtx.stroke();

    // Уникальные элементы формы по типам авто
    if (shape === 'muscle') {
      // Двойные гоночные полосы и воздухозаборник на капоте
      targetCtx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      targetCtx.fillRect(-w * 0.2, -h * 0.47, w * 0.08, h * 0.94);
      targetCtx.fillRect(w * 0.12, -h * 0.47, w * 0.08, h * 0.94);
      targetCtx.fillStyle = bodyDark;
      targetCtx.beginPath();
      targetCtx.roundRect(-w * 0.14, -h * 0.36, w * 0.28, h * 0.11, 3);
      targetCtx.fill();
    } else if (shape === 'roadster') {
      // Центральный гребень на капоте и дуги безопасности за сиденьями
      targetCtx.strokeStyle = accent;
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.moveTo(0, -h * 0.45);
      targetCtx.lineTo(0, -h * 0.18);
      targetCtx.stroke();

      targetCtx.fillStyle = bodyDark;
      targetCtx.beginPath();
      targetCtx.arc(-w * 0.16, h * 0.16, w * 0.08, 0, Math.PI * 2);
      targetCtx.arc(w * 0.16, h * 0.16, w * 0.08, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (shape === 'hypercar') {
      // Боковые воздухозаборники и карбоновые акценты
      targetCtx.fillStyle = 'rgba(9, 13, 26, 0.55)';
      targetCtx.beginPath();
      targetCtx.moveTo(-w * 0.45, -h * 0.04);
      targetCtx.lineTo(-w * 0.32, h * 0.06);
      targetCtx.lineTo(-w * 0.35, h * 0.26);
      targetCtx.lineTo(-w * 0.47, h * 0.2);
      targetCtx.closePath();
      targetCtx.moveTo(w * 0.45, -h * 0.04);
      targetCtx.lineTo(w * 0.32, h * 0.06);
      targetCtx.lineTo(w * 0.35, h * 0.26);
      targetCtx.lineTo(w * 0.47, h * 0.2);
      targetCtx.closePath();
      targetCtx.fill();
    } else {
      // Линии капота фастбэка
      targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      targetCtx.lineWidth = 1.25;
      targetCtx.beginPath();
      targetCtx.moveTo(-w * 0.18, -h * 0.42); targetCtx.lineTo(-w * 0.22, -h * 0.23);
      targetCtx.moveTo(w * 0.18, -h * 0.42); targetCtx.lineTo(w * 0.22, -h * 0.23);
      targetCtx.stroke();
    }

    // Лобовое стекло / кокпит
    const windGrad = targetCtx.createLinearGradient(0, -h * 0.22, 0, -h * 0.04);
    windGrad.addColorStop(0, glassTop);
    windGrad.addColorStop(1, glassBot);
    targetCtx.fillStyle = windGrad;
    targetCtx.beginPath();
    if (shape === 'hypercar') {
      targetCtx.moveTo(-w * 0.34, -h * 0.23);
      targetCtx.lineTo(w * 0.34, -h * 0.23);
      targetCtx.lineTo(w * 0.24, -h * 0.05);
      targetCtx.lineTo(-w * 0.24, -h * 0.05);
    } else if (shape === 'roadster') {
      targetCtx.moveTo(-w * 0.3, -h * 0.13);
      targetCtx.lineTo(w * 0.3, -h * 0.13);
      targetCtx.lineTo(w * 0.26, -h * 0.05);
      targetCtx.lineTo(-w * 0.26, -h * 0.05);
    } else {
      targetCtx.moveTo(-w * 0.35, -h * 0.21);
      targetCtx.lineTo(w * 0.35, -h * 0.21);
      targetCtx.lineTo(w * 0.3, -h * 0.05);
      targetCtx.lineTo(-w * 0.3, -h * 0.05);
    }
    targetCtx.closePath();
    targetCtx.fill();

    // Крыша или открытый салон родстера
    if (shape === 'roadster') {
      targetCtx.fillStyle = '#1e293b';
      targetCtx.beginPath();
      targetCtx.roundRect(-w * 0.28, -h * 0.05, w * 0.56, h * 0.26, w * 0.08);
      targetCtx.fill();
      targetCtx.fillStyle = accent;
      targetCtx.fillRect(-w * 0.04, -h * 0.02, w * 0.08, h * 0.14);
    } else {
      const roofGrad = targetCtx.createLinearGradient(0, -h * 0.06, 0, h * 0.24);
      roofGrad.addColorStop(0, bodyLight);
      roofGrad.addColorStop(1, bodyDark);
      targetCtx.fillStyle = roofGrad;
      targetCtx.beginPath();
      if (shape === 'hypercar') {
        targetCtx.roundRect(-w * 0.24, -h * 0.06, w * 0.48, h * 0.28, w * 0.16);
      } else if (shape === 'muscle') {
        targetCtx.roundRect(-w * 0.34, -h * 0.06, w * 0.68, h * 0.28, w * 0.06);
      } else {
        targetCtx.roundRect(-w * 0.32, -h * 0.06, w * 0.64, h * 0.3, w * 0.12);
      }
      targetCtx.fill();
    }

    // Заднее стекло
    if (shape !== 'roadster') {
      targetCtx.fillStyle = glassBot;
      targetCtx.beginPath();
      targetCtx.moveTo(-w * 0.28, h * 0.22);
      targetCtx.lineTo(w * 0.28, h * 0.22);
      targetCtx.lineTo(w * 0.33, h * 0.33);
      targetCtx.lineTo(-w * 0.33, h * 0.33);
      targetCtx.closePath();
      targetCtx.fill();
    }

    // Антикрыло / спойлер у игрока
    if (isPlayer) {
      const wingW = shape === 'hypercar' ? w * 0.94 : w * 0.84;
      const wingH = shape === 'hypercar' ? h * 0.08 : h * 0.065;
      targetCtx.fillStyle = bodyDark;
      targetCtx.fillRect(-wingW * 0.5, h * 0.37, wingW, wingH);
      targetCtx.strokeStyle = accent;
      targetCtx.lineWidth = 1.1;
      targetCtx.strokeRect(-wingW * 0.5, h * 0.37, wingW, wingH);
    }

    // Фары и задние фонари
    targetCtx.fillStyle = `rgba(254, 249, 195, ${nightMix > 0.2 ? 0.92 : 0.65})`;
    targetCtx.beginPath();
    targetCtx.roundRect(-w * 0.37, -h * 0.45, w * 0.17, h * 0.045, 2);
    targetCtx.roundRect(w * 0.2, -h * 0.45, w * 0.17, h * 0.045, 2);
    targetCtx.fill();

    targetCtx.fillStyle = isPlayer ? '#fb7185' : '#ef4444';
    targetCtx.beginPath();
    targetCtx.roundRect(-w * 0.38, h * 0.435, w * 0.22, h * 0.04, 2);
    targetCtx.roundRect(w * 0.16, h * 0.435, w * 0.22, h * 0.04, 2);
    targetCtx.fill();

    if (turboOn) {
      const flameLen = 18 + Math.sin(state.worldTime * 36) * 7;
      targetCtx.fillStyle = '#fbbf24';
      targetCtx.beginPath();
      targetCtx.moveTo(-w * 0.16, h * 0.48); targetCtx.lineTo(-w * 0.08, h * 0.48 + flameLen);
      targetCtx.lineTo(0, h * 0.48); targetCtx.lineTo(w * 0.08, h * 0.48 + flameLen);
      targetCtx.lineTo(w * 0.16, h * 0.48); targetCtx.closePath(); targetCtx.fill();
    }

    if (shieldOn) {
      targetCtx.strokeStyle = 'rgba(103, 232, 249, 0.75)'; targetCtx.lineWidth = 2.4;
      targetCtx.beginPath(); targetCtx.ellipse(0, 0, w * 0.68, h * 0.62, 0, 0, Math.PI * 2); targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function drawCoin(targetCtx, c) {
    const scaleX = Math.max(0.28, Math.abs(Math.cos(c.phase)));
    targetCtx.save(); targetCtx.translate(c.x, c.y);
    if (c.magnetized) {
      targetCtx.strokeStyle = 'rgba(251, 113, 133, 0.55)'; targetCtx.lineWidth = 1.6;
      targetCtx.beginPath(); targetCtx.arc(0, 0, c.r + 5, 0, Math.PI * 2); targetCtx.stroke();
    }
    targetCtx.scale(scaleX, 1);
    targetCtx.fillStyle = '#fbbf24'; targetCtx.beginPath(); targetCtx.arc(0, 0, c.r, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.strokeStyle = '#fef08a'; targetCtx.lineWidth = 2; targetCtx.stroke();
    targetCtx.fillStyle = '#92400e'; targetCtx.font = '900 12px sans-serif';
    targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'middle'; targetCtx.fillText('¢', 0, 1);
    targetCtx.restore();
  }

  function drawPowerup(targetCtx, pw) {
    const yOff = Math.sin(pw.bob) * 4;
    const isShield = pw.type === 'shield';
    targetCtx.save(); targetCtx.translate(pw.x, pw.y + yOff);
    targetCtx.fillStyle = isShield ? 'rgba(34, 211, 238, 0.24)' : 'rgba(251, 113, 133, 0.24)';
    targetCtx.beginPath(); targetCtx.arc(0, 0, pw.r + 6, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a'; targetCtx.strokeStyle = isShield ? '#22d3ee' : '#fb7185'; targetCtx.lineWidth = 2.5;
    targetCtx.beginPath(); targetCtx.arc(0, 0, pw.r, 0, Math.PI * 2); targetCtx.fill(); targetCtx.stroke();
    targetCtx.fillStyle = '#ffffff'; targetCtx.font = '800 13px sans-serif';
    targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'middle'; targetCtx.fillText(isShield ? '🛡' : '🧲', 0, 1);
    targetCtx.restore();
  }

  function renderGameCanvas() {
    const w = state.width, h = state.height, car = getCurrentCar(), mapCfg = getCurrentMap(), light = getEffectiveLighting();
    ctx.save();
    if (state.phase === 'playing' && state.shakeTime > 0) {
      const mag = state.shakePower * (state.shakeTime / 0.2);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }
    drawSceneryLayer(ctx, w, h, state.roadLeft, state.roadRight, mapCfg, light, state.distance);

    for (let i = 0; i < state.tireMarks.length; i++) {
      const tm = state.tireMarks[i];
      ctx.fillStyle = `rgba(10, 14, 23, ${tm.alpha})`;
      ctx.fillRect(tm.x - tm.w * 0.42, tm.y, tm.w * 0.2, 16);
      ctx.fillRect(tm.x + tm.w * 0.22, tm.y, tm.w * 0.2, 16);
    }

    if (state.magnetTimer > 0 && state.phase === 'playing') {
      ctx.save(); ctx.strokeStyle = 'rgba(251, 113, 133, 0.26)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(state.player.x, state.player.y, Math.max(150, state.laneWidth * 1.9), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    for (let i = 0; i < state.coins.length; i++) drawCoin(ctx, state.coins[i]);
    for (let i = 0; i < state.powerups.length; i++) drawPowerup(ctx, state.powerups[i]);

    for (let i = 0; i < state.traffic.length; i++) {
      const tr = state.traffic[i];
      drawDetailedCar(ctx, { x: tr.x, y: tr.y, w: tr.w, h: tr.h, tilt: 0, shape: 'fastback', bodyLight: tr.topColor, bodyDark: tr.botColor, accent: '#e2e8f0', glassTop: '#cbd5e1', glassBot: tr.glassColor, caliper: '#64748b', isPlayer: false, wheelSpin: state.distance * 0.04, nightMix: light.nightMix });
    }

    const p = state.player;
    if (!(p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0)) {
      drawDetailedCar(ctx, { x: p.x, y: p.y, w: p.w, h: p.h, tilt: p.tilt, shape: car.shape || 'fastback', bodyLight: car.bodyLight, bodyDark: car.bodyDark, accent: car.accent, glassTop: car.glassTop, glassBot: car.glassBot, caliper: car.caliper, isPlayer: true, wheelSpin: state.distance * 0.06, turboOn: state.turboActive, shieldOn: state.shieldActive, nightMix: light.nightMix });
    }

    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < state.popups.length; i++) {
      const pop = state.popups[i];
      ctx.save(); ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife); ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#090d1a'; ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
    }

    if (state.flashAlpha > 0) { ctx.fillStyle = `rgba(254, 240, 138, ${state.flashAlpha})`; ctx.fillRect(0, 0, w, h); }
    ctx.restore();
  }

  function fitPreviewCanvas(pCanvas, pCtx) {
    const rect = pCanvas.getBoundingClientRect();
    const pw = Math.max(180, Math.round(rect.width || 320));
    const ph = Math.max(110, Math.round(rect.height || 144));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (pCanvas.width !== Math.round(pw * dpr) || pCanvas.height !== Math.round(ph * dpr)) {
      pCanvas.width = Math.round(pw * dpr); pCanvas.height = Math.round(ph * dpr);
    }
    pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { pw, ph };
  }

  function renderPreviews() {
    const light = getEffectiveLighting();
    const animDist = state.worldTime * 210;

    if (state.phase === 'menu' && !state.activeSubModal) {
      const { pw, ph } = fitPreviewCanvas(menuPreviewCanvas, menuPreviewCtx);
      const car = getCurrentCar(), map = getCurrentMap();
      const cw = 44 * (car.widthScale || 1);
      const ch = 78 * (car.lengthScale || 1);
      drawSceneryLayer(menuPreviewCtx, pw, ph, pw * 0.2, pw * 0.8, map, light, animDist);
      drawDetailedCar(menuPreviewCtx, { x: pw * 0.5 + Math.sin(state.worldTime * 2.2) * (pw * 0.14), y: ph * 0.56, w: cw, h: ch, tilt: Math.cos(state.worldTime * 2.2) * 0.1, shape: car.shape || 'fastback', bodyLight: car.bodyLight, bodyDark: car.bodyDark, accent: car.accent, glassTop: car.glassTop, glassBot: car.glassBot, caliper: car.caliper, isPlayer: true, wheelSpin: animDist * 0.05, nightMix: light.nightMix });
    }

    if (state.activeSubModal === 'garage') {
      const { pw, ph } = fitPreviewCanvas(garagePreviewCanvas, garagePreviewCtx);
      const car = CARS[state.inspectedCar] || CARS.apex, map = getCurrentMap();
      const cw = 50 * (car.widthScale || 1);
      const ch = 88 * (car.lengthScale || 1);
      drawSceneryLayer(garagePreviewCtx, pw, ph, pw * 0.24, pw * 0.76, map, light, animDist);
      drawDetailedCar(garagePreviewCtx, { x: pw * 0.5, y: ph * 0.5, w: cw, h: ch, tilt: Math.sin(state.worldTime * 2.5) * 0.08, shape: car.shape || 'fastback', bodyLight: car.bodyLight, bodyDark: car.bodyDark, accent: car.accent, glassTop: car.glassTop, glassBot: car.glassBot, caliper: car.caliper, isPlayer: true, wheelSpin: animDist * 0.06, nightMix: light.nightMix });
    }

    if (state.activeSubModal === 'maps') {
      const { pw, ph } = fitPreviewCanvas(mapPreviewCanvas, mapPreviewCtx);
      const map = MAPS[state.inspectedMap] || MAPS[FIRST_MAP_ID], car = getCurrentCar();
      const cw = 42 * (car.widthScale || 1);
      const ch = 74 * (car.lengthScale || 1);
      drawSceneryLayer(mapPreviewCtx, pw, ph, pw * 0.18, pw * 0.82, map, light, animDist);
      drawDetailedCar(mapPreviewCtx, { x: pw * 0.5, y: ph * 0.54, w: cw, h: ch, tilt: 0, shape: car.shape || 'fastback', bodyLight: car.bodyLight, bodyDark: car.bodyDark, accent: car.accent, glassTop: car.glassTop, glassBot: car.glassBot, caliper: car.caliper, isPlayer: true, wheelSpin: animDist * 0.05, nightMix: light.nightMix });
    }
  }

  function updateHud(force = false) {
    const now = performance.now();
    if (!force && now - state.lastHudSync < 65) return;
    state.lastHudSync = now;
    ui.hudScore.textContent = String(Math.floor(state.score));
    ui.hudCoins.textContent = String(save.totalCoins);

    const comboRounded = Math.floor(state.combo * 10) / 10;
    if (state.combo > 1.05) { ui.hudCombo.textContent = `x${comboRounded}`; ui.hudCombo.classList.add('active'); }
    else ui.hudCombo.classList.remove('active');

    const pct = state.turboActive ? Math.max(0, Math.round((state.turboTimer / state.turboDuration) * 100)) : Math.min(100, Math.round(state.turboCharge));
    ui.turboFill.style.width = `${pct}%`;
    ui.turboFill.classList.toggle('ready', pct >= 100 || state.turboActive);

    if (state.turboActive) { ui.btnTurbo.textContent = `ТУРБО ${state.turboTimer.toFixed(1)}с`; ui.btnTurbo.classList.add('ready'); }
    else if (state.turboCharge >= 100) { ui.btnTurbo.textContent = 'ТУРБО ГОТОВО!'; ui.btnTurbo.classList.add('ready'); }
    else { ui.btnTurbo.textContent = `ТУРБО ${pct}%`; ui.btnTurbo.classList.remove('ready'); }

    const chips = [];
    if (state.shieldActive) chips.push('<span class="buff-chip shield">🛡 Щит</span>');
    if (state.magnetTimer > 0) chips.push(`<span class="buff-chip magnet">🧲 Магнит ${state.magnetTimer.toFixed(1)}с</span>`);
    if (state.turboActive) chips.push(`<span class="buff-chip overdrive">⚡ Овердрайв ${state.turboTimer.toFixed(1)}с</span>`);
    ui.buffsRow.innerHTML = chips.join('');
  }

  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCanvas).observe(deviceFrame);
    document.addEventListener('visibilitychange', () => sound.syncMusicState());

    const bindSteerBtn = (btn, dir) => {
      const press = (e) => {
        e.preventDefault(); sound.ensureContext(); sound.syncMusicState();
        if (dir < 0) state.leftHeld = true; else state.rightHeld = true;
        btn.classList.add('pressed'); shiftLane(dir);
      };
      const release = () => {
        if (dir < 0) state.leftHeld = false; else state.rightHeld = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press); btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release); btn.addEventListener('pointerleave', release);
    };
    bindSteerBtn(ui.btnLeft, -1); bindSteerBtn(ui.btnRight, 1);

    canvas.addEventListener('pointerdown', (e) => {
      sound.ensureContext(); sound.syncMusicState();
      if (state.phase !== 'playing' || state.activeSubModal) return;
      state.pointerId = e.pointerId; state.pointerStartX = e.clientX; state.pointerStartY = e.clientY; state.pointerMoved = false;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (state.pointerId !== e.pointerId || state.phase !== 'playing') return;
      const dx = e.clientX - state.pointerStartX;
      if (!state.pointerMoved && Math.abs(dx) >= 24) { state.pointerMoved = true; shiftLane(dx < 0 ? -1 : 1); state.pointerStartX = e.clientX; }
    });
    const endCanvasPointer = (e) => {
      if (state.pointerId !== e.pointerId) return;
      if (!state.pointerMoved && state.phase === 'playing' && !state.activeSubModal) {
        const rect = canvas.getBoundingClientRect();
        shiftLane(e.clientX - rect.left < rect.width * 0.5 ? -1 : 1);
      }
      state.pointerId = null; state.pointerMoved = false;
    };
    canvas.addEventListener('pointerup', endCanvasPointer); canvas.addEventListener('pointercancel', endCanvasPointer);

    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); if (!e.repeat) shiftLane(-1); state.leftHeld = true; ui.btnLeft.classList.add('pressed'); }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); if (!e.repeat) shiftLane(1); state.rightHeld = true; ui.btnRight.classList.add('pressed'); }
      else if (e.code === 'Space') { e.preventDefault(); if (state.phase === 'menu' && !state.activeSubModal) startNewRun(); else if (state.phase === 'playing') activateTurbo(); }
      else if (e.code === 'KeyP' || e.code === 'Escape') { if (state.activeSubModal) setSubModal(null); else if (state.phase === 'playing') setPhase('paused'); else if (state.phase === 'paused') setPhase('playing'); }
      else if (e.code === 'KeyM') sound.toggleMute();
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { state.leftHeld = false; ui.btnLeft.classList.remove('pressed'); }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { state.rightHeld = false; ui.btnRight.classList.remove('pressed'); }
    });

    ui.btnStart.addEventListener('click', startNewRun); ui.btnRestart.addEventListener('click', startNewRun); ui.btnTurbo.addEventListener('click', activateTurbo);
    ui.btnOpenGarage.addEventListener('click', () => { sound.ensureContext(); setSubModal('garage'); });
    ui.btnCloseGarage.addEventListener('click', () => setSubModal(null)); ui.btnGarageAction.addEventListener('click', onGarageActionClick);
    ui.btnOpenMaps.addEventListener('click', () => { sound.ensureContext(); setSubModal('maps'); });
    ui.btnCloseMaps.addEventListener('click', () => setSubModal(null)); ui.btnMapAction.addEventListener('click', onMapActionClick);

    ui.btnHudPause.addEventListener('click', () => { sound.ensureContext(); if (state.phase === 'playing') setPhase('paused'); else if (state.phase === 'paused') setPhase('playing'); });
    ui.btnResume.addEventListener('click', () => { sound.ensureContext(); setPhase('playing'); });
    ui.btnPauseMenu.addEventListener('click', () => { sound.ensureContext(); setPhase('menu'); });
    ui.btnEndMenu.addEventListener('click', () => { sound.ensureContext(); setPhase('menu'); });
    ui.btnHudSound.addEventListener('click', () => sound.toggleMute());

    [ui.mapsThemeSelector, ui.pauseThemeSelector].forEach((group) => {
      if (!group) return;
      group.addEventListener('click', (e) => {
        const chip = e.target.closest('.theme-chip'); if (!chip) return;
        const mode = chip.dataset.theme; if (!THEME_MODES.includes(mode)) return;
        sound.ensureContext(); save.themeMode = mode; saveState(save);
        syncThemeChips(); renderMenuSummary(); if (state.activeSubModal === 'maps') renderMapsUI();
      });
    });
  }

  let lastFrameTime = performance.now();
  function frameLoop(now) {
    const dt = Math.max(0.001, Math.min(0.05, ((now - lastFrameTime) / 1000) || 0.016));
    lastFrameTime = now;
    if (state.phase === 'playing' && !state.activeSubModal) { updateGame(dt); updateHud(false); }
    else state.worldTime += dt;
    renderGameCanvas(); renderPreviews();
    requestAnimationFrame(frameLoop);
  }

  function init() {
    resizeCanvas(); updateSoundButton(); syncThemeChips(); renderMenuSummary(); updateHud(true); bindEvents();
    requestAnimationFrame(frameLoop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
