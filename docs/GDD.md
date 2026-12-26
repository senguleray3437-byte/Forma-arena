# Forma Arena: GDD

## 1. Özet
Dikey ekran, 2.5D futbol kart arenası. Ortada tek top, iki kale, 5 kartlık deste. Kartı seç, kendi yarı sahana dokun; futbolcu otonom oynar. Maç 180 sn. Gerçek parayla satılan hiçbir şey yok.

## 2. Maç kuralları
| Konu | Değer |
|---|---|
| Enerji | 10 ile başlar, 2 sn'de +1, tavan 20 |
| Kart maliyeti | 3 + nadirlik (3-6) |
| El | 4 kart açık + 1 "Sırada"; sürükle-bırak veya dokun-dokun |
| Can | Her futbolcuda 8-24 (+ her 4 rankta 1); her 1 sn'de 1 azalır, bitince sahadan çıkar |
| Kaleci | Otomatik, cansız (kalıcı), rengi ayrı |
| Emoji | Maça 8 yuva; 2 sn bekleme |
| Saldırı | Bazı futbolcular (bazıları yalnız evrimliyken) yakındaki rakibe 2 sn'de bir vurur, canını azaltır. Kaleciye vurulmaz |
| Gol sonrası | 2 sn duraklama |

**Güç döngüsü (yorum):** Güçler evrimli futbolculara aittir. Kartın ilk inişinde güç yoktur. Kart döngüden geri gelip tekrar oynanınca buton çıkar, 5 sn sonra aktifleşir ve o inişte bir kez kullanılır. `balance.json > abilityRequiresReturn=false` ilk inişte de açar.

## 3. Güç aileleri
Hız, Alevli Şut, Roket, Mıknatıs, Şok, Buz, Işınlanma, Kalkan, Falso, İkiz, Duvar, Enerji. 12 mekanik aile vardır; 900 futbolcunun her biri farklı (etki, güç, süre, yarıçap) kombinasyonuna sahiptir. 900 ayrı mekanik yoktur.

## 4. 20 rank eğrisi
Stat çarpanı `1 + 0.025 × (rank-1)`; maliyet `50 × 1.27^(rank-2)`, 10'a yuvarlanır.

| Rank | Geçiş coini | Toplam | Stat çarpanı |
|---|---|---|---|
| 1 | - | 0 | 1,000 |
| 2 | 50 | 50 | 1,025 |
| 3 | 60 | 110 | 1,050 |
| 4 | 80 | 190 | 1,075 |
| 5 | 100 | 290 | 1,100 |
| 6 | 130 | 420 | 1,125 |
| 7 | 170 | 590 | 1,150 |
| 8 | 210 | 800 | 1,175 |
| 9 | 270 | 1070 | 1,200 |
| 10 | 340 | 1410 | 1,225 |
| 11 | 430 | 1840 | 1,250 |
| 12 | 550 | 2390 | 1,275 |
| 13 | 690 | 3080 | 1,300 |
| 14 | 880 | 3960 | 1,325 |
| 15 | 1120 | 5080 | 1,350 |
| 16 | 1420 | 6500 | 1,375 |
| 17 | 1800 | 8300 | 1,400 |
| 18 | 2290 | 10590 | 1,425 |
| 19 | 2910 | 13500 | 1,450 |
| 20 | 3690 | 17190 | 1,475 |

PvP eklenirse arena başına rank tavanı koy; aksi halde rank 20 (+%47,5) maçı belirler.

## 5. Kasalar
| Yıldız | Elmas | Coin | Sıradan/Nadir/Epik/Efsane % | Evrim Coini |
|---|---|---|---|---|
| 1★ | 30 | 60-120 | 90/9/1/0 | %0 |
| 2★ | 80 | 150-300 | 70/25/5/0 | %0 |
| 3★ | 150 | 350-600 | 45/40/13/2 | %0 |
| 4★ | 300 | 800-1200 | 20/45/28/7 | %1 |
| 5★ | 500 | 1500-2500 | 0/40/42/18 | %4 |

Galibiyette bedava kasa: 1★ %55, 2★ %25, 3★ %12, 4★ %6, 5★ %2.
Tekrar gelen kart coine döner (40/100/300/1000).

## 6. Evrim Coini
- Maç sonu doğrudan düşme %0,5 (5★ kasa düşme ihtimali %2'den düşük). 400. maçta garanti.
- 5★ kasa içinden %4, 40. kasada garanti. Ortalama 20 kasada bir.
- Yalnız maç oynayarak (hepsi galibiyet varsayımı, doğrudan + bedava 5★) ortalama ~156 maçta bir.
- Rank 20 + 1 Evrim Coini = kalıcı evrim.

## 7. Pass (1000 kademe, tamamen ücretsiz)
Kademe = 100 XP. Galibiyet 140, beraberlik 100, mağlubiyet 70. Ortalama ~105 XP ile tamamı ≈ 950 maç.

| Kademe | Ödül | Adet |
|---|---|---|
| Her 50 | Pass'e özel futbolcu | 20 |
| Her 25 (50 hariç) | 4★ kasa | 20 |
| Her 10 (50 hariç) | 2★ kasa | 80 |
| Her 5 (10 ve 25 hariç) | 20 elmas | 80 |
| Diğerleri | 40 + 10×⌊kademe/100⌋ coin | 800 |

## 8. Kupa ve Kupa Yolu
Galibiyet +30, beraberlik +5, mağlubiyet -20. Ulaşılan 1000'lik kapının altına düşülmez. Kupa Yolu'nda her 200 kupada ödül, her 1000 kupada yeni arena ve +50 futbolculuk havuz. 130 + 750 + 20 Pass = 900.

## 9. Ekonomi
- İlk hesap hediyesi (bir kez): 100 elmas, 1 Evrim Coini, 500 altın, 4 emoji.
- Maç altını: galibiyet 60, beraberlik 30, mağlubiyet 15.
- Altın paketleri: 50 elmas = 500, 120 = 1400, 300 = 4000.
- Günlük ödül (7 günlük döngü): 150 altın, 10 elmas, 300 altın, 2★ kasa, 25 elmas, 600 altın, 3★ kasa.
- Emoji (altın): Ender 300, Nadir 800, Destansı 2000, Gizemli 5000, Efsanevi 12000. Enderlik başına 4 emoji.
- Başlık 400-10000 altın, top görünümü 800-12000 altın. Yalnız görünüm, güce etkisi yok.
- Reklam yoktur. Elmas: galibiyet +3, beraberlik +1, günlük ödül, Kupa Yolu, Pass.
- Rastgele kasaların oranları oyunda gösterilir.
- Çocuk oyuncu hedeflenecekse rıza akışı ve sohbet denetimi (KVKK, GDPR, COPPA) yayından önce ele alınmalı.

## 10. Online
- Online maç: bekleyen başka bir oyuncu olana kadar beklenir, sonra eşleşilir.
- Arkadaş: takım veya menajer adıyla arama, istek, kabul; arkadaşla 1v1 (ödül ve kupa vermez).
- Klüp: kur, ada göre bul, katıl, ayrıl; 30 üye; klüp sohbeti (140 karakter, küfür filtresi, engelle ve bildir).
