# Online kurulumu (bir kez, ücretsiz, kart istemez)

Kurulmadan oyun çalışır; yalnız online ekranları "sunucu kurulmadı" der.

1. https://console.firebase.google.com adresinde Google hesabınla "Proje ekle". Analytics'i kapatabilirsin. Ücretsiz Spark planında kal.
2. Proje sayfasında Web uygulaması ekle (`</>` simgesi). Ekrana gelen `firebaseConfig` bloğunu kopyala.
3. Build > Authentication > Başla > Sign-in method > **Anonymous** > etkinleştir.
4. Build > Realtime Database > Veritabanı oluştur > Europe (Belçika) > kilitli modda başlat.
5. Realtime Database > Rules: içeriği sil, `apk/database.rules.json` dosyasının tamamını yapıştır, **Publish**.
6. `firebaseConfig` içindeki `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId` değerlerini `src/firebase.json` içine yaz ve GitHub'a gönder. `databaseURL` blokta yoksa Realtime Database sayfasının üstünden kopyala.
7. Actions'tan yeni APK'yı indir.

Web ayarı gizli şifre değildir; erişimi kurallar sınırlar.

Bildirilen mesajlar Realtime Database > Data > `reports` altında görünür.
