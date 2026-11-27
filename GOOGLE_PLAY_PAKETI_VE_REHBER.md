# Echo Of Time — Google Play Console Hazır Kopyala-Yapıştır Paketi

Bu dosya, **Google Play Console** hesabını ($25) açtığında mağaza sayfasına doğrudan kopyalayıp yapıştıracağın **%100 İngilizce ASO uyumlu mağaza metinlerini**, **Veri Güvenliği (Data Safety) form cevaplarını** ve **ücretsiz `.apk` / `.aab` üretme adımlarını** içerir.

---

## 1. Google Play Mağaza Metinleri (Store Listing — English `en-US`)

### App Name (Max 30 karakter):
`Echo Of Time: Empire Map Quiz`

### Short Description (Max 80 karakter):
`Spin the 3D Globe across 60 historical empires & master 6 history quiz games!`

### Full Description (ASO Optimize Edilmiş — Doğrudan Yapıştırılabilir):
```text
Spin through 3,200+ years of world history on an interactive 3D Earth Globe!

From the Pharaohs of Ancient Egypt and Alexander the Great to the Roman, Byzantine, Ottoman, Mongol, Aztec, British, and Japanese Empires—Echo Of Time brings the rise and fall of 60 Legendary Civilizations to your fingertips.

🌍 INTERACTIVE 360° 3D WORLD ATLAS
• Rotate the 3D Earth Globe freely in every direction or switch to a classic 2D World Map.
• Explore 60 major empires, kingdoms, khanates, and caliphates from 1279 BC to 1945 AD.
• Tap "What Remains Today?" to overlay modern national borders and discover every modern-day country flag standing on ancient imperial territories.
• Compare 2 Empires side-by-side on the same globe (Roman vs. Mongol, Ottoman vs. Spanish, and more!).
• Press "Play Tour" to watch world history unfold chronologically.

🎮 6 ADDICTIVE HISTORY & GEOGRAPHY GAME MODES
1. Guess the Empire: Identify mysterious glowing borders on the 3D Globe.
2. Bigger or Smaller?: High-stakes streak showdown comparing peak imperial land areas!
3. Pin the Capital: Spin the unmarked 3D Earth and drop your pin as close as possible to historic capitals like Babylon, Karakorum, Constantinople, Cusco, and Tenochtitlan.
4. Chronology Rush: Beat the 18-second clock by sorting 4 empires from oldest to newest!
5. Today's Countries Count: Guess how many modern nations sit inside an ancient empire's borders.
6. Daily Mystery Empire: Solve a global 5-clue puzzle every day and share your emoji score with friends!

👑 CONQUER THE WORLD & COLLECT 60 RULER CARDS
• Fog-of-War Conquest Globe: Every empire you master in quizzes permanently illuminates your personal World Conquest Map toward 100%!
• Climb Imperial Ranks: Rise from Novice Scout to Royal Chronicler, Master Cartographer, Imperial Commander, Caesar & Khan, and Grand Emperor of Time.
• Collectible Ruler Vault: Open XP Chests to collect Rare, Epic, and Legendary cards featuring iconic leaders like Julius Caesar, Mehmed II, Genghis Khan, Cyrus the Great, Mansa Musa, and Shaka Zulu.

✨ ECHO OF TIME PRO
Play free at your own pace, or upgrade to Echo Of Time PRO to unlock all 60 Empires immediately, enjoy 100% ad-free gameplay, and play with unlimited quiz hearts offline!

Official Channel: youtube.com/@EchooofTime
Support & Feedback: olguntuzun@gmail.com
```

---

## 2. Kategori ve İletişim Bilgileri
- **App or Game:** `Game`
- **Category:** `Trivia` *(veya Educational)*
- **Tags:** `Trivia`, `History`, `Geography`, `Educational`, `Strategy`
- **Contact Email:** `olguntuzun@gmail.com`
- **Privacy Policy URL:** Uygulamayı ücretsiz Cloudflare Pages / GitHub Pages'e yüklediğimizde oluşan `https://<senin-adresin>/privacy-policy.html` adresi (`public/privacy-policy.html` hazır!).

---

## 3. Google Play "Data Safety" (Veri Güvenliği) Formu Cevap Anahtarı
Google Play bu formu sorarken şunları işaretleyeceksin:
- **Does your app collect or share any of the required user data types?** → `Yes` *(AdMob reklamları kullandığımız için)*
- **Is all of the user data collected by your app encrypted in transit?** → `Yes` (HTTPS)
- **Do you provide a way for users to request that their data is deleted?** → `No — app does not require account creation` *(veya destek e-postası üzerinden silme talebi açık)*
- **İşaretlenecek Veri Türleri (AdMob için standart):**
  - `Device or other IDs` (Android Advertising ID) → **Collected & Shared** → Purpose: `Advertising or marketing`, `Analytics`
  - `Approximate location` (IP bazlı kaba ülke/bölge reklam hedeflemesi) → **Collected & Shared** → Purpose: `Advertising or marketing`
  - `App interactions / Diagnostics` → `Analytics`

---

## 4. Görsel Paket Konumları (`store-assets/` Klasörü)
- `store-assets/playstore-icon-512.png` → **512 × 512 px** Google Play Uygulama İkonu
- `store-assets/feature-graphic-1024x500.png` → **1024 × 500 px** Google Play Mağaza Üst Afişi
- `public/icon-512.png` & `public/icon-192.png` → Telefon ana ekran uygulama ikonları

---

## 5. Android `.apk` ve `.aab` Dosyasını Bilgisayara Hiçbir Şey Kurmadan Üretme
Projenin içine `.github/workflows/build-android.yml` otomasyonu eklendi:
1. Ücretsiz bir GitHub hesabında gizli (Private) bir depo açıp bu `EchoOfTimeApp` klasörünü yüklediğimizde,
2. GitHub'ın bulut sunucuları **Java 21 + Android SDK** kurarak hem telefonuna indirip kuracağın **`EchoOfTime-PhoneTest-APK`** dosyasını hem de Google Play'e yükleyeceğin **`EchoOfTime-GooglePlay-AAB`** dosyasını 3 dakikada otomatik üretir!
