# QA report, Mishkat Arcade V6

Date: 24 December 2026. Tested: the folder extracted from the ZIP into a new directory, opened both from a local web server (under `/Mishkat_Arcade/`, as on GitHub Pages) and by double click (`file://`).
Tool: Google Chrome driven by automatic tests, with real clicks, key presses and touches.

**Result: every automatic test passes. No script errors and no missing files.** Four things could not be tested here and need a person: iPhone and Safari, a real touchscreen, smoothness on real graphics hardware, and how the sound is heard. The exact steps are at the end.

## What was tested and passed

### Welcome page
| Test | Result |
|---|---|
| Layout at 1920×1080, 1280×720, 1024×768, 1080×1920, 820×1180, 390×844, 360×640, 844×390 and 2160×3840, Arabic and English (48 screens): nothing overlaps, nothing leaves the screen, every button is at least 44 px | Pass |
| Next and previous by touching the names, by arrow keys and by swipe, both directions, and nine very quick steps in a row | Pass |
| Press and hold with mouse, finger and keyboard. A short press only shows a hint | Pass |
| Each game's own sound plays on its page and changes with it, stops when a game opens, comes back on return. The sound button works and is remembered | Pass (checked by reading the sound engine, not by ear) |
| Turning the phone or tablet: the layout and the footage change to the right shape, no scrolling | Pass |
| Reduced motion setting: still pictures and a plain fade | Pass |
| Exhibition mode (`#kiosk`): resets language, game and saved progress after 90 quiet seconds | Pass |

### Moving between the arcade and the games
| Test | Result |
|---|---|
| Arcade, open a game, play, return, open the next one, for all four | Pass |
| Direct addresses `#solar`, `#wind`, `#hydrogen`, `#geothermal`, browser back and forward | Pass (`#wind` followed through; all four addresses open) |
| A game opened by its own address, and its button back to the arcade | Pass |
| Memory after opening and closing six more games | Pass, stays at about 15 MB on the page |

### The games
Each game was played from its start button to its ending by an automatic player that presses the real keys.

| | موجة الشمس | طاقة الرياح | وقود المستقبل | رحلة إلى باطن الأرض |
|---|---|---|---|---|
| Played to the ending | Pass, about 4 min | Pass, about 4 min | Pass, about 3 min | Pass, about 3 min |
| Stages, scoring, best score, stars | Pass | Pass | Pass | Pass |
| Losing and trying again | cannot be lost | a missed jump brings a new wave | Pass (water runs out) | Pass (steam catches you) |
| Start, continue, stage list, restart stage | Pass | Pass | Pass | Pass |
| Pause freezes the game, resume continues it, Escape does both | Pass | Pass | Pass | Pass |
| Sound button; quality button (solar and wind) | Pass | Pass | Pass | Pass |
| Play again from the ending | Pass | Pass | Pass | Pass |
| Free play | Pass | Pass, with its three skies | none | none |
| Touch controls | Pass (stick, jump, trick, boost) | Pass (stick, jump, trick, boost) | Pass (drag the spark, swipe to split water, hold for thrust) | Pass (drag the scanner, steer the driller, hold the steam valve) |
| Fills the screen after three rotations, page never scrolls | Pass | Pass | Pass | Pass |
| Buttons inside the screen and not covering each other | Pass on 4 sizes | Pass on 4 sizes | Pass on 6 sizes | Pass on 6 sizes |

The sizes were 1280×720, 844×390, 390×844 and 1180×820, plus 667×375 and 1080×1920 for hydrogen and geothermal. Solar and wind passed four more sizes (820×1180, 1080×1920, and one small phone each) on the build just before the ZIP.

### Files
- Every file in the folder is used, apart from the three documents and `.nojekyll`, which tells GitHub Pages to publish the files as they are.
- All paths are relative. No path to any computer, no test address, no outside font, script or picture.
- The only outside address is the Google Sheet link in `js/track.js`. Test rows were caught and never sent.

## Problems found and fixed

1. Very quick steps between games could show a dark gap. The worlds now keep opening under each other.
2. On phones, menu buttons in hydrogen and geothermal were only about 30 px high. They are now 36 to 43 px.
3. In hydrogen and geothermal, Escape paused but did not resume. Now it does both.
4. A game opened by its own address had no way to the arcade. Its menus now have «كل الألعاب».
5. In a browser without 3D graphics, the games kept loading for ever. Now they say what is needed.
6. The start screens of solar and wind still had the old introduction texts. They now match the welcome page.
7. Old clips, old pictures and the preview folder were removed.

Game rules, stages and scores were not changed.

## Known limits

- **Internet:** needed to load the page from its address and to send rows to the Google Sheet. Opened from a folder, everything else works without it.
- **First touch:** browsers keep the page silent until the first touch or key. On an iPhone, the silent switch may also mute the page and the games.
- **Loading:** on a 20 Mbps connection, wind (19 MB) takes about 8 seconds to download the first time, solar and geothermal about 4, hydrogen about 3. This is a calculation, not a measurement.
- **Graphics:** the games need WebGL2, which current versions of Chrome, Safari, Edge and Firefox have. They lower their picture quality by themselves on a slow device.
- **Upright phone:** hydrogen and geothermal turn sideways to fill the screen, and ask the visitor to turn the phone.
- **Hidden tab:** hydrogen and geothermal open the pause menu. Solar and wind stop and go on from the same place without a menu.
- **Full screen:** the page has no full screen button. On an exhibition screen, use F11 or the browser's kiosk mode.
- **Language:** the welcome page is in Arabic and English. The games are in Arabic.
- **Fonts:** the files contain Helvetica Neue LT Arabic. Check the licence before the repository is public.

## Please test by hand

These could not be tested automatically here.

1. **iPhone with Safari** (10 minutes). Open the arcade address. Touch the page once: the sound of the sun game should start. Swipe through all four games and back. Hold the button to open each game, play for one minute, pause, resume, and return. Turn the phone sideways and back during a game.
2. **iPad with Safari:** the same steps, starting sideways.
3. **Exhibition touchscreen** (10 minutes). Open `index.html#kiosk` from the web address in full screen. Hold the button with one finger: the game should open and no menu of the browser should appear. Play each game with touch only, to the end if possible. In hydrogen, swipe to split the water. In geothermal, draw circles in the generator. Then leave the screen alone for two minutes: it should ask, then return to the start.
4. **Smoothness.** On the real screen, play the curling wave in wind, the last race in solar, and the drilling in geothermal. If the picture stutters, open pause and set «الجودة» to «سريعة» in solar or wind.
5. **Sound by ear.** Listen to all four pages for 40 seconds each: the music should repeat without a click, and the change from one game to the next should be soft.
6. **Google Sheet.** After publishing, open one game and return. A new row should appear in the GAMES sheet.
