# Teknik mimari

```
src/balance.json, src/i18n.json  -> sayılar ve TR/EN metinler
src/portrait.js  -> portre, 2.5D sprite, 3D top
src/art.js       -> ikonlar ve 20 animasyonlu emoji
src/demo.js      -> güç anlatım animasyonları
src/ads.js       -> reklam soyutlaması
src/game.js      -> kayıt, ekonomi, menüler
src/match.js     -> maç simülasyonu ve çizimi
apk/             -> Capacitor + AdMob
scripts/         -> üreteç, derleme, test
godot/           -> isteğe bağlı referans (APK yolunda kullanılmaz)
```

## Veri
- `players[]`: id, seed, name, role, archetype, hairStyle, hairColor, skinTone, faceFeature, bootStyle, accessory, baseStats, evoAbilityId, rarity, cost, pool (-1 = Pass).
- `abilities[]`: id, effect, power, duration, radius.
- Renk karakter verisinde tutulmaz; boyama çalışma anında yapılır.
- Kayıt yalnız `{id: {r, evo}}` tutar. Yayından sonra `players.json` dondurulur; id'ler değişmez.

## Güvenlik ve sınırlar
- Her şey istemcide tutulur. PvP ve sıralama gelirse kasa, bakiye ve reklam ödülü sunucuda doğrulanmalı.
- Rakip yapay zekâdır.

## Komutlar
```
python3 scripts/generate_players.py
python3 scripts/build.py
python3 scripts/make_docs.py
python3 scripts/smoke_test.py      # Playwright gerekir
```
