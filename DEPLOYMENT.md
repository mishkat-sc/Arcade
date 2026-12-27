# Putting Mishkat Arcade on GitHub Pages

You need the existing `Arcade` repository and a computer. Allow about 10 minutes.

## 1. Before you start

- **Helvetica licence:** the page and the games contain Helvetica Neue LT Arabic and Helvetica Neue. A public repository lets anyone download those files. Check that Mishkat's licence covers web use.
- **Public or private:** on a free GitHub plan, Pages needs a public repository. Private repositories need a paid plan.

## 2. Upload the files

1. Extract the ZIP. Open the `Arcade` folder that comes out.
2. Open your `Arcade` repository on github.com.
3. If it holds an older version, delete the old files first, so that no unused files stay behind.
4. Choose **Add file**, then **Upload files**.
5. Select everything **inside** the folder (`index.html`, `games`, `js`, `css`, `assets` and the `.md` files) and drag it onto the page. Do not drag the `Arcade` folder itself: `index.html` must be at the top level of the repository.
6. Wait until every file is listed, then press the green commit button. If GitHub offers a new branch, choose to commit to `main`.

GitHub accepts up to 100 files at once and 25 MiB for each file in the browser. The folder has a little over 100 files, so upload it in two rounds: first everything except `games/race`, then the `race` folder into `games`. Every file is under 25 MiB. The largest file is `games/wind.html`, about 19 MB. If the upload stops on a slow connection, upload the `games` folder's files one at a time.

## 3. Turn on Pages

1. In the repository: **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the branch `main` and the folder `/ (root)`, then **Save**.
4. After a minute or two the address appears at the top of the same page.

The addresses will be (the capital A matters):

- Arcade: `https://mishkat-sc.github.io/Arcade/`
- Solar: `https://mishkat-sc.github.io/Arcade/games/solar.html`
- Wind: `https://mishkat-sc.github.io/Arcade/games/wind.html`
- Hydrogen: `https://mishkat-sc.github.io/Arcade/games/hydrogen.html`
- Sun and Wind Race: `https://mishkat-sc.github.io/Arcade/games/race/index.html`
- Geothermal: `https://mishkat-sc.github.io/Arcade/games/geothermal.html`
- Exhibition screen: `https://mishkat-sc.github.io/Arcade/index.html#kiosk`
- Short links: `https://mishkat-sc.github.io/Arcade/solar`, and the same with `wind`, `hydrogen`, `geothermal` and `race`
- In English: `https://mishkat-sc.github.io/Arcade/?lang=en`, and the same `?lang=en` at the end of a game's own address

## 4. Check it

1. Open the arcade address on a computer and on a phone.
2. Start each game once and come back. Then change the page to English and open one game again: it should be in English.
3. Look at the GAMES sheet: a new visit and one row for each game should appear.

After any later change, wait two minutes and reload. If an old version still shows, reload with Ctrl+F5, or open the page in a private window.

## What needs the internet

- Loading the page and the games from the address. A game downloads once, when it is opened: wind 19 MB, race 14 MB, solar 9 MB, geothermal 8 MB, hydrogen 6 MB.
- Sending rows to the Google Sheet. Without internet the games still work, and the rows wait on the device and go out later.

Nothing else is used: no server, no database, no outside fonts, scripts or pictures. For a place with weak internet, copy the folder to the computer and open `index.html` there.

GitHub Pages allows about 100 GB of downloads a month. A visitor who opens all five games downloads about 75 MB, so that is roughly 1,300 such visits a month.
