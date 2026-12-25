# QA report, Mishkat Arcade V8

Date: 25 December 2026. New in V8, on the welcome page only: new footage for solar and hydrogen, new music for hydrogen and geothermal, and rings that turn by themselves. The four game files are the same as in V7, byte for byte.

Tested: the folder extracted from the ZIP into a new directory, opened both from a local web server and by double click (`file://`).
Tool: Google Chrome driven by automatic tests, with real clicks, key presses and touches.

**Result: every automatic test passes. No script errors and no missing files.** Four things could not be tested here and need a person: iPhone and Safari, a real touchscreen, smoothness on real graphics hardware, and how the sound is heard. The exact steps are at the end.

## Wind game update, 26 December 2026

`games/wind.html` only: big waves with a light curl that you ride sideways and jump off the top of, smoother wide turns, and a camera that swings with the ride. The story, tasks, texts and tracker line are the same, except for one new hint and one new stamp.

- **Tested in a test browser:** every stage of the story to the end screen, free ride, start, pause and restart at 844x390 and 390x844, and opening the game from the arcade in Arabic and English.
- **Not tested:** a real iPhone, Safari, the frame rate on real devices, and the sound by ear.

## What was repeated for V8

- **Tested again on the V8 files:** everything in the welcome page and moving tables, the language table on the welcome page and at the start of each game, the new footage on wide and upright screens, and the new music (it starts, changes with the page, stops, and its loop joins without a jump).
- **Tested again in the games:** all buttons, in English and Arabic, at one size per language for each game, turning the phone, and one full play of each game to its ending (solar and geothermal in English, wind and hydrogen in Arabic).
- **Not repeated:** the other screen sizes of the games, the second language of each full play, and losing and trying again. These results come from V7, and the game files have not changed since then.

## What was tested and passed

### Language
| Test | Result |
|---|---|
| A new visitor gets Arabic, even on a device set to English | Pass |
| Arabic page: all four games open in Arabic. English page: all four games open in English | Pass, from a web address and by double click |
| The choice is remembered after a reload, and changing back to Arabic changes the games too | Pass |
| `?lang=en` on the arcade, on a direct game link and on a game's own address. The way back leads to the English page | Pass |
| No Arabic words left in English mode: every text that appeared during the button tests and the full plays was read by a script | Pass |
| No English text leaves the screen, at the seven sizes below | Pass |

### Welcome page
| Test | Result |
|---|---|
| Layout at 1920×1080, 1280×720, 1024×768, 1080×1920, 820×1180, 390×844, 360×640, 844×390 and 2160×3840, Arabic and English: nothing overlaps, nothing leaves the screen, every button is at least 44 px | Pass |
| Next and previous by touching the names, by arrow keys and by swipe, both directions, and nine very quick steps in a row | Pass |
| Press and hold with mouse and finger | Pass |
| Each game's own sound plays on its page and changes with it, stops when a game opens, comes back on return. The sound button works and is remembered | Pass (checked by reading the sound engine, not by ear) |
| Turning the phone: the layout and the footage change to the right shape, no scrolling | Pass |
| Reduced motion setting: still pictures and a plain fade | Pass |
| Exhibition mode (`#kiosk`): resets language, game and saved progress after 90 quiet seconds, in an Arabic start and in an English start | Pass |

### Moving between the arcade and the games
| Test | Result |
|---|---|
| Arcade, open a game, play, return, open the next one, for all four, in both languages | Pass |
| Direct addresses, browser back and forward | Pass (`#wind` followed through; all four addresses open) |
| A game opened by its own address, and its button back to the arcade | Pass |
| Memory after opening and closing six more games | Pass, the page does not grow |

### The games
Each game was played from its start button to its ending by an automatic player, once in English and once in Arabic.

| | Sun Wave موجة الشمس | Wind Energy طاقة الرياح | Fuel of the Future وقود المستقبل | Journey into the Earth رحلة إلى باطن الأرض |
|---|---|---|---|---|
| Played to the ending, English and Arabic | Pass, about 4 min | Pass, about 4 min | Pass, about 3 min | Pass, about 3 min |
| Stages, scoring, best score, stars | Pass | Pass | Pass | Pass |
| Losing and trying again | cannot be lost | a missed jump brings a new wave | V6 test, not repeated (water runs out) | Pass (steam catches you) |
| Start, continue, stage list, restart stage | Pass | Pass | Pass | Pass |
| Pause freezes the game, resume continues it, Escape does both | Pass | Pass | Pass | Pass |
| Sound button; quality button (solar and wind) | Pass | Pass | Pass | Pass |
| Play again from the ending | Pass | Pass | Pass | Pass |
| Free play | Pass | Pass, with its three skies | none | none |
| Touch controls | Pass | Pass | Pass (drag, swipe, hold) | Pass (drag, steer, hold) |
| Fills the screen after three rotations, page never scrolls | Pass | Pass | Pass | Pass |
| Buttons inside the screen, big enough and not covering each other | Pass | Pass | Pass | Pass |

Button and layout sizes in English: 1280×720, 844×390, 390×844, 667×375, 820×1180, 1080×1920 and 1180×820. In Arabic: 1280×720, 844×390 and 390×844. The Arabic texts are the same as in V6, which passed the other sizes.

### Files
- All paths are relative. No path to any computer, no test address, no outside font, script or picture.
- The only outside address is the Google Sheet link in `js/track.js`. Test rows were caught and never sent. The sheet needs no change. It does not record which language a game was played in.

## What changed in V8

1. Solar page: more fast surfing on the sand, seen from the side, from behind and from the front. The mirror building Maraya stays.
2. Hydrogen page: the spark racing along the sea cable, the splitting with its glowing blade, then the launch.
3. Hydrogen and geothermal pages: new, livelier music, made for this page. The music inside the games was not changed.
4. The rings turn by themselves on all four pages. With the reduced motion setting they turn slowly.

The wind page keeps its footage and music. Game rules, stages, scores and texts were not changed.

## Known limits

- **English texts:** they were written for this version and need a review by Mishkat, above all the names of the exhibits in the endings: "Discover Solar Energy", "Wind Energy", "Hydrogen Rocket" and "Energy from the Earth".
- **Internet:** needed to load the page from its address and to send rows to the Google Sheet. Opened from a folder, everything else works without it.
- **First touch:** browsers keep the page silent until the first touch or key. On an iPhone, the silent switch may also mute the page and the games.
- **Loading:** on a 20 Mbps connection, wind (19 MB) takes about 8 seconds to download the first time, solar and geothermal about 4, hydrogen about 3. This is a calculation, not a measurement.
- **Graphics:** the games need WebGL2, which current versions of Chrome, Safari, Edge and Firefox have. They lower their picture quality by themselves on a slow device.
- **Upright phone:** hydrogen and geothermal turn sideways to fill the screen, and ask the visitor to turn the phone.
- **Hidden tab:** hydrogen and geothermal open the pause menu. Solar and wind stop and go on from the same place without a menu.
- **Full screen:** the page has no full screen button. On an exhibition screen, use F11 or the browser's kiosk mode.
- **Fonts:** the files contain Helvetica Neue LT Arabic and Helvetica Neue. The repository is public, so check that the licence covers web use.

## Please test by hand

These could not be tested automatically here.

1. **iPhone with Safari** (10 minutes). Open the arcade address. Touch the page once: the sound of the sun game should start. Swipe through all four games and back. Hold the button to open each game, play for one minute, pause, resume, and return. Turn the phone sideways and back during a game.
2. **English on the iPhone** (5 minutes). Press English at the top of the page. Open each game: the menu, the hints and the pause screen should be in English. Return, change back to Arabic, and open one game again.
3. **iPad with Safari:** the same steps, starting sideways.
4. **Exhibition touchscreen** (10 minutes). Open `index.html#kiosk` from the web address in full screen. Hold the button with one finger: the game should open and no menu of the browser should appear. Play each game with touch only, to the end if possible. In hydrogen, swipe to split the water. In geothermal, draw circles in the generator. Then leave the screen alone for two minutes: it should ask, then return to the start in Arabic.
5. **Smoothness.** On the real screen, play the curling wave in wind, the last race in solar, and the drilling in geothermal. If the picture stutters, open pause and change Quality («الجودة») to fast in solar or wind.
6. **Sound by ear.** Listen to all four pages for 40 seconds each: the music should repeat without a click, and the change from one game to the next should be soft.
7. **Google Sheet.** Open one game and return. A new row should appear in the GAMES sheet, with version V8.
