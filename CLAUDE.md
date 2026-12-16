# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# КУСЬ.io

A browser game in the spirit of agar.io: soft candies bite pieces off each other, and the wounded one keeps eating. Canvas 2D, no libraries, no server. Played on PC and on phones (the iPhone must work).

- Site: https://antropos17.github.io/kus-io/ (GitHub Pages, branch `main`, repository root)
- The game speaks Russian (КУСЬ.io) and English (BITE.io); code comments are in English
- English address: https://antropos17.github.io/kus-io/en/ (`en/index.html`, hand-written): chats show its English preview (`og-en.png`), then it opens the game with `?lang=en`

## Commands

```
npm install        once: prettier and playwright-core
npm run build      build index.html from src/
npm test           build and run the tests in headless Chrome (needs an installed Chrome)
npm run format     prettier over src/js, tools, tests
node tests/run.mjs soak    only the tests whose name contains "soak" (no build: run npm run build first)
node tools/wrap-curve.mjs 30 normal    the autopilot's runaway-wrapper catch rate and its share of a run's sugar (see docs/stages.md «Фантик»)
node tools/sugar-curve.mjs 8 35 normal [weak]    hours of play to the whole wardrobe and to the first purchase, for any PRICE_K and MIS_SUGAR (MIS=300,400 X2=1 OUT=f.json; a smoke run is `2 1`, a full one of 8 chains × 35 hours takes about 2.5 hours of wall time, see docs/sugar.md)
node tools/announce-curve.mjs 20 normal    how often each word of swallows in a row comes per run (add weak, or daily=<twist>)
node tools/tune.mjs tune.wav [menu run boss]    the music rendered offline to a WAV (bars of each mood; SFX=1 lays the game's sounds over it to judge the mix)
node tools/perf.mjs 6 3    frame cost on an emulated phone (CPU x6, 390x844): first frame, real-loop fps, style/layout per second, update/render ms
SKIN=galaxy node tools/perf.mjs 6 3    every candy on the field in one pattern: the worst case for a pattern's frame cost (compare with SKIN=dots on the same build; real fps on a busy machine is noisy, see docs/skin-art-perf.md)
node tools/skin-shots.mjs <dir> [ids]    the same menu and run screenshots of four patterns at 360x640 and 390x844 (HTML=file for another build), for before/after of skin work
npm run check      exit with an error if index.html does not match src/
npm run lint       lint src/js as the page runs it (one block): t('…') under a local `t`, a top-level TDZ across files, undefined names
npm run icons      rebuild the store icons and splash in store/ (App Store 1024, Android adaptive layers, 2732 splash, Play 512, Windows .ico) and the page's own tab and home-screen icons in src/index.html, and the Android app's launcher icons and splashes in android/app/src/main/res/, then build, from tools/art/: the КУСЬ artwork (icon 4) with the studio O in the corner, and the studio splash's first frame
npm run android    build, copy the page to www/ (tools/www.mjs) and `cap sync android`; then open android/ in Android Studio (Otter 2025.2.1 or newer) to run or build it
npm run og         rebuild og.png and og-en.png, the 1200×630 link preview pictures (Russian, English), from a real frame of the game
npm run shots      rebuild the README screenshots in docs/media/ from real frames of the game
npm run fonts      rebuild src/fonts.css (the fonts embedded as woff2 data, with their OFL licence texts) from Google Fonts, then build (needs the network)
npm run sfx        rebuild src/js/05-sound-data.js from tools/sfx.json, then build (needs ffmpeg and the earshot takes on disk)
npm run splash -- <dopaminica-splash-v4b.mp4> <splash-sound.wav>    rebuild src/js/00-intro-data.js (the Dopaminica studio splash, 720x1280, with the game's own sound as AAC; the video's own track is always dropped) from the approved video, then build (needs ffmpeg)
```

The tests use the installed Chrome (`channel: chrome`); another binary: `CHROME=/path/to/chrome`. Every test browser is pinned to `locale: 'ru-RU'` (headless Chrome is English, and the game picks its language from the browser); `open({ locale: 'en-US' })` gives an English page.

Deploying: `npm test`, commit `src/` together with the built `index.html`, `git push`. Pages updates within a minute. `.github/workflows/check.yml` runs `npm run check`, `npm run lint` and the tests on every push and pull request.

## The main rule

`index.html` in the root is GENERATED. Edit only `src/`, then `npm run build`. The built file is committed: Pages serves it, and it is also a self-contained page (one file, no network requests: the fonts are embedded) that can be sent around or opened as `file://`.

`og.png` in the root is the preview picture for chats (`og:image`). It is a separate file next to the page: the page does not load it, so it does not break the "one file" rule. The tab icon (64 px) and the «Add to Home Screen» icon (180 px) are PNG data URIs in the `<head>` of `src/index.html`, written by `npm run icons` from the same picture as the store icons.

`android/` is the Capacitor Android project (`capacitor.config.json`: app id `io.github.antropos17.kus`, `webDir` `www/`, which is not committed). Its icons and splashes come from `npm run icons`; its name is `KUS.io`, `КУСЬ.io` on a Russian phone (`res/values-ru`). `store/` holds the app store icons and the splash screen made by `npm run icons` (names as `@capacitor/assets` expects them, plus `play-512.png` and `kus.ico`). The page does not load them; they are committed so the app and desktop wrappers can be built without Chrome.

Sound takes are made outside the repository with earshot (https://github.com/Leonxlnx/earshot, MIT) and embedded as data, so the page stays one file. `tools/sfx.json` says which earshot design plays each event and names the folder with the takes (`src`); `node tools/sfx.mjs pick <event> <design|synth>` swaps one and rebuilds. An event set to `null` there plays the synth. `SFX_SRC=<folder> node tools/sfx.mjs` builds from another takes folder (with a `candidates.json` and `variants/<event>__v<N>.wav`); events that folder has no candidates for keep the takes already in `05-sound-data.js` unchanged, so one machine can add an event without the others' wav files. The takes were picked from earshot's descriptions and measurements: nobody has listened to them in the game yet.

## How it is put together

The game's own words (run, shift, life, clean run, bank, run pot, payout, missions' debt, sugar ledger) are defined in `GLOSSARY.md`; use them in code, comments and tests.

`tools/build.mjs` inserts `src/fonts.css` (GENERATED by `tools/fonts.mjs`: Nunito 700-900 with latin, latin-ext (ş, ə, ğ in names) and cyrillic, Rubik Bubbles with latin and cyrillic, as data URIs; do not edit), then `src/style.css`, and all of `src/js/*.js`, in name order, into the template `src/index.html` at the markers `/*__CSS__*/` and `/*__JS__*/` (each exactly once). The JS pieces end up in ONE `{ ... }` block, so:

- all top-level `const`/`let`/functions are shared by all files, there are no imports;
- file order matters: a `const`/`let` from a later file must not be touched at the top level of an earlier one (TDZ). Inside functions it is fine;
- a new file gets a number by its place in the load order.

| File | What is inside |
|---|---|
| `00-intro-data` | GENERATED by `tools/splash.mjs`: the studio splash video as base64 (`INTRO_MP4`). Do not edit by hand |
| `00-intro` | the Dopaminica splash `#intro` before the menu (`intro.up()`, `intro.press()`, `intro.end()`): once a session (`sessionStorage` `kus.intro`), with sound made for the game on Higgsfield (the studio video's own sounds were licensed for that video only and never go in). It tries to play with sound; where the browser wants a tap first it waits on the first frame with «Нажми» (`#intro.wait`, `intro.tap`/`intro.click` in `STR`) and the lift of that tap or a key starts it with sound (a pad press starts it silent). While it plays a tap, a key or a pad button skips it (the key does nothing else), Escape skips at once; while it is up the phone's status bar (`theme-color`) takes its navy; reduced motion skips it; a refused play or a stall ends it by itself; automated browsers skip it unless the address has `?intro=1` |
| `00-save` | `save`, the one door to `localStorage` (`str`, `int`, `json`, `has`, `set`, `del`, `keys`): each read stands alone, so a missing, blocked or broken key gives its default and the keys after it still load; a refused write is dropped. No other file touches `localStorage` (a test checks). In the app (`saveMirror`, Capacitor `Preferences`) every change is also copied to the Preferences entry `kus.save` (0.5 s later, and on going to the background); a boot whose localStorage lost `kus.live` while the copy has it puts the copy back and reloads. «Сбросить прогресс»: a page whose last one left the mark `kus.wipe` removes every `kus.*` save except `KEEP_SAVES` before any other file reads one |
| `01-helpers` | `clamp`, `lerp`, `rand`, `angDiff`, `vnoise`, `FONT` |
| `01-lang` | the language: `LANG` (`kus.lang`, else the link's `?lang=`, else the phone's language), the string table `STR` and `t`, English candy names `EN_NAMES` with `nameOf`/`accOf` (Russian names stay the save keys), `applyLang` for the markup: `data-t` text, `data-th` html, `data-ta` aria-label, `data-tt` title, `data-tp` placeholder, `data-tc` a `data-c` attribute that CSS shows with `content: attr(data-c)` |
| `02-ledger` | the sugar ledger, the one writer of sugar: the bank `sugar` with its save `kus.sugar` (`ledgerAdd`, `ledgerSpend`), the run's pot `run.sugar` (`ledgerPot`; `earn` in `10-flow` adds the HUD), the missions' debt `M.owed` (`ledgerOwe`), the payout `ledgerClose` (a clean run's pot plus the root of its peak mass), `ledgerLoad` at boot (pays a debt left by a run that never ended), the chest `CHEST` and `ledgerChestBase`. It keeps numbers and saves, never shows them |
| `02-wardrobe` | the sugar wardrobe: `WARDROBE` (base prices per slot hat, skin, eyes, trail, tray), `PRICE_K` (the one price multiplier), `priceOf`, `owns`, `buyItem`, `loadOwn` (moves old saves), `cheapestUnowned` |
| `02-tuning` | world constants, `massToR`, `biteOf`, `lethalFor`, palettes, `PICK` bonuses, hats, patterns (`SKINS`, `skinTile`, `drawSkin`), bot names |
| `03-dom` | `$`, canvas, `resize`, `PIXEL_BUDGET`, safe-area insets |
| `04-state` | `PLATFORM` (`'web'`, `'app'` when `window.Capacitor.isNativePlatform()`, `'steam'` when the desktop wrapper's preload calls `contextBridge.exposeInMainWorld('KUS_PLATFORM', 'steam')`; a plain assignment in a preload stays in Electron's isolated world), `PUBLIC_URL`; shared state: `blobs`, `food`, `parts`, `player`, `state`, `mode`, `cam`, `calm`, `input`, `stick`; settings `SET`, difficulty `DIFFS`, cheats `CHEAT`, missions `M`, `haptic` |
| `05-sound-data` | GENERATED by `tools/sfx.mjs` from `tools/sfx.json`: recorded takes for the sound events, mp3 as base64 (`SFX_DATA`). Do not edit by hand |
| `05-sound` | `Sfx`: each event plays a recorded take decoded on the first tap, and the old Web Audio synth when there is no take or it has not decoded; there are no separate audio files |
| `05-tune` | the music, played by Web Audio on the sounds' context (`Tune`, `TUNE`, `tuneMood`): four chords in C on a 16th grid scheduled ahead of the audio clock; moods `menu` (bass, marimba on the beat), `run` (drums, busier marimba, an 8-bar whistle tune), `boss` (faster, A minor, a kick on every beat), taken on the next bar line. «Музыка» in the menu's settings (`SET.music`, not on the pause card: no row to spare at 360×640), the sound button, a pause and a hidden page turn it down. About 9 LU under the sounds, measured offline; nobody has listened to it on a phone yet |
| `06-softbody` | `Blob`, wounds, `updateBlob`, the ring of points (`computeTargets`, `stepPoints`), contacts, `jolt` (jelly wobble) |
| `07-bites` | `Strand` (the stretchy strand), `Chunk` (a bitten piece), `Gulp`, `checkBites`, `doBite`, `swallowWhole`, the dash, the tongue |
| `08-bite-fx` | the sakuga bite (docs/bite-fx.md): `sakugaBite` (the player's bite: star, speed lines, wedges, moons, crystals, cream, drops, sugar, the dark blink), `hurtFx` (a bite on the player), `biteWhy`/`biteWord` (one word by priority), stains `splats`, `hopStep` (height over the tray for drops, sugar and crumbs), `BFX` |
| `08-food-particles` | sprinkles, crumbs, bonuses, particles, floating text |
| `09-bots` | bot AI, spawning, hedgehog, piranhas, cake, `population` |
| `10-announce` | swallows in a row: `ANN` (window 5 s), the chain `ann` (`annSwallow` from `swallowWhole`), the big word `#announce` across the screen (`annShow`, `annFit` puts it above or under the player's candy clear of the HUD and the controls, `annFrame` runs it in real time and holds it in a pause), glow and sprinkles from step 4; `annRecord` puts «Новый рекорд!» in gold on the same layer once a run when the peak passes the record of its mode (not under `REC_MIN`, not with cheats) |
| `10-album` | the album of eaten bots: `STICKERS`, rows `ALBUM_ROWS`, `pickBotName` (how often each name comes onto the field), `albumEat` (called from `swallowWhole`), the end-of-run line, the album page and `paintSticker` (the game's own drawing code on a stand-in candy) |
| `10-daily` | "Конфета дня" (candy of the day, mode `daily`): the twist of the day `DAILY` by the local date (`dailyOf`), `day` — the twist in force, the best of the day and the days-in-a-row streak (`dailySave`) |
| `10-stages` | the stages of a free run (`STAGE`, `stg`): piranha raid, sweet rain, the Big Cake boss (`BOSS`, `b.boss`), the win (`stageWin`, `kus.clear`) and the second shift (`secondShift`); `stagesOn()` keeps the ordinary cake and packs off a free run; `renderStage` fills the HUD line `#stage` |
| `10-streak` | the bite streak's juice (×N over the candy, fuses, stamps, sugar rush, the summary pill) and the runaway wrapper (`WRAP` in `02-tuning`) |
| `10-flow` | missions and patterns, the menu's start of a game (`startGame`) and the way back (`toMenu`), the end card, `updateCamera`, `updateHUD`, the main `update` |
| `10-run` | the run lifecycle (GLOSSARY.md): the record `runRecord`, a run starts (`runStart`), the next shift starts (`runShift`), a life starts (`runLife`) or ends (`runDeath`, `runTimeUp`), the run ends with its payout (`runEnd`, `runLeave` from the menu), and `runTick` (the timed clock, «Продолжить»'s delay, the 1.6 s comeback, the end card at 1.1 s) from `update` |
| `10-level` | the candy's level: experience per clean run (`runXp`: the root of the peak mass, bites, swallows whole, missions, a win), the total `lvlXp` (`kus.lvl`), `lvlOf`, ranks every few levels (`LVL.ranks`, `rank.N` in `STR`), sugar per level-up through `ledgerAdd` in `runEnd` (`lvlSugar`), the end card's row that fills and pops (`lvlShow`) and the menu's chip (`lvlChip`) |
| `10-hud` | the cream-pill HUD: the sugar pill (odometer, `sugarFly` cubes flying into it), the stage pill with jaws, the buff coins |
| `11-draw-world` | the tray, `buildPath` (body outline), sprinkles, strands, wounds |
| `12-draw-face` | mouth (`mouthGeo`, `drawMouthBack`, `drawMouthFront`), eyes, tongue, hats |
| `13-draw-body` | bodies, pieces, labels, minimap, `render` |
| `10-continue` | «Продолжить» in a free run of the store builds: `CONT`, the mass journal (`contLog`, `contMass`), the window `#cont` with its real-time timer (`contShow`, `contYes`, `contNo`, `contFrame`); `runDeath` hands it the death when `contCan()` |
| `14-gamepad` | the Gamepad API read once a frame (`padPoll` from `frame`), pad mode `padMode`/`setPad` (body class `pad`, set in `04-state`). In a run the left stick feeds `stick` and the buttons `input`; on the screens the d-pad or stick moves the focus to the nearest button that way (`padRoot`, `padItems`, `padNav`, `padHome`), A presses it, B goes back, LB/RB step through the open items of a `.pr` row |
| `14-input` | mouse, keyboard, joystick and buttons on phones, choosing flavour, pattern and hat in the menu, the folding menu sections (`renderSecs` writes what each head shows) |
| `15-admin` | the admin panel with cheats |
| `15-native` | the app's real bridge `window.KUS_NATIVE` over the Capacitor plugins AdMob (rewarded ads, non-personalised, the UMP consent form) and RevenueCat (`Purchases`: products, purchases, past purchases through `onPurchase`, which is also the restore after a reinstall); the ids to paste are `NATIVE_IDS` (Google's sample ad units until then) and the AdMob app id in `android/app/src/main/res/values/admob.xml`, see docs/monetization.md. It does nothing when `KUS_NATIVE` already exists (the tests' fakes), off the app, or without the plugins |
| `15-shop` | the app's sugar shop `#shop` (button `#shopBtn` in the menu's bank row): the bridge `NATIVE`, sugar for a rewarded ad (`adWatch`, `adsLeft`, `kus.ads`), packs (`loadPrices`, `buyPack`, `credit`), bridge timeouts `SHOP`, messages for later (`late`, `lateFlush`) |
| `16-system` | the app's system plugins (`CAP`): Android «Назад» (`sysBack`: closes the top window like the gamepad's B, pauses a run, the end card goes to the menu, the menu exits the app) and `navigator.share` from the Share plugin where the WebView has none |
| `16-settings` | pause (also on window `blur`), settings (one set, moved by `setHome` between the menu section and the pause card; the «Экран» row `fullSeg`, `fsOk`, `setFull`), «Сбросить прогресс» (menu only, two presses), «Об игре» with the licence texts read from the fonts' comment, the challenge link |
| `16-trophy` | the live glaze frame of the trophy win card (canvas, drawn only while the card is shown) |
| `17-boot` | `adapt` (automatic graphics tuning), `frame`, startup, `window.__kus` |

A frame: `frame` → `update(dt)` (bots, bodies, collisions, bites, food, rings of points, camera, HUD) → `render()`.

A bite step by step (`checkBites`): wind-up → snap → `doBite` → the piece is held in the teeth and stretches on a strand → chewing → `Chunk.finish` (the mass is added).

`window.__kus` in `17-boot` gives the tests the state and functions (`PLATFORM`, `flash` (sets the bite flash), `LANG`, `t`, `STR`, `EN_NAMES`, `nameOf`, `player`, `blobs`, `update`, `render`, `place`, `spawnBot`, `spawnSpecial`, `Sfx`, `cam`, `CHEAT`, `pause`, `setLod`, and for the sugar ledger: `sugar`, `setSugar` (sets the bank without saving), `ledgerAdd`, `ledgerSpend`, `ledgerPot`, `ledgerClose`, `ledgerOwe`, `ledgerChestBase`, `CHEST`; for the HUD, streak, wrapper and trophy work: `streak`, `stamps`, `texts` (floating numbers and words), `wrap`, `reveal`, `spawnWrap`, `clearWrap`, `WRAP`, `sugarFly`, `hud` (`sugarShown`, `air`, `sugarSettle`), `trophy`, `stages.kind`; for the announcements and the heavy bite: `ann`, `ANN`, `annShow`, `annSwallow`, `annReset`, `annFrame`, `HEAVY`, `heavyBite`, `parts`, `die` (`runDeath`), `runEnd`; for the sakuga bite: `BFX`, `splats`, `addSplat`, `biteWhy`, `time`, `food`; for the gamepad: `pad`, `PAD`, `padPoll`, `padRoot`, `padItems`, `padNav`, `padHome`, `setPad`, `padMode`, `setTouch`, `stick`, `input`; for «Продолжить»: `cont`, `CONT`, `contShow`, `contYes`, `contNo`, `contFrame`, `contMass`; for the shop: `NATIVE`, `SHOP`, `AD_SUGAR`, `AD_DAY`, `adsLeft`, `adWatch`, `openShop`, `closeShop`, `shopOpen`, `PACKS`, `credit`, `buyPack`, `loadPrices`). Tests fake a store build with `STEAMFAKE`, `APPFAKE` and `NATFAKE` (the app with a bridge steered by `window.__nat`). Tests fake a pad with `PADFAKE` (a `navigator.getGamepads` over `window.__pad`, `__press(i, on, value)`). The easiest way to test a new mechanic is through it.

Saves in `localStorage`, read and written only through `save` (`00-save`): `kus.name`, `kus.color`, `kus.hat`, `kus.skin`, `kus.eyes`, `kus.trail`, `kus.tray`, `kus.own` (what the player bought with sugar, per slot), `kus.best`, `kus.best3`, `kus.mode`, `kus.diff`, `kus.set`, `kus.sugar` (the bank), `kus.m` (missions and unlocked patterns; `owed` — the missions' debt, sugar of a run not paid out yet), `kus.seen` (hints already shown), `kus.cheat` (read only when `PLATFORM` is `'web'`), `kus.lbmin`, `kus.daily` (candy of the day: date `d` like 20261123, best of the day `best`, days in a row `streak`, longest streak `top`, the last missed day a freeze forgave `fz`: one missed day is forgiven, the next only 7 days after it), `kus.album` (album: `c` — times each sticker was swallowed whole, `r` — ids of rows already paid), `kus.albumOld` (ids of stickers opened before `NEED`, written once so they stay open), `kus.clear` (free-play wins: the fastest first-shift clear `best` in seconds, the number of clears `wins`), `kus.lang` (the language chosen in the menu's settings, `ru` or `en`; without it the phone's language decides), `kus.ads` (rewarded ads watched today in the app: local date `d`, count `n`), `kus.tx` (the purchase transaction ids already credited, up to `TX_KEEP`), `kus.lvl` (the candy's total experience; the level is worked out from it). `kus.live` marks a localStorage that the app's copy (`saveMirror` in `00-save`) has seen; it is kept by a reset. `kus.wipe` is the mark «Сбросить прогресс» leaves for the next page; a new save key is progress by default and is wiped too, unless it goes into `KEEP_SAVES`.

## Decisions that must not be broken

- No freeze frames and no pauses of game time on a bite: the player took them for hangs. Time slows down only when swallowing whole, in a smooth curve.
- No random camera shake: a kick goes through a spring (`cam.kx`, `cam.ky`, `cam.zk`). To give a kick: `cam.shake = strength; cam.sa = angle`.
- All movement is computed from `dt` and is the same at 30 and at 120 frames per second. Do not write "per frame" (`*= 0.9`), write it through `Math.exp(-dt * k)`.
- `calm` (the system setting "reduce motion") turns off flashes, camera kicks and the slow-down.
- Gamepad (standard layout): left stick moves like the touch joystick (dead zone `PAD.dead` 0.18, a stick in it stops the candy), A or RT bites (held: a new bite after each cooldown, like the touch «Кусь»), B or LT tongue, Start pause, Select sound. On the screens: d-pad or stick moves the focus (repeat after 0.4 s, then every 0.12 s), A presses, B closes the album, the pause or the end card, LB/RB step through the open items of the row in focus (else the flavours). Pad mode starts on a press or a push out of the dead zone, never on drift; a mouse move, a mouse or finger press, or a key ends it. In pad mode the glyphs A, B, ☰ and the pad's help lines replace the key hints, and page text is at least 12 px (Steam Deck, 1280×800). Unplugging the pad in pad mode pauses the run.
- Every new button or choice must be a `button`, `[role=radio]` or `a[href]` inside its window (`#menu`, `#over`, `#pause`, `#album`, `#adm`): otherwise the gamepad cannot reach it and the walk test fails. A new overlay window goes into `PAD_ROOTS` (top first) and, if it has a main button, `PAD_HOME` (`14-gamepad`). The name field and the admin button are skipped on purpose.
- PC: the mouse steers; WASD and the arrows steer too (eight ways at full stick, no key held stops the candy, a mouse move hands back). Space or a left click bites; E, Shift or a right click is the tongue (E because five quick Shifts open Sticky Keys on Windows). A window that loses focus pauses the run, like a hidden tab. In pad mode `haptic()` rumbles the pad.
- The pause redraws the canvas 15 times a second, not every display tick. «Не больше 60 кадров» (`SET.cap`, off by default) skips the display ticks that come sooner than 1/60 s.
- Phone: the joystick appears under the finger anywhere on the screen, buttons «Кусь» (bite) and «Язык» (tongue), everything fits in 360×640 and in landscape 844×390. After interface changes look at both sizes.
- The difficulty `DIFFS`, the rescue from a lethal bite (`graceT`) and the allowances for a small player in `09-bots` keep a newcomer alive. Check the balance with the autopilot (`player.ai = newAI()`), not by eye.
- The first run's snack (`tutorPrey`, `b.tame`) is the newcomer's alone while it is tame: bots neither hunt nor bite it (`botThink`, `biteScan`), as with the boss. Without that a bot ate it in about a quarter of first runs within 3 s.
- Stages are for free play only. In `t3`, `daily` and the world behind the menu the cake and the piranha packs come as before (`population` in `09-bots`); in a free run the piranhas come only as stage raids and the cake only as the boss. Thresholds are the player's peak mass of the life (150, 600, 1600) with time ceilings for the first two (0:45, 2:00); nothing new starts while the boss is on the field.
- The boss is the player's alone: bots neither bite it nor hunt it, and it bites only the player (`biteScan`, `botThink`). A win is a slow-down arc (`slowT`, `slowLen`, `slowDip`), never a freeze, and with cheats it does not count.
- The big word of swallows in a row (`10-announce`) counts only the player's own swallows whole, each within `ANN.win` s of the last (2 «Двойной кусь!» … 5+ «Монстр кусь!!!»). It pays nothing, works in every mode and in the boss fight, but swallowing the Big Cake does not count and ends the chain. It rides the swallow's own slow-down, never adds one; the streak stamp of the swallow that brought it is not shown, and a stamp already up makes way (later bites stamp as usual).
- The heavy bite (`heavyBite` in `10-streak`, from `doBite` for a streak bite ×2+ of the player) changes only the picture and the sound: the candy swells (`b.swell`, a draw-time scale), the drops of filling fly bigger, `crunch` plays instead of `chomp`. The piece's mass, the sugar and the streak's own numbers are untouched; a swallow and a bonus pickup do not trigger it.
- The sakuga bite (`08-bite-fx`, docs/bite-fx.md) is for the player's bites and bites on the player; bots among themselves keep the old ring and strokes. The dark blink of the victim (×3+) lasts 0.05 s at most once per 0.4 s (fewer than 3 flashes a second); stains on the tray only from ×2, at most `BFX.splatMax`; a crumb flies off the bite and can be eaten only once it lies (`f.h`). One word per bite by `biteWhy` priority (cherry, wound, leader, lunge), none while the big word of swallows is up. Mass, sugar and streak numbers are untouched. `calm` drops the star, lines, wedges, moons and the blink.
- The wrapper's reveal (the dimmed edges and the counting number after a catch) never pauses game time. The wrapper appears only in a clean run, after a ×5+ streak lapses on its own, at most one at a time. Bots ignore it; the player's autopilot chases it (that is how `wrap-curve` measures it).
- `sugarFly` is called after the sugar is added to `run.sugar`, in the same turn: the cubes only show a sum that is already paid, and the pill's odometer catches up when they land.
- The trophy card is only for beating the Big Cake (`run.won`). Death, `t3` and `daily` keep the ordinary end card.
- Ads and purchases exist only when `PLATFORM` is `'app'` and the wrapper gives the bridge `window.KUS_NATIVE` (`ad`, `products`, `buy`, `onPurchase`; `15-shop`; optional `haptic('light' | 'heavy')`, which `haptic()` in `04-state` prefers in the app), and only in the menu's sugar shop: packs `PACKS` (`02-wardrobe`, the price always comes from the store) and up to `AD_DAY` rewarded ads a day for `AD_SUGAR` each. No ad ever plays in a run or on the end card, and there is no ×2 anywhere. A purchase is credited once per transaction id (`kus.tx`), also when it arrives later through `onPurchase`. «Продолжить» (`10-continue`) is free, once per free run (each `run`, so «Вторая смена» gets its own), in `'app'` and `'steam'` only: never for sugar, money or an ad; the candy comes back with the most mass of its last 3 s, at `safeSpawn` with `spawnT = 3`, and the run is paid only on «Нет», the 5 s timer or leaving to the menu. The web page never changes because of the flag. Outside the web the admin panel is hidden, saved cheats are not read, and shared links always point to `PUBLIC_URL` (`shareBase` in `16-settings`). Tests fake a wrapper with `open({ init, origin })`.
- Sugar is written only by the ledger (`02-ledger`): the bank `sugar` and the run's pot `run.sugar` change through its functions, anyone may read them, and the test «only the ledger writes» fails on a write anywhere else (the `__kus.setSugar` hook is the one exception). The ledger does not show anything: each caller refreshes its own display.
- A run is paid exactly once: `runEnd` (`10-run`) holds it, and a second call does nothing. Every way out of a run (death, the clock, the win, «Нет», leaving to the menu) goes through it; a new life starts only through `runLife`, which also clears the old streak.
- A run pauses when the page is hidden and when the window loses focus (`blur`: Alt+Tab, the Steam overlay). Full screen (the «Экран» row, F11, Alt+Enter) is for PCs only: hidden on touch and in the app; Alt+Enter never starts a run.
- The page stays one file with no external scripts. No syntax or CSS newer than what iOS 15 Safari has (`inset`, for example, has already been replaced).
- The ES5 script embedded at the start of `<body>` shows errors on screen. Do not touch it and do not move it to modern syntax.
- Every text a player sees goes through `t('key')` with both languages in `STR` (`01-lang`); candy names go through `nameOf`. Never call `t()` in a scope that has its own local `t` (about 100 places use `t` for a time, a button or a twist): the call throws «t is not a function». Rename the local instead. `npm run lint` catches every such call.

- The wardrobe's target pace is 30 hours of play for the whole collection with the first purchase inside 15 minutes. `PRICE_K` (`02-wardrobe`) is 2.8 and `MIS_SUGAR` (`02-tuning`) is 300, measured on 8.12 (normal autopilot 30 h, weak 31 h, first purchase 12-16 min) and again on 16.12 with the candy's level paying sugar (normal 30 h, `PRICE_K` for 30 h 2.82). Change only those two, and only after a `node tools/sugar-curve.mjs` measurement; the relative prices in `WARDROBE` and the ids stay. See `docs/sugar.md`.

## The album

A sticker opens when the player has swallowed that bot whole `NEED[tier]` times in runs without cheats (tier 0 once, the rarer tiers three times; the page shows the progress as «2 из 3»); a full row pays `ROW_SUGAR` sugar once. Each bot name has a fixed look in `BOT_NAMES` (flavour, pattern, hat), so the sticker matches the candy on the field. A row's tier in `ALBUM_ROWS` sets how often its names come onto the field (`TIER_W`) and how many swallows its stickers need (`NEED`). Pace the album with `NEED`, not `TIER_W`: fewer common names make the field a crowd of twins. Measure a change with `node tools/album-curve.mjs 30 normal` and `node tools/album-curve.mjs 30 normal 300 weak` (`album` gives the median stickers after 1, 3, 5, 10, 30 and 60 runs, `twinsOnField` the bots sharing a name), not by eye. With `NEED = [1, 3, 3, 3]` the autopilot opens 10–11 of 30 in 10 runs (weak: 10), 4 in the first run, and the field keeps about 8.7 twins, the same as before `NEED`.

- A new ordinary sticker: add the name to `BOT_NAMES` with its look and to one row in `ALBUM_ROWS`. Rows hold five stickers.
- A special enemy (hedgehog, piranha, cake): push an entry to `STICKERS` after the loop, for example `{ id: 'hedgehog', name: 'Ёж', row: 'special', tier: 0, take: (B) => B.kind === 'hedgehog', look: { pal: PAL_HEDGE, kind: 'hedgehog' } }`, and add a row `['special', '…', 0, ['Ёж', …]]` whose names are the entries' `name`. `paintSticker` dresses the stand-in in `look`, so `kind` brings its own drawing. Names of special rows are not given to ordinary bots: leave them out of `BOT_NAMES`. The `id` is the save key: never rename one.

## Performance

- `adapt` in `17-boot` lowers the detail (`lod` 0/1/2) and the resolution (`quality`) when frames drop or the script takes more than 62% of a frame. The canvas size changes mid-round no more than once every 12 seconds.
- Heavy in drawing: the mouth and face, the tray, body gradients. Body outlines and fills go through one `Path2D` per body (`buildPath`).
- In hot loops do not create needless objects and do not use `clip`, except in the places that already have it.
- The pause has «Показывать FPS» (show FPS): frames, the worst frame, script time, detail level.

## Tests

`tests/run.mjs` checks: startup on PC and phone, the store builds («Продолжить», the shop's ads and packs over a faked bridge), the gamepad (the run, every button of every screen reachable with the d-pad, glyphs, 1280×800), buttons within the screen, bite rules (hedgehog, cake, shield), the streak and the jelly (the streak's label, fuse, stamps and summary; the runaway wrapper, its reveal and payout; the cream-pill HUD on both phone sizes; the trophy card and its glaze), difficulty and graphics, every sound, a three-minute autopilot run on ragged frames (NaN, leaving the field, position jumps, stuck states). Add a check for a new mechanic there too.

The tests do not see the picture and do not hear the sound. Check the look with screenshots; nobody has checked the game automatically on a real iPhone.

## What is not there

- Multiplayer: it needs a server, for now all rivals are bots.
- Telegram Mini App: the code detects running inside Telegram, but no bot has been created.

## Progress tracker

Руслан and Сеймур follow this project on a shared tracker, and Claude posts every finished stage there. The protocol is in `tools/tracker/README.md`.

- Before starting a change that is visible on screen, take a "before" screenshot of the affected screen: `node tools/tracker/report.mjs shot <url> .claude/shots/<slug>-before.png`. After the change is verified, take the "after" shot of the same screen, size and state.
- After a `git push` or a finished, verified stage, post the stage with both screenshots, its section and the change lines (`+` new, `~` changed, `!` fixed, `-` removed).
