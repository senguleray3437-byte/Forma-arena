# Teknik mimari

```
src/balance.json, src/i18n.json  -> sayılar ve TR/EN metinler
src/portrait.js  -> portre, 2.5D sprite, 3D top
src/art.js       -> ikonlar ve 20 animasyonlu emoji
src/demo.js      -> güç anlatım animasyonları
src/game.js      -> kayıt, ekonomi, menüler
src/match.js     -> maç simülasyonu ve çizimi
src/online.js    -> eşleşme ve canlı maç
src/social.js    -> arkadaş, klüp, sohbet
src/server.json  -> Supabase adresi ve açık anahtar
apk/             -> Capacitor + Supabase bağlayıcısı, sunucu SQL'i
scripts/         -> üreteç, derleme, test
godot/           -> isteğe bağlı referans (APK yolunda kullanılmaz)
```

## Veri
- `players[]`: id, seed, name, role, archetype, hairStyle, hairColor, skinTone, faceFeature, bootStyle, accessory, baseStats, evoAbilityId, rarity, cost, pool (-1 = Pass).
- `abilities[]`: id, effect, power, duration, radius.
- Renk karakter verisinde tutulmaz; boyama çalışma anında yapılır.
- Kayıt yalnız `{id: {r, evo}}` tutar. Yayından sonra `players.json` dondurulur; id'ler değişmez.

## Güvenlik ve sınırlar
- Kayıt, bakiye ve kasalar istemcide tutulur; sunucu doğrulaması yoktur.
- Online maçta oyunu odayı kuran telefon hesaplar, diğeri komut gönderir. Kuran taraf hile yapabilir. Sıralama ciddiye alınacaksa maç sunucuda çalışmalı.
- Erişim `apk/supabase/kurulum.sql` işlevlerindeki kurallarla sınırlanır. Canlı maç Realtime broadcast kullanır; oda numarasını bilen biri yayını dinleyebilir. Kurulum: `docs/ONLINE_KURULUM.md`.

## Komutlar
```
python3 scripts/generate_players.py
python3 scripts/build.py
python3 scripts/make_docs.py
python3 scripts/smoke_test.py      # Playwright gerekir
python3 scripts/test_online.py     # yerel Postgres gerekir: kurallar + online akışlar
```
