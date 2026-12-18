(() => {
  'use strict';

  const DEFAULT_CONFIG = {
    rewardCoins: 150,
    interstitialCooldownMs: 45000,
    interstitialDelaySec: 2,
    rewardedDurationSec: 3,
    provider: 'auto', // 'auto' | 'yandex' | 'crazygames' | 'gamedistribution' | 'custom' | 'mock'
    customInterstitial: null,
    customRewarded: null,
    onRewardGranted: null,
    onAdEvent: null
  };

  let lastInterstitialAt = 0;
  let adBusy = false;

  function emit(eventName, payload) {
    const cfg = window.TURBO_ADS_CONFIG || {};
    if (typeof cfg.onAdEvent === 'function') {
      try { cfg.onAdEvent(eventName, payload || {}); } catch (_e) {}
    }
  }

  function detectProvider() {
    const cfg = window.TURBO_ADS_CONFIG || {};
    if (cfg.provider && cfg.provider !== 'auto') return cfg.provider;
    if (window.YaGames && typeof window.YaGames.init === 'function') return 'yandex';
    if (window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) return 'crazygames';
    if (typeof window.gdsdk !== 'undefined' && typeof window.gdsdk.showAd === 'function') return 'gamedistribution';
    if (typeof cfg.customInterstitial === 'function' || typeof cfg.customRewarded === 'function') return 'custom';
    return 'mock';
  }

  function setGameAudioPaused(paused) {
    try {
      if (paused && !window.__turboAdMutedByUs) {
        if (window.AudioContext || window.webkitAudioContext) {
          emit('audio_pause', { paused: true });
        }
      }
    } catch (_e) {}
  }

  function showInterstitial(options = {}) {
    const cfg = Object.assign({}, DEFAULT_CONFIG, window.TURBO_ADS_CONFIG || {});
    const now = Date.now();
    const force = Boolean(options.force);
    if (!force && now - lastInterstitialAt < cfg.interstitialCooldownMs) {
      emit('interstitial_skipped_cooldown', { remainingMs: cfg.interstitialCooldownMs - (now - lastInterstitialAt) });
      return Promise.resolve({ shown: false, reason: 'cooldown' });
    }
    if (adBusy) {
      return Promise.resolve({ shown: false, reason: 'busy' });
    }

    adBusy = true;
    lastInterstitialAt = now;
    const provider = detectProvider();
    emit('interstitial_start', { provider });
    setGameAudioPaused(true);

    const finish = (result) => {
      adBusy = false;
      emit('interstitial_end', Object.assign({ provider }, result || {}));
      return result;
    };

    if (provider === 'custom' && typeof cfg.customInterstitial === 'function') {
      return Promise.resolve()
        .then(() => cfg.customInterstitial())
        .then(() => finish({ shown: true, provider }))
        .catch((err) => finish({ shown: false, provider, error: String(err) }));
    }

    if (provider === 'gamedistribution' && window.gdsdk && typeof window.gdsdk.showAd === 'function') {
      return new Promise((resolve) => {
        try {
          window.gdsdk.showAd();
          setTimeout(() => resolve(finish({ shown: true, provider })), 400);
        } catch (err) {
          resolve(finish({ shown: false, provider, error: String(err) }));
        }
      });
    }

    if (provider === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) {
      return window.CrazyGames.SDK.ad.requestAd({
        type: 'midgame',
        callbacks: {
          adFinished: () => finish({ shown: true, provider }),
          adError: () => finish({ shown: false, provider }),
          adStarted: () => emit('interstitial_started', { provider })
        }
      }).catch(() => finish({ shown: false, provider }));
    }

    if (typeof window.__turboOpenMockAdModal === 'function') {
      return new Promise((resolve) => {
        window.__turboOpenMockAdModal({
          mode: 'interstitial',
          durationSec: cfg.interstitialDelaySec,
          rewardCoins: cfg.rewardCoins,
          onComplete: () => resolve(finish({ shown: true, provider: 'mock' }))
        });
      });
    }

    return Promise.resolve(finish({ shown: false, provider }));
  }

  function showRewarded(options = {}) {
    const cfg = Object.assign({}, DEFAULT_CONFIG, window.TURBO_ADS_CONFIG || {});
    const rewardCoins = Number(options.rewardCoins || cfg.rewardCoins || 150);
    if (adBusy) {
      return Promise.resolve({ rewarded: false, coins: 0, reason: 'busy' });
    }

    adBusy = true;
    const provider = detectProvider();
    emit('rewarded_start', { provider, rewardCoins });
    setGameAudioPaused(true);

    const finish = (granted, reason) => {
      adBusy = false;
      const res = { rewarded: Boolean(granted), coins: granted ? rewardCoins : 0, provider, reason: reason || '' };
      emit('rewarded_end', res);
      return res;
    };

    if (provider === 'custom' && typeof cfg.customRewarded === 'function') {
      return Promise.resolve()
        .then(() => cfg.customRewarded({ rewardCoins }))
        .then((ok) => finish(ok !== false, 'custom'))
        .catch((err) => finish(false, String(err)));
    }

    if (provider === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) {
      return window.CrazyGames.SDK.ad.requestAd({
        type: 'rewarded',
        callbacks: {
          adFinished: () => finish(true, 'crazygames'),
          adError: () => finish(false, 'error'),
          adStarted: () => emit('rewarded_started', { provider })
        }
      }).catch(() => finish(false, 'error'));
    }

    if (provider === 'yandex' && window.__turboYaSdk && window.__turboYaSdk.adv && typeof window.__turboYaSdk.adv.showRewardedVideo === 'function') {
      return new Promise((resolve) => {
        let rewarded = false;
        window.__turboYaSdk.adv.showRewardedVideo({
          callbacks: {
            onRewarded: () => { rewarded = true; },
            onClose: () => resolve(finish(rewarded, 'yandex')),
            onError: () => resolve(finish(false, 'error'))
          }
        });
      });
    }

    if (typeof window.__turboOpenMockAdModal === 'function') {
      return new Promise((resolve) => {
        window.__turboOpenMockAdModal({
          mode: 'rewarded',
          durationSec: cfg.rewardedDurationSec,
          rewardCoins,
          onComplete: (granted) => resolve(finish(Boolean(granted), 'mock'))
        });
      });
    }

    return Promise.resolve(finish(false, 'no_provider'));
  }

  window.TurboAds = {
    getProvider: detectProvider,
    showInterstitial,
    showRewarded,
    isBusy: () => adBusy
  };
})();
