# Mishkat Arcade | أركيد مشكاة

One welcome page for five energy games by Mishkat Interactive Center (مركز مشكاة التفاعلي).

**Open it:** double click `index.html` in Chrome or Edge, or publish the folder (see `DEPLOYMENT.md`). There is nothing to install and nothing to build.

| Game | Address inside the arcade | Its own address |
|---|---|---|
| موجة الشمس (solar) | `index.html#solar` | `games/solar.html` |
| طاقة الرياح (wind) | `index.html#wind` | `games/wind.html` |
| وقود المستقبل (hydrogen) | `index.html#hydrogen` | `games/hydrogen.html` |
| رحلة إلى باطن الأرض (geothermal) | `index.html#geothermal` | `games/geothermal.html` |
| سباق الشمس والرياح (race) | `index.html#race` | `games/race/index.html` |

Short addresses to share or print as a QR code: `/solar`, `/wind`, `/hydrogen`, `/geothermal` and `/race` after `https://mishkat-sc.github.io/Arcade`. Each opens the arcade at that game. They are the small folders with those names; keep them when files are replaced.

The race is a folder, not one file: two 3D worlds (sand and sea) run side by side, so it needs a web address. Opened by double click, the four other games work and the race does not.

## Arabic and English

- Everything opens in Arabic. The language button on the welcome page changes the page to English, and every game opened after that is in English too. The choice is remembered on that device.
- To share an English link, add `?lang=en`: `index.html?lang=en` for the arcade, `index.html?lang=en#wind` for one game inside it, `games/wind.html?lang=en` for a game by itself.
- Each game file holds both languages. In the code, English and Arabic sit side by side as `ENGLISH ? "English" : "Arabic"`.

## How the welcome page works

- **The gate «تصفح الألعاب»:** every visit starts with the games page's own 3D rings turning without their core (the Mishkat logo stays in its corner), the line «خمسة عوالم للطاقة، وأنت من يعيد النور.» (moved here from the games page) and one button, over the frosted first film. It fills while the first game's clip downloads, then the touch on it starts the film and the music together (phones, and iPhones in Low Power Mode above all, may refuse to start a film before a touch). After it the other clips download one by one in the background (a tiny glass ring at the top shows them arriving) and play from memory when a visitor changes game. A link to one game (`#wind`) skips the gate, and the exhibition screen brings it back for each new visitor. The gate also has the language button.
- **Change game:** touch a game at the bottom, swipe anywhere on the page (on the core, the words or the games), or use the arrow keys. 
- **The picker** is clear glass. It has three looks; add `?nav=` to the address to choose one: `dock` (the default: one glass bar with a coloured sign for each game, and a glass lens in the game's colour that slides to the chosen one: gold for the sun, blue for the wind and hydrogen, green for the earth, half gold and half blue for the race), `cards` (a glass card with a small picture of each game), `chips` (separate glass chips with arrows and «اللعبة 2 من 5»). The looks are in `css/dial.css`; to change the default, change `'dock'` in the `NAV` line of `js/arcade.js`.
- **Start a game:** press and hold the button until it fills. A click from a keyboard or a screen reader starts it at once.
- **Sound:** each game has its own music on its page. Solar and wind use the music of their games. Hydrogen and geothermal have livelier music made for this page, and inside those two games the music is as before. Browsers keep every page silent until the first touch. The speaker button turns the sound off and remembers the choice. The games share this setting: sound turned off on the page is off in the games, and the other way round.
- **Back to the arcade:** the «كل الألعاب» button (All games in English) shows on a game's menus, on pause and at the ending, and hides during play. When the page was opened by double click it is a small square at the top centre that stays visible.
- **Finished games** get a tick beside their name. The race counts as finished after one full race.
- **Stars and best score** appear under a finished game's text, read from the save the game already keeps (`best()` and `stars` in `js/games.js`; the star scores there must match the ones inside the game). Whoever has finished all five gets one extra line.
- **The race** has two choices on its menu: two players on one screen, or one player against the computer at three levels (`SKILL` in `games/race/kit/racekit.js`). Against the computer the visitor's own world takes two thirds of the screen. P, Escape or the pause button pauses both worlds; leaving the page pauses too. It keeps the best score and stars in `mishkat-race` (`STARS` in its `index.html`) and follows the arcade's sound setting. Its music in the game and on this page is the Sun Wave theme.
- **Exhibition screen:** open `index.html#kiosk` from a web address. After 90 seconds without a touch it asks, then clears the last visitor's progress, language and sound choice and returns to the start, in Arabic with sound. The mode stays on when the page reloads. To keep an exhibition screen silent, mute the device itself. For an exhibition screen that starts in English, use `index.html?lang=en#kiosk`.

## What is in the folder

| Path | What it is |
|---|---|
| `index.html` | the welcome page |
| `games/` | the games. Solar, wind, hydrogen and geothermal are one file each, holding everything they need. The race is the folder `games/race/`: `index.html` with the screen, the rules and the scores, `kit/racekit.js` with the race itself, and `sun/` and `sea/` with the two worlds |
| `js/games.js` | game names, texts and colours in Arabic and English |
| `js/arcade.js` | the page itself: changing games, transitions, sound, opening and closing a game |
| `js/reactor.js` | the 3D core and the rings that turn around it (uses `js/three.js`) |
| `js/rings.js` | the Mishkat logo rings |
| `js/track.js` | sends visits and scores to the Google Sheet. In a game opened by its own address it also adds the way back to the arcade |
| `css/arcade.css` | the look of the page |
| `css/fonts.css` | Helvetica Neue LT Arabic and Helvetica Neue, stored inside the file so that they also load by double click |
| `assets/branding/` | the Mishkat logo, the page icons, and `share.jpg`, the picture a shared link shows |
| `assets/images/`, `assets/video/` | gameplay recorded from the games: `solar` for wide screens, `solar-tall` for upright screens, and so on |
| `assets/sounds/` | the sound of each game for the welcome page. The MP3 is stored inside a small script, because a browser does not let a page opened by double click read a sound file |

## Changing things

- **A name or a text:** edit `js/games.js`.
- **A game:** replace its file in `games/`, keep the same name, and add this line right after `<body>`:
  `<script src="../js/track.js"></script>`
  A new Arabic-only file has no English, so the game stays in Arabic until its English texts are added again.
- **The address of the site:** a shared link needs complete addresses. If the site moves, change `https://mishkat-sc.github.io/Arcade/` near the top of `index.html` and of each game file.
- **Tracking:** rows go to the sheet named GAMES. To stop it, empty the link in `js/track.js` (`const SHEET_LINK = '';`). No names or personal details are ever sent.

## Offline on the exhibition screen
Opened as an exhibition screen (`…/Arcade/#kiosk`), the arcade saves all five games, the films and the sounds on its device (about 84 MB) the first time it opens with internet. A small note in the corner shows the progress and then «جاهز للعمل دون إنترنت». After that it keeps working with no internet; game rows are kept on the device and sent to the sheet when the internet is back.
- Open it once with internet and wait for «جاهز للعمل دون إنترنت». Use the same browser every time (Chrome or Edge), not a private window.
- With internet, every opening checks for newer files quietly, so updates still arrive.
- On phones only the games a visitor looks at are saved, so a second visit opens faster.
- After adding or removing files, run `python3 make_offline.py . 'QA-REPORT*' 'DEPLOYMENT*'` so `offline.json` lists them (changed files need nothing). The files are `sw.js`, `offline.js` and `offline.json`.
