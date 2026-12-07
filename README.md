# Futbol Fetih Çarkı 2026/27

Çarkı çevir, rakibini seç, maçı simüle et, haritayı fethet.

## Nasıl oynanır

1. Ana menüden bir lig haritası, Şampiyonlar Ligi ya da Büyük Avrupa Fethi seç.
2. İstersen takımını seç (ya da seçmeden izle).
3. **1. çark** saldıran takımı seçer. **2. çark** o takımın haritadaki komşularından rakibi seçer.
4. Maç simüle edilir: goller, asistler, kartlar, penaltılar, VAR, sakatlıklar, oyuncu değişiklikleri, uzatmalar ve seri penaltılar.
5. Kazanan çekişilen bölgeyi alır (ayarlardan "kaybedenin tüm toprakları" kuralı da seçilebilir).
6. Kaybeden takım **en iyi oyuncusunu** kazanana verir. Oyuncu, kazanan takımın ilk 11'inde aynı mevkideki en zayıf oyuncudan güçlüyse ilk 11'e girer, değilse yedek kulübesine geçer.
7. Haritada tek takım kalınca şampiyon belli olur.

**Kupa modu:** Kura çarkı önce bir takımı, sonra rakibini seçer. Tek maç eleme, berabere biterse uzatma ve penaltılar oynanır. Tek sayıda takım kalırsa son takım bay geçer.

## Modlar

- **Lig haritaları:** Trendyol Süper Lig, Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Liga Portugal ve Eredivisie, 2026/27 sezonundaki takımlarıyla. Her ligin kendi kupası (Türkiye Kupası, FA Cup, Copa del Rey…) eleme modunda oynanabilir.
- **Şampiyonlar Ligi:** 2026/27 lig aşamasının 36 takımı. Avrupa haritasında fetih ya da eleme kupası.
- **Milli takımlar:** Dünya fethi (72 ülke), 2026 Dünya Kupası'nın 48 takımıyla fetih ya da eleme, Avrupa'nın 34 milli takımıyla fetih ya da Avrupa Şampiyonası. Kadrolar FC 27 oyuncu havuzundan uyruğa göre en iyi 26 oyuncu; havuzu yetersiz 16 ülkenin kadrosu Wikipedia'daki son kadrolardan.

Otomatik oynatma, 4 hız seçeneği, ses efektleri, puan durumu (O G B M AV P), gol/asist/puan krallığı (oyuncu transfer olsa da istatistikleri kendisiyle gider), maç puanları, maç geçmişi ve saha dizilişli kadro ekranı vardır. Oyun tarayıcıda kaydedilir, kaldığın yerden devam edebilirsin.

## Veri

- Kadrolar ve puanlar EA SPORTS FC 27 puanlarına dayanan 2026/27 veri setinden alınmıştır. Kaynak: [salanmato/fastfut](https://github.com/salanmato/fastfut), MIT lisanslı.
- Veri setinde uydurma oyuncularla doldurulmuş ya da hiç bulunmayan 41 kulübün kadroları Wikipedia'dan (Kasım–Aralık 2026) alınmıştır. Bunlar Süper Lig, Liga Portugal ve Eredivisie'nin küçük kulüplerinin çoğu, Brest ve Le Mans ile Şampiyonlar Ligi'ndeki Slovan Bratislava, Sabah ve LASK'tır (tam liste `veri-araclari/clubs.py` dosyasında). Bu oyuncuların FC 27 puanı yoksa puanları tahmin edilir ve oyunda "~" işaretiyle gösterilir.
- Harita sınırları: Natural Earth (kamu malı). Bayraklar: flag-icons (MIT). Kulüp logoları: luukhopman/football-logos arşivi; logolar kulüplerin tescilli markalarıdır, `public/oyun/img/c/` klasörü silinirse oyun renkli kısaltmalarla çalışmaya devam eder.

Veri dosyaları `veri-araclari/` klasöründeki `build.py` betiğiyle üretilir (Python 3, matplotlib). Betik, veri setinin ve Natural Earth dosyalarının yerel kopyalarını bekler. Dosya yolları betiğin başında yazar. Çıktı `public/oyun/data/` klasörüne yazılır.

## Yapı

- `public/oyun/`: oyunun kendisi (bağımsız HTML/CSS/JS, kurulum gerektirmez)
- `app/page.tsx`: Next.js ana sayfası, oyunu tam ekran gösterir

```bash
npm install
npm run dev
```

Oyun hayran yapımıdır. Hiçbir kulüp, lig, federasyon veya kuruluşla bağlantısı yoktur.
