# QA report, Mishkat Arcade V21

## What changed in V21 (2 January 2027)

**Race results:** on wide screens and phones the buttons lay over the best score and the last lines. The results now shrink a little until everything fits (`fitResults`). Checked at seven sizes in Arabic and English, with and without the tracker's map button. A phone on its side still scrolls.

## What changed in V20 (2 January 2027)

**Race, Sun side:** where the track heads toward the low sun, the panels and the metal edges mirrored it as a near-white yellow streak that hid lanes and obstacles. The mirrored light now has a ceiling in the panel and edge materials (`calm` in `games/race/kit/racekit.js`): a warm sheen stays, the streak does not. Checked in the same race before and after, in clear weather, rain and a sandstorm, plus one whole race with pause and ending. Not tested on a real phone. The 2030 Tracker's copy has the same change (V77).

# Mishkat Arcade V19

Date: 2 January 2027. Full audit of the home page and the five games, then fixes.

## What changed in V19

1. **Race:** a real pause (button, P, Escape, hidden page) that stops both worlds and the clock; Escape used to end the race. A sound button, and the arcade's own sound setting, which the race ignored before.
2. **Race:** three levels for the computer, two thirds of the screen for the visitor against the computer, stars, best score, new record, an ending line with the exhibits. A shorter menu, nothing of the race shows behind it, the start button no longer covers the rules.
3. **Race in the arcade:** "All games" covered the Sun team's score during play. It now hides while racing.
4. **Home page:** new race films and stills without the score display burned in; best score and stars under finished games, one more line for whoever finished all five; the rings keep the logo's colours (coloured light made them look green).
5. **Hydrogen and geothermal:** the endings show the best score, a new record and the points to the next star. Geothermal: the steam no longer hides the valves while the lead is safe.
6. **Wind:** on small phones "play again" was below the screen on the ending. **Solar:** long messages no longer cover the score on the smallest phones; «معروضة» on the ending.
7. **Downloads** (compressed): wind 12.2 to 11.6 MB, geothermal 4.9 to 4.1, hydrogen 3.6 to 3.2. Pictures repacked only where the difference cannot be seen.

Not changed: rules, stages, story texts, score values, the wind page.

## How V19 was tested

Chrome on a computer without a graphics card, outside addresses blocked. Hydrogen and geothermal from start to end at two skills, solar and wind once each, all by an automatic player. The race: full simulated races at three screen sizes, pause, restart, menu, sound, both key sets, a hidden page, inside the arcade and inside a host page (`?from=map`). The computer's levels: races between automatic racers. The home page at three sizes, sound kept between games, quick opening and closing, exhibition mode reset.

**Not tested:** a real phone, Safari, a gamepad, sound by ear, the real frame rate.

The older reports follow.

# QA report, Mishkat Arcade V14

Date: 28 December 2026. One change, in geothermal: the pilot no longer walks to the driller and climbs in.

- **New opening:** he calls the driller, it arrives, he puts on the heat suit, he stands beside the driller, dust covers the picture, and he is already flying the driller down into the ground. From the arrival to the first stage it now takes 11 seconds instead of 17.
- **Tested in Chrome on a computer:** the opening at laptop, tablet and phone sizes (phone upright and on its side), Arabic and English; skipping it and leaving it in the middle of the dust; one full play to the ending by the automatic player, with no errors. Not tested on a real phone.

# V13

Date: 27 December 2026. Fixes in three games after Sultan played them. Solar and geothermal were not touched.

## What changed in V13

1. **Hydrogen, the spark on the cable:** the obstacles were drawn on the opposite side of the cable from the place where they hit, so a clear path said crash and a visible obstacle did nothing. They now stand where they hit.
2. **Hydrogen, clear obstacles:** smooth new shapes with a bright edge. The blocked part of the cable glows orange up to 90 metres ahead, exactly as wide as the obstacle. Nothing else on the cable is orange now (its stripes, collars and speed arrows are blue). The light dots bend round each obstacle early. Swinging obstacles swing gently in one place.
3. **Hydrogen, fair hits:** a hit is tested once, against the drawn shape less a small margin. Near an edge the spark is eased round it. A real hit is a hop and a short slow down, the steering never locks, and a short text says what to do.
4. **Hydrogen, points:** jumping over a ring gives 150, like a close call. Better runs are now easier, so two and three stars ask for 125,000 and 185,000 (before: 118,000 and 172,000).
5. **Hydrogen, the flight:** "Crash!" came before the rocket touched the rock or the cloud. The hit area now fits what is drawn.
6. **Race, giant wave:** it broke over the lanes and hid everything. It now runs beside the course, and two smooth rollers cross the lanes and throw the rider up. Obstacles in the landing zone sink away.
7. **Wind, waves beside the path:** the first one threw the rider sideways along its top. The rider now keeps the direction and goes straight up and over.

## How V13 was tested

Chrome without a graphics card, with outside addresses blocked. Hydrogen was played from start to end by a good and a middling automatic player; the first stage also with no hands at all, where every hit was a real obstacle in the way. Wind: the opening ride at laptop, sideways and upright phone sizes, and free roam. Race: the sea with the giant wave, the waterspout and the lightning, the sand with the sandstorm, and the whole page with a restart (a few seconds of each race only).
**Not tested:** a real phone, Safari, sound by ear, real frame rate, a full race of two people.

The older reports follow.

# QA report, Mishkat Arcade V10

Date: 26 December 2026. The publishing audit. The look, the rules, the stages and the scores of the games were not changed.

## What changed in V10

1. **Solar, messages:** new golden glass boards, smaller and higher. Only the task stays at the top right.
2. **Solar, trick button:** it could stop answering after boosts and touches on the scene. Fixed.
3. **Solar:** "restart" during the opening film jumped to the saved stage. It now plays the opening again.
4. **Solar:** the four discoveries of the desert could only be found once until the page was reloaded. Every new game and every free roam now has all four.
5. **Solar:** a finger resting on the screen was ignored when the next panel came. It now keeps turning the panel (checked in the code only).
6. **Solar, text:** the rocket discovery now says that hydrogen is a clean fuel and that only water vapor comes out.
7. **Hydrogen and geothermal:** if a device never reported that a finger was lifted, the game ignored every later touch. It now accepts the next finger. Leaving the window in the middle of a drag no longer leaves the steering stuck.
8. **Keyboards of Apple computers:** a shortcut with the Command key no longer leaves a direction key pressed.
9. **Arabic numbers:** «حركتان», «110 أمتار», and one line with two dots.
10. **Welcome page:** a picture, a title and a text when the link is shared, the logo as the page icon, a line when the internet is slow, and a clear message when a game cannot load.

## How V10 was tested

- **Safari's engine (WebKit):** all four games played from the start to the ending by an automatic player, and the welcome page with its four clips, sound, language, opening and return, sideways and upright. No errors. This is the engine of Safari on Linux, not a real iPhone.
- **A crowd on one screen:** 12 rounds of random play with up to five fingers, interrupted touches, pauses, turns of the screen, hidden page and jumps between stages, about 30,000 actions. After each burst the stick, jump, boost, trick and drag controls were checked. The same test on the older solar version finds the trick button fault.
- **Exhibition screen:** six visitors in a row who walk away in the middle of a game. Each time the page returned to a clean start in Arabic. The memory did not grow.
- **Internet:** a slow connection (1.6 megabits a second) and no connection, then the connection returns.
- **After the fixes:** all four games again from start to end in Chrome, and all their buttons by touch.

The older reports follow.

# QA report, Mishkat Arcade V9

Date: 26 December 2026. V9 is a polish pass over the four games and the welcome page. No rule of play, stage, story text or score value was changed. One scoring fault was closed: restarting a stage in hydrogen or geothermal no longer keeps the points of the unfinished try.

Tool: Google Chrome driven by automatic tests, with real clicks, key presses and touches, on a computer without a graphics card.

**Result: every automatic test passes, with no script errors and no missing files.** Not tested: iPhone and Safari, a real touchscreen, smoothness on real graphics hardware, a real gamepad, and the sound by ear. The steps are at the end.

## What changed in V9

- **All games:** leaving the page opens the pause menu, the pause menu is quiet, the sound comes back at the next touch, and the sound setting is shared with the welcome page.
- **Solar:** messages no longer cover each other on phones, long English messages stay on the screen, the super jump message returns after a restart, and restarting the big wave leaves no rings behind.
- **Wind:** Space and Enter no longer press the last sky button again. The waves and the message boards were not touched.
- **Hydrogen:** no freeze when the page is left at the moment the tank fails, no jump from the main menu into the launch, and the easier mode does not carry over into a new game.
- **Geothermal:** the names and facts of the rock layers are readable on bright sand, and the last label stays on the screen.
- **Welcome page:** a smooth way back from a game, and the exhibition mode stays on after a reload and clears everything the last visitor left.

## What was tested for V9

| Test | Result |
|---|---|
| Each game from start to ending, Arabic and English, then play again | Pass |
| Each fault repeated on the old version, then on the new one | Pass |
| Every button and layout: solar at 8 sizes, the other games at 844x390 and 390x844 | Pass |
| Random touches, keys, resizing and leaving the page: 3,648 actions over the four games, then a new game | Pass |
| Through the arcade: open, play, return, next game, both languages, web address and double click | Pass |
| Exhibition mode: idle, warning, reset, reload, clean start | Pass |
| Turning the phone in all four games | Pass |
| Memory after opening and closing six more games | Pass, does not grow |

The sections below describe V8 and stay as its record.

# QA report, V8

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
- **Moving the site:** if the address changes, update the complete addresses near the top of `index.html` and of each game file, or a shared link will show no picture.
- **Hidden tab:** all four games open the pause menu.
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
7. **Google Sheet.** Open one game and return. A new row should appear in the GAMES sheet, with version V10.
