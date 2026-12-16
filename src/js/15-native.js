// ---------- the app's ads and purchases: window.KUS_NATIVE over the AdMob and RevenueCat plugins ----------
// 15-shop talks only to the bridge window.KUS_NATIVE:
//   ad() → 'reward' | 'closed' | 'error'; products(ids) → [{ id, price }]; buy(id) → { status: 'ok' | 'cancel' |
//   'pending' | 'error', tx }; onPurchase(cb) with cb({ id, tx }) for a purchase that went through later.
// In the app this file builds it from two Capacitor plugins, @capacitor-community/admob (rewarded ads, Google's UMP
// consent form) and @revenuecat/purchases-capacitor (the store). A wrapper that brings its own bridge, and the tests'
// fakes, win: nothing here runs when window.KUS_NATIVE is already set, on the web, on Steam, or without the plugins.
// Going live is pasting the ids below and the AdMob app id (android/app/src/main/res/values/admob.xml); see
// docs/monetization.md.
const NATIVE_IDS = {
  // the rewarded ad unit per platform; until the real ones are pasted these are Google's sample units, which only
  // ever serve test ads (a real unit in a debug build would risk the AdMob account)
  adRewarded: { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' },
  // RevenueCat's public SDK key per platform (goog_… and appl_…, safe to ship in the app); empty: the shop shows no packs
  revenueCat: { android: '', ios: '' },
};
const NATIVE_TEST_PUB = 'ca-app-pub-3940256099942544'; // Google's sample publisher: its units are test units

function nativeBridge(cap) {
  const P = cap.Plugins || {},
    os = cap.getPlatform ? cap.getPlatform() : '',
    AdMob = P.AdMob,
    Purchases = P.Purchases,
    adId = NATIVE_IDS.adRewarded[os] || '',
    rcKey = NATIVE_IDS.revenueCat[os] || '';

  // ads: consent first (the UMP form, shown only where the law asks for it), then the SDK; once per app run
  let adsReady = null;
  const adsInit = () =>
    adsReady ||
    (adsReady = (async () => {
      try {
        const info = await AdMob.requestConsentInfo();
        if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) await AdMob.showConsentForm();
      } catch (e) {} // no form today: ads are non-personalised anyway
      await AdMob.initialize({ maxAdContentRating: 'Teen' });
    })().catch((e) => {
      adsReady = null; // try again on the next press
      throw e;
    }));
  function ad() {
    return new Promise((done) => {
      let got = false,
        over = false;
      const subs = [];
      const end = (r) => {
        if (over) return;
        over = true;
        for (const s of subs)
          Promise.resolve(s)
            .then((h) => h && h.remove && h.remove())
            .catch(() => {});
        done(r);
      };
      const on = (ev, fn) => subs.push(AdMob.addListener(ev, fn));
      on('onRewardedVideoAdReward', () => (got = true));
      on('onRewardedVideoAdDismissed', () => end(got ? 'reward' : 'closed'));
      on('onRewardedVideoAdFailedToShow', () => end('error'));
      adsInit()
        .then(() => AdMob.prepareRewardVideoAd({ adId, npa: true, isTesting: adId.indexOf(NATIVE_TEST_PUB) === 0 }))
        .then(() => AdMob.showRewardVideoAd())
        .then(() => (got = true)) // it resolves when the reward is earned; the dismissal ends it
        .catch(() => end('error'));
    });
  }

  // the store: RevenueCat keeps the products we were shown, so a purchase buys exactly that product
  let storeReady = null;
  const shown = {};
  const storeInit = () => storeReady || (storeReady = Purchases.configure({ apiKey: rcKey }));
  async function products(ids) {
    await storeInit();
    const r = await Purchases.getProducts({ productIdentifiers: ids, type: 'NON_SUBSCRIPTION' });
    const list = (r && r.products) || [];
    for (const p of list) shown[p.identifier] = p;
    return list.map((p) => ({ id: p.identifier, price: p.priceString }));
  }
  // the purchase result names the store's own order id, customer info names RevenueCat's id for the same purchase. buy() hands
  // back the customer-info id of the new purchase when the result carries it, so credit() counts a purchase once whichever way
  // it arrives (buy now, onPurchase now or after a restart)
  function rcTx(r, id) {
    const st = r && r.transaction,
      at = st ? Date.parse(st.purchaseDate) : NaN;
    let best = null,
      bd = 120000;
    for (const q of (r && r.customerInfo && r.customerInfo.nonSubscriptionTransactions) || []) {
      if (q.productIdentifier !== id) continue;
      if (st && q.transactionIdentifier === st.transactionIdentifier) return q.transactionIdentifier;
      const d = Math.abs(Date.parse(q.purchaseDate) - at); // NaN when a date is missing: no match
      if (d < bd) {
        bd = d;
        best = q.transactionIdentifier;
      }
    }
    return best || (st && st.transactionIdentifier) || '';
  }
  async function buy(id) {
    try {
      if (!shown[id]) await products([id]);
      if (!shown[id]) return { status: 'error' };
      const r = await Purchases.purchaseStoreProduct({ product: shown[id] });
      return { status: 'ok', tx: rcTx(r, id) };
    } catch (e) {
      const code = String((e && (e.code || (e.data && e.data.code))) || '');
      if (code === '1' || (e && (e.userCancelled || (e.data && e.data.userCancelled)))) return { status: 'cancel' };
      if (code === '20') return { status: 'pending' }; // PAYMENT_PENDING_ERROR: the money comes later, onPurchase pays then
      return { status: 'error' };
    }
  }
  // every one-time purchase the store knows: one finished after 'pending', one the app was killed in the middle of, and
  // after a reinstall the ones bought before (credit() pays each transaction id once, so this is also the restore)
  function onPurchase(cb) {
    const each = (info) => {
      for (const t of (info && info.nonSubscriptionTransactions) || []) cb({ id: t.productIdentifier, tx: t.transactionIdentifier });
    };
    storeInit()
      .then(() => Purchases.addCustomerInfoUpdateListener((info) => each(info)))
      .then(() => Purchases.getCustomerInfo())
      .then((r) => each(r && r.customerInfo))
      .catch(() => {});
  }

  const bridge = {};
  if (AdMob && adId) bridge.ad = ad;
  if (Purchases && rcKey) Object.assign(bridge, { products, buy, onPurchase });
  return bridge.ad || bridge.buy ? bridge : null;
}
if (PLATFORM === 'app' && !window.KUS_NATIVE) {
  try {
    window.KUS_NATIVE = nativeBridge(window.Capacitor) || undefined;
  } catch (e) {}
}
