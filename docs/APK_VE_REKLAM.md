# APK ve reklam sistemi (Godot yok)

Oyun HTML/JS olarak kalır. **Capacitor** onu Android uygulamasına sarar, **AdMob** ödüllü reklam gösterir.

## A. İlk APK (bilgisayara Android Studio kurmadan)
1. GitHub'da boş bir depo aç.
2. Zip'in içindekileri (gizli `.github` klasörü dahil) depoya yükle: `git init && git add -A && git commit -m ilk && git remote add origin <adres> && git push -u origin HEAD`
3. Depoda **Actions → APK** işi kendiliğinden başlar.
4. İş bitince sayfanın altındaki **forma-arena-apk** dosyasını indir, telefona at, kur ("bilinmeyen kaynak" izni ister).

Bu APK Google'ın **test reklamlarını** gösterir. Para kazandırmaz, hesabın için güvenlidir.

Kendi bilgisayarında derlemek istersen (Node 24, JDK 21, Android Studio):
```
python3 scripts/build.py
cd apk && npm install && npm run bundle
npx cap add android && python3 patch_android.py && npx cap sync android
npx cap open android
```

## B. Reklam akışı
```
Oyuncu "Reklam izle"ye basar
 -> Ads.rewarded()            src/ads.js
 -> NativeAds.showRewarded()  apk/src/ads-native.js (yalnız APK'da)
 -> AdMob yükler ve gösterir
 -> "Rewarded" olayı geldiyse  true  -> +10 elmas
 -> erken kapatıldıysa         false -> ödül yok
```
Tarayıcıda `NativeAds` olmadığı için 3 saniyelik simülasyon çalışır.

## C. Gerçek reklama geçiş
1. admob.google.com'da hesap aç, Android uygulaması ekle.
2. **Uygulama kimliğini** (`ca-app-pub-…~…`) `apk/patch_android.py` içindeki `APP_ID` yerine yaz.
3. **Ödüllü** reklam birimi oluştur, kimliğini (`ca-app-pub-…/…`) `apk/src/ads-native.js` içindeki `REWARDED_ID` yerine yaz, `TESTING = false` yap.
4. AdMob'da "Gizlilik ve mesajlaşma" bölümünden rıza mesajını yayınla.
5. Geliştirirken kendi gerçek reklamlarına tıklama; hesabın kapatılabilir. Test cihazı kullan.

## D. Play Store
- Geliştirici hesabı tek seferlik ücretlidir (25 USD; oyuncu bir şey ödemez).
- 13 Kasım 2023'ten sonra açılan kişisel hesaplar, yayından önce en az 12 testçiyle kesintisiz 14 gün kapalı test yapmalı.
- Mağaza için imzalı `.aab` gerekir (`bundleRelease` ve kendi imza anahtarın). Buradaki iş yalnız test APK'sı (debug) üretir.
- Gizlilik politikası sayfası, Veri güvenliği formu ve "reklam içerir" işareti gerekir.
- Uygulama kimliği `com.erdal.formaarena` yayından sonra değiştirilemez; istersen şimdi `apk/capacitor.config.json` içinde değiştir.

## E. Sınırlar
- "Günlük sınır yok" oyun tarafında geçerli. AdMob her an reklam veremeyebilir; oyun bu durumda uyarı gösterir.
- Bakiye cihazda tutulur; hile yapılabilir (günlük ödül de telefon saatine bakar). PvP gelmeden sunucu gerekir.

Kaynaklar: [AdMob test reklamları](https://developers.google.com/admob/android/test-ads), [Play test şartı](https://support.google.com/googleplay/android-developer/answer/14151465)
