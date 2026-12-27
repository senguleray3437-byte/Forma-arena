# Online sunucu (Supabase, ücretsiz)

1. supabase.com > GitHub ile giriş > New project (Free).
2. Authentication > Sign In / Providers > **Allow anonymous sign-ins** aç > Save.
3. SQL Editor > `apk/supabase/kurulum.sql` dosyasının tamamını yapıştır > **Run**.
4. Project URL ve publishable key `src/server.json` içinde durur. secret / service_role anahtarı asla repoya yazılmaz.

Sınırlar (Free): 1 hafta kullanılmazsa proje duraklar (panelden başlatılır); 200 canlı bağlantı, saniyede 100 ve ayda 2 milyon Realtime mesajı. Bir maç saniyede yaklaşık 20 mesaj harcar.

Bildirilen mesajlar: SQL Editor'de `select val from kv where path like 'reports/%';`
