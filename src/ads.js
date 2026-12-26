/* Odullu reklam katmani. APK'da window.NativeAds (apk/src/ads-native.js) vardir;
   tarayicida simulasyon gosterilir. Odul YALNIZCA true donerse verilir. */
const Ads = {
  busy: false,
  async rewarded(simulate) {
    if (this.busy) return null;
    this.busy = true;
    try { return await (window.NativeAds ? window.NativeAds.showRewarded() : simulate()); }
    catch (e) { console.warn("ad", e); return false; }
    finally { this.busy = false; }
  }
};
