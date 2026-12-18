Турбо Полоса — патч режима «Топливо» (канистры чаще) + качовый аудио-движок

В архиве:
- audio-engine.js — драйвовый саундтрек (134–147 BPM, бас, кик, компрессор).
- maps-tracks/tracks-data.js — конфиги трасс.
- fuel-patch.js — параметры баланса топлива.
- FUEL_PATCH_SNIPPET.txt — готовые правки для вашего game.js (если вы храните игру в game.js).

Как применить в game.js (быстро):
1. Увеличьте вес/шанс появления канистры ('fuel') примерно на 35–40% в функции выбора бонуса/спавна.
2. Если в коде есть кулдаун/дистанция между канистрами — уменьшите её на ~12%.
3. При низком топливе (< 28%) разрешите экстренный спавн канистры на свободной полосе.


Ads Adapter (ads-adapter.js):
Configure window.TURBO_ADS_CONFIG before loading ads-adapter.js to plug in custom/SDK interstitial & rewarded callbacks.
