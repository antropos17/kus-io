# Sugar economy: the wardrobe, missions and the chest

Sugar buys hats, patterns, eyes, a trail and a tray (`src/js/02-wardrobe.js`), missions pay sugar (`MIS_SUGAR`), and the chest on the end card can be reopened once for sugar. The design is in `docs/superpowers/specs/2026-11-26-sugar-economy-design.md`.

## The target

The whole paid collection in about 30 hours of play for a player who does not pay, the first purchase inside 15 minutes, then one every 15-30 minutes. The prices in `WARDROBE` are relative (they add up to 341 000 at `PRICE_K = 1`); `PRICE_K` scales all of them and rounds to 500.

## What was measured, and what was not

Before missions paid sugar (build `2eecc9d`, autopilot, normal difficulty, a fresh page for every run) the game paid about 200 sugar per minute of play with the chest, 11-12 thousand an hour, almost the same in every mode:

| Mode | Runs | Minutes of play | Sugar per minute | With the chest |
|---|---|---|---|---|
| Free (to death; after a win, «Вторая смена») | 40 | 359 | 166 | 185 |
| Free, weak autopilot | 40 | 232 | 172 | 198 |
| Free, easy | 20 | 265 | 187 | 206 |
| Free, hard (dies in ~40 s) | 20 | 15 | 72 | 130 |
| 3 minutes | 30 | 90 | 167 | 203 |
| 3 minutes, weak | 30 | 90 | 180 | 216 |
| Candy of the day (32 different days) | 32 | 96 | 164 | 200 |

Since then missions pay `MIS_SUGAR` × (1 + 0.6 × round) instead of a pattern and 15 sugar, so the income is much higher than the table.

## The measurement of 8.12 (build `354d78f`): `PRICE_K = 2.8`

`sugar-curve` on 4 chains × 15 hours, normal and weak autopilot (in the cloud, 4 cores: about 70 minutes each; the 8 × 35 run did not fit). Missions now pay as much as the runs themselves:

| Autopilot | Sugar an hour (runs + missions + chest) | Missions an hour | Wardrobe at `PRICE_K = 1` | `PRICE_K` for 30 h | First purchase at 2.8 |
|---|---|---|---|---|---|
| normal | 14 200 + 14 600 + 1 700 = 30 500 | 10.3 (up to round 13) | 11.5 h (11.3-11.7) | 2.82 (27-33 h: 2.53-3.10) | 11.8 min (10.4-16.7) |
| weak | 12 600 + 15 400 + 1 800 = 29 800 | 10.9 (up to round 14) | 11.8 h (11.6-11.9) | 2.72 (27-33 h: 2.45-3.01) | 15.5 min (14.5-28.6) |

So `PRICE_K = 2.8`: the whole wardrobe costs 955 000 and takes about 30 hours (normal) and 31 (weak); the cheapest item (the bow) costs 5 500, the next purchases come every 15-25 minutes. The hours past 15 are extrapolated at the pace of each chain's last half (the tables mark it with *); income still grows slowly with the mission rounds (about 28 000 an hour in the first 3 hours, 33-35 000 in hours 12-15), so the real time may be 1-2 hours shorter, still inside 27-33.

`MIS_SUGAR` stays 300. Raising it barely moves the first purchase (the first missions are finished after the first purchase is already near), it only shortens the long road: at 400 the fit is `PRICE_K` 3.28 with the same first purchase in minutes. The weak autopilot's first purchase is at the 15-minute edge; a cheaper first item would fix that, but the relative prices stay, so that is a design call, not a tuning one.

`AD_SUGAR` and `PACKS` were scaled by the same 2.8 so they keep their meaning: an ad is 800 (about 1.5 minutes of play at ~520 a minute, as the shop design intended), the packs are 14 000, 42 000 and 112 000 (the same 1.5 %, 4.4 % and 11.7 % of the wardrobe as before; about 27 minutes, 1.4 hours and 3.7 hours of play). The packs' store prices are still not set.

## The candy's level («Уровень конфеты»): the measurement of 16.12, `PRICE_K` stays 2.8

The candy's level (`src/js/10-level.js`) pays sugar through `ledgerAdd` at each level-up: `100 + 15 × level`, doubled when the level opens a new rank. A clean run's experience is the root of its peak mass × 3, half a point a bite, 4 a swallow whole, 15 a mission, 40 a win. The first idea (`20 + 5 × level`) was below 1 % of the income and nobody would have felt it; at `100 + 15 × level` a level-up is about a minute of play, roughly 3 % of the road.

`sugar-curve` on 4 chains × 35 hours, normal autopilot, the build with the level (no extrapolation this time: every chain played its 35 hours, 1176 runs, 0 errors, 88 minutes of wall time):

| Autopilot | Sugar an hour (runs + missions + levels + chest) | Missions an hour | Wardrobe at `PRICE_K = 1` | `PRICE_K` for 30 h | First purchase at 2.8 |
|---|---|---|---|---|---|
| normal | 31 500-37 700 per chain (chest 1 700) | 9.4 | 11.1 h (11.0-11.2) | 2.82 (27-33 h: 2.55-3.20) | 15.0-18.3 min |

So `PRICE_K` stays 2.8: the level's sugar takes the place of the 1-2 hours the 8.12 measurement expected to lose to its extrapolation. The first purchase (the bow, 5 500) comes at the end of the autopilot's first long free run in every chain: the autopilot lives to the 15-minute cap of its free runs and is paid only at the end, so the minute is set by that run's length, not by the prices (8.12 had the same step, 10.4-16.7). A real newcomer dies sooner and buys after a few short runs plus the first level-ups. The weak autopilot was not measured again.

## How to verify the prices: `tools/sugar-curve.mjs`

```
node tools/sugar-curve.mjs [chains=8] [hours=35] [diff=normal] [weak]
```

One chain is one profile in one tab playing runs back to back (free, free, 3 minutes, free, candy of the day, in a loop; the page reloads every 20 runs, the saves stay), so missions pile up as they do for a real player. Time moves by hand in 1/60 s steps with the game paused, about 12-16 times faster than real time per tab. Each run records `{ mode, min, banked, mis, chestEV }`. The hours to the whole collection and to the first purchase are worked out after the measurement for any `PRICE_K` (0.5 to 2.0), and for any mission payout:

- `MIS=300,400,500` tries several `MIS_SUGAR` values (a mission's payout does not change how the game is played, so one measurement serves all);
- `X2=1` doubles every run's sugar (a free ×2 per run, as planned for Steam) and the output also prints the `PRICE_K` that would give 30 hours there;
- `OUT=file.json` saves every run, `HTML=file` measures another build, `PAR` limits the tabs.

The full measurement is `OUT=normal.json node tools/sugar-curve.mjs 8 35 normal` and the same with `weak`, in the background (8 chains of 35 hours take about 2.5 hours). The acceptance: the median for the normal autopilot 27-33 hours, the first purchase within 15 minutes, the weak one close to it. If the hours are off, change `PRICE_K`; if the first purchase is late, raise `MIS_SUGAR` (early income grows faster than late) and fit `PRICE_K` again. Do not touch the relative prices.

There is no ×2 anywhere (decided 27.11), so one price list serves the web, the app and Steam. «Продолжить» (free once per free run in the app and Steam) makes a run longer but not richer per minute, so it does not move the hours. The tool's `X2=1` stays as an option for «what if every run paid double», without a build behind it.

In the app the shop also pays `AD_SUGAR` (800, `02-tuning`) for a rewarded ad, up to `AD_DAY` (3) a day. That is income per day, not per hour of play, so `sugar-curve` does not see it: 900 a day shortens the road mostly for players who play little. `AD_SUGAR` and the pack sizes in `PACKS` (14 000, 42 000, 112 000) are the first guesses scaled by `PRICE_K`; set the store prices to match before payments are configured.
