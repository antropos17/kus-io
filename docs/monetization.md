# Turning on ads and purchases

The game code is done. The app's sugar shop (`src/js/15-shop.js`) talks to the bridge `window.KUS_NATIVE`. In the app, `src/js/15-native.js` builds that bridge from two Capacitor plugins:

- `@capacitor-community/admob` 8.5.1 for rewarded ads. They are non-personalised, and Google's UMP consent form shows only where the law asks for it.
- `@revenuecat/purchases-capacitor` 15.1.0 for the three sugar packs.

On the web and on Steam none of this runs. The packs appear only once a RevenueCat key is set. Until real ids are pasted in, ads use Google's sample units, which can only serve test ads.

## What to paste in

| Where | What | Where to get it |
|---|---|---|
| `android/app/src/main/res/values/admob.xml` → `admob_app_id` | AdMob **app** id of the Android app (`ca-app-pub-…~…`) | AdMob → Apps → App settings |
| `src/js/15-native.js` → `NATIVE_IDS.adRewarded.android` / `.ios` | the **rewarded ad unit** per platform (`ca-app-pub-…/…`) | AdMob → Apps → Ad units → Rewarded |
| `src/js/15-native.js` → `NATIVE_IDS.revenueCat.android` / `.ios` | RevenueCat **public SDK key** per platform (`goog_…`, `appl_…`) | RevenueCat → Project → API keys |
| iOS, once the iOS project exists (`npx cap add ios`) | `GADApplicationIdentifier` (the iOS app id) and `SKAdNetworkItems` in `ios/App/App/Info.plist` | AdMob, and Google's SKAdNetwork list |

Then run `npm run android` and build in Android Studio.

## Store set-up the code expects

- **Products:** three consumable in-app products with the ids `sugar_s`, `sugar_m` and `sugar_l` (`PACKS` in `src/js/02-wardrobe.js` gives 14 000, 42 000 and 112 000 sugar). Create them in Play Console and App Store Connect, then add them to RevenueCat as non-subscription products. The price shown in the game always comes from the store.
- **AdMob:** turn on the GDPR and US-states messages under Privacy & messaging, so the UMP form has something to show. Rewarded ads are limited to `AD_DAY` (3) a day for `AD_SUGAR` (800) each, and play only from the menu's shop.
- **Content rating:** ads are requested with `maxAdContentRating: 'Teen'`, to match the 13+ audience.

## How the money paths behave

- A purchase is credited once per transaction id (`kus.tx`).
- At every start, `onPurchase` replays the store's list of past one-time purchases. Anything not credited yet gets paid: a purchase that finished after "pending", or one the app was killed in the middle of. After a reinstall, this also restores what the player bought before.
- `kus.tx` keeps up to `TX_KEEP` ids, so an old purchase never pays twice.
- In the app, saves are mirrored into Capacitor Preferences (`saveMirror` in `src/js/00-save.js`), so a system that clears the WebView's storage does not take the bank with it.

## Tested here, not yet on a device

The `native:` tests in `tests/run.mjs` drive this bridge over faked plugins: consent, reward, closed, failed, prices, purchase, cancel, pending, and past purchases. Nobody has run it against the real SDKs yet. On a device, check the following with the sample ids and RevenueCat's test store before a release:

1. A test ad plays and pays.
2. A sandbox purchase pays once.
3. Cancelling pays nothing.
4. Reinstalling restores the packs.
