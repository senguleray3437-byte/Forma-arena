import { AdMob, RewardAdPluginEvents as E } from "@capacitor-community/admob";

// GOOGLE TEST KIMLIGI. Yayindan once kendi odullu reklam birimi kimliginle degistir ve TESTING=false yap.
const REWARDED_ID = "ca-app-pub-3940256099942544/5224354917";
const TESTING = true;

let ready;
async function init() {
  await AdMob.initialize();
  try {
    const info = await AdMob.requestConsentInfo();           // AB/EEA kullanicilari icin riza formu
    if (info.isConsentFormAvailable && info.status === "REQUIRED") await AdMob.showConsentForm();
  } catch (e) { console.warn("consent", e); }
}

window.NativeAds = {
  async showRewarded() {
    await (ready ||= init().catch(e => { ready = null; throw e; }));
    await AdMob.prepareRewardVideoAd({ adId: REWARDED_ID, isTesting: TESTING });
    const handles = [];
    try {
      return await new Promise(async (resolve, reject) => {
        let earned = false;
        handles.push(await AdMob.addListener(E.Rewarded, () => { earned = true; }));
        handles.push(await AdMob.addListener(E.Dismissed, () => setTimeout(() => resolve(earned), 300)));
        handles.push(await AdMob.addListener(E.FailedToShow, () => resolve(false)));
        AdMob.showRewardVideoAd().then(() => { earned = true; }).catch(reject);
      });
    } finally { handles.forEach(h => h.remove()); }
  }
};
