// Publicités AdMob (iPhone / Android uniquement). Sur le site web, rien ne s'affiche.
// Les identifiants réels se règlent dans Codemagic (variables VITE_ADMOB_BANNER_IOS / VITE_ADMOB_BANNER_ANDROID).
// Sans variable, ce sont les identifiants de TEST de Google qui sont utilisés (pubs factices, aucun revenu).
import { Capacitor, registerPlugin } from "@capacitor/core";

const AdMob = registerPlugin("AdMob");
const platform = Capacitor.getPlatform();
const env = import.meta.env || {};
const TEST_IDS = { ios: "ca-app-pub-3940256099942544/2934735716", android: "ca-app-pub-3940256099942544/6300978111" };
const realId = platform === "ios" ? env.VITE_ADMOB_BANNER_IOS : env.VITE_ADMOB_BANNER_ANDROID;
const AD_ID = realId || TEST_IDS[platform] || TEST_IDS.ios;
const IS_TEST = !realId;
// Pub plein écran (entre deux stories)
const TEST_INT = { ios: "ca-app-pub-3940256099942544/4411468910", android: "ca-app-pub-3940256099942544/1033173712" };
const realInt = platform === "ios" ? env.VITE_ADMOB_INTERSTITIAL_IOS : env.VITE_ADMOB_INTERSTITIAL_ANDROID;
const testMode = env.VITE_ADS_TEST === "true";   // pubs factices de Google pour essayer avant d'avoir les vrais identifiants
const INT_ID = realInt || TEST_INT[platform] || TEST_INT.ios;
const INT_TEST = !realInt;

// Les pubs ne s'activent que si un identifiant de bannière réel est réglé dans Codemagic (sinon : aucune pub, aucun plugin).
export const adsSupported = () => Capacitor.isNativePlatform() && (!!realId || !!realInt || testMode) && env.VITE_ADS_ENABLED !== "false";
export const bannerSupported = () => Capacitor.isNativePlatform() && (!!realId || testMode) && env.VITE_ADS_ENABLED !== "false";
export const interstitialSupported = () => adsSupported() && (!!realInt || testMode);
export const AD_HEIGHT = 60;   // place réservée en bas des pages quand la bannière est visible

let chain = Promise.resolve(), ready = false, created = false, visible = false, usedMargin = null;
const queue = (fn) => (chain = chain.then(fn).catch((e) => console.warn("pubs", e)));

async function start() {
  if (ready) return;
  // 1) consentement RGPD (Europe)
  try {
    const info = await AdMob.requestConsentInfo();
    if (info?.isConsentFormAvailable && info?.status === "REQUIRED") await AdMob.showConsentForm();
  } catch (e) { console.warn("consentement", e); }
  // 2) autorisation de suivi Apple (iPhone)
  if (platform === "ios") {
    try {
      const s = await AdMob.trackingAuthorizationStatus();
      if (s?.status === "notDetermined") await AdMob.requestTrackingAuthorization();
    } catch (e) { console.warn("ATT", e); }
  }
  await AdMob.initialize({ initializeForTesting: IS_TEST || INT_TEST });
  ready = true;
}

// Affiche ou masque la bannière. `margin` = hauteur de la barre de navigation (la bannière se pose juste au-dessus).
export function setBanner(show, margin = 0) {
  if (!adsSupported()) return;
  return queue(async () => {
    if (show) {
      await start();
      if (created && usedMargin !== margin) { await AdMob.removeBanner(); created = false; }
      if (!created) {
        await AdMob.showBanner({ adId: AD_ID, adSize: "ADAPTIVE_BANNER", position: "BOTTOM_CENTER", margin, isTesting: IS_TEST });
        created = true; usedMargin = margin;
      } else if (!visible) await AdMob.resumeBanner();
      visible = true;
    } else if (created && visible) { await AdMob.hideBanner(); visible = false; }
  });
}

// Pour le réglage « Gérer mes choix de publicité » (obligatoire en Europe)
export async function showPrivacyChoices() {
  try { await AdMob.showPrivacyOptionsForm?.(); } catch (e) { console.warn("choix pub", e); }
}

// Pub plein écran : renvoie true si une pub a été montrée puis fermée, false si rien n'a pu s'afficher (on montre alors l'annonce maison)
let intReady = false, intLoading = null;
function loadInterstitial() {
  if (intReady) return Promise.resolve(true);
  if (intLoading) return intLoading;
  intLoading = new Promise(async (resolve) => {
    const subs = [];
    const done = (ok) => { subs.forEach((h) => { try { h.remove(); } catch {} }); clearTimeout(to); intLoading = null; intReady = ok; resolve(ok); };
    const to = setTimeout(() => done(false), 6000);
    try {
      subs.push(await AdMob.addListener("interstitialAdLoaded", () => done(true)));
      subs.push(await AdMob.addListener("interstitialAdFailedToLoad", () => done(false)));
      await AdMob.prepareInterstitial({ adId: INT_ID, isTesting: INT_TEST });
    } catch (e) { console.warn("pub plein écran", e); done(false); }
  });
  return intLoading;
}
export function preloadInterstitial() {
  if (!interstitialSupported()) return;
  queue(async () => { await start(); loadInterstitial(); });
}
export function showInterstitial() {
  if (!interstitialSupported()) return Promise.resolve(false);
  return new Promise((resolve) => {
    queue(async () => {
      await start();
      if (!(await loadInterstitial())) return resolve(false);
      const subs = [];
      const fin = (ok) => { subs.forEach((h) => { try { h.remove(); } catch {} }); intReady = false; loadInterstitial(); resolve(ok); };   // on prépare déjà la suivante
      try {
        subs.push(await AdMob.addListener("interstitialAdDismissed", () => fin(true)));
        subs.push(await AdMob.addListener("interstitialAdFailedToShow", () => fin(false)));
        await AdMob.showInterstitial();
      } catch (e) { console.warn("pub plein écran", e); fin(false); }
    });
  });
}
