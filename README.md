# MBM Trader CLUB

Сайтът на клуба: https://mbm-trader-club.github.io . Влизат само хората от Discord сървъра.

- `index.html` е страницата с новините, `news.json` е съдържанието ѝ и се обновява автоматично.
- `terminal/` е терминалът с графиките, чертането и индикаторите (лиценз AGPL-3.0, виж `terminal/LICENSE`).
- `auth.js` е входът с Discord, общ за двете страници.
- `manifest.webmanifest`, `icon-*.png` и `install.js` правят сайта инсталируем като приложение (бутонът „Инсталирай“ на началната). Няма service worker: нищо не се пази в кеш.
- `abonament/` и `usloviya/` са абонаментът и условията. Плащанията работят само на собствения адрес на сайта (`server/`, виж `server/deploy/README.md`), не тук.

Това е информация, не финансов съвет.
