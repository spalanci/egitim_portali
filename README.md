# Atölye 34 Eğitim Portalı

Atölye 34; eğitim, ders, öğrenci, duyuru, başvuru ve destek süreçlerini tek bir portalda birleştiren full-stack eğitim platformudur. Proje iki istemci içerir:

- Vite + React + TypeScript ile hazırlanmış web portalı ve yönetim paneli
- Expo SDK 58 ile hazırlanmış Android/iOS/web uyumlu mobil uygulama

Uygulama verileri Express API üzerinden MariaDB’den okunur. Veritabanı erişilemediğinde öğrenci portalı, uygulamanın çalışmaya devam etmesi için örnek/fallback içerik gösterir.

## İçindekiler

- [Mimari ve klasör yapısı](#mimari-ve-klasör-yapısı)
- [Gereksinimler](#gereksinimler)
- [İlk kurulum](#ilk-kurulum)
- [Web ve API’yi çalıştırma](#web-ve-apiyi-çalıştırma)
- [Mobil uygulamayı çalıştırma](#mobil-uygulamayı-çalıştırma)
- [Docker ile çalıştırma](#docker-ile-çalıştırma)
- [Ortam değişkenleri](#ortam-değişkenleri)
- [API uçları](#api-uçları)
- [Uygulama özellikleri](#uygulama-özellikleri)
- [Kontroller ve üretim derlemesi](#kontroller-ve-üretim-derlemesi)
- [Sorun giderme](#sorun-giderme)
- [Geliştirme notları](#geliştirme-notları)

## Mimari ve klasör yapısı

```text
frontend/
├── src/
│   ├── App.tsx              # Web öğrenci portalı
│   ├── AdminPortal.tsx      # Admin içerik/veritabanı ekranları
│   ├── ReportExplorer.tsx   # API tabanlı rapor ekranı
│   ├── api.ts               # Web API istemcisi ve fallback veriler
│   └── *.css                # Web arayüz stilleri
├── server/
│   └── index.ts             # Express + MariaDB API sunucusu
├── mobile/
│   ├── App.tsx              # Expo mobil uygulaması
│   ├── api.ts               # Mobil API istemcisi ve fallback veriler
│   ├── app.json             # Expo uygulama ayarları
│   └── package.json         # Mobil bağımlılıklar
├── db.sql                   # MariaDB şeması, indexler ve örnek veriler
├── Dockerfile               # Web frontend imajı
├── Dockerfile.api           # Express API imajı
├── docker-compose.yml       # MariaDB + API + web + mobil servisleri
├── nginx.conf               # Web reverse proxy ayarları
├── package.json             # Web/API komutları
└── .env                     # Yerel ortam ayarları, repoya eklenmemelidir
```

## Gereksinimler

Yerel geliştirme için:

- Node.js 22 veya üzeri
- npm
- MariaDB 10.6+ veya Docker Desktop
- Git
- Mobil geliştirme için Expo Go 58.0.7 veya SDK 58 uyumlu Expo CLI

Kontrol etmek için:

```bash
node --version
npm --version
```

## İlk kurulum

### 1. Projeyi indir

```bash
git clone <REPO_URL>
cd egitim_portali/frontend
```

### 2. Web/API bağımlılıklarını kur

```bash
npm install
```

### 3. Ortam dosyasını oluştur

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

`.env` içindeki MariaDB bilgilerini kendi bilgisayarınıza göre düzenleyin. Gerçek parolaları Git’e göndermeyin.

### 4. Veritabanını hazırla

MariaDB yerel olarak çalışıyorsa `db.sql` dosyasını içe aktarın:

```bash
mariadb -u root -p < db.sql
```

Alternatif olarak Docker bölümündeki komutla MariaDB otomatik oluşturulabilir.

## Web ve API’yi çalıştırma

API’yi ayrı terminalde başlatın:

```bash
npm run api
```

API varsayılan olarak `http://localhost:3000` adresinde çalışır.

Web geliştirme sunucusunu ikinci terminalde başlatın:

```bash
npm run dev
```

Web uygulaması varsayılan olarak Vite tarafından `http://localhost:5173` adresinde açılır.

API ve web’i birlikte başlatmak için:

```bash
npm run dev:all
```

API bağlantısı kurulamazsa web portalında fallback öğrenci/kurs/duyuru verileri gösterilir. Admin ekranı ise canlı API bağlantısı olmadan veritabanı işlemlerini gerçekleştiremez.

## Mobil uygulamayı çalıştırma

Mobil uygulama `mobile` klasöründe bağımsız bir Expo projesidir.

```bash
cd mobile
npm install
npx expo start
```

Expo Go 58.0.7 ile QR kodu tarayın. Web görünümünü açmak için:

```bash
npx expo start --web
```

Metro önbelleğinde eski bundle kalırsa:

```bash
npx expo start -c
```

Mobil projenin temel sürüm eşleşmesi:

```text
Expo SDK       58
React Native   0.88
React          19.3
React Native Web 0.21
```

Expo web için `react-native-web`, `react-dom` ve `@expo/metro-runtime` bağımlılıkları mobil `package.json` dosyasında bulunur.

### Mobil API adresi

`mobile/.env.example` dosyasını `mobile/.env` olarak kopyalayın:

```env
EXPO_PUBLIC_API_URL=http://localhost:3000
```

Kullanılan ortama göre adres:

| Ortam | API adresi |
|---|---|
| iOS Simulator | `http://localhost:3000` |
| Android Emulator | `http://10.0.2.2:3000` |
| Fiziksel telefon | `http://BILGISAYARIN_LAN_IP_ADRESI:3000` |
| Docker Compose | `http://localhost:3000` |

Fiziksel telefon ve bilgisayar aynı Wi-Fi ağında olmalıdır. Windows Güvenlik Duvarı API portu `3000` için bağlantıyı engelliyorsa izin verilmelidir.

## Docker ile çalıştırma

Docker Desktop’ın çalıştığından emin olduktan sonra proje kök dizininde:

```bash
docker compose up --build
```

Servis adresleri:

| Servis | Adres | Açıklama |
|---|---|---|
| Web frontend | `http://localhost:8080` | Vite React üretim çıktısı, Nginx ile servis edilir |
| API | `http://localhost:3000` | Express REST API |
| Mobil web | `http://localhost:8081` | Expo web üretim çıktısı |
| MariaDB | `localhost:3306` | Veritabanı |

Konteynerleri arka planda çalıştırmak için:

```bash
docker compose up -d --build
```

Logları izlemek için:

```bash
docker compose logs -f api
docker compose logs -f frontend
```

Durdurmak için:

```bash
docker compose down
```

Veritabanı volume’unu da silerek temiz kurulum yapmak mevcut verileri siler:

```bash
docker compose down -v
docker compose up --build
```

## Ortam değişkenleri

Kök `.env` dosyası:

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `DB_HOST` | `localhost` | MariaDB host adı; Docker’da `db` olur |
| `DB_PORT` | `3306` | MariaDB portu |
| `DB_DATABASE` | `egitim_portali` | Veritabanı adı |
| `DB_USERNAME` | `root` | MariaDB kullanıcı adı |
| `DB_PASSWORD` | - | MariaDB parolası |
| `API_PORT` | `3000` | Express API portu |
| `FRONTEND_ORIGIN` | - | CORS için web origin’i |

Mobil `.env` dosyası:

| Değişken | Açıklama |
|---|---|
| `EXPO_PUBLIC_API_URL` | Mobil uygulamanın API’ye erişeceği tam adres |

`EXPO_PUBLIC_` ile başlayan değişkenler mobil bundle içine dahil edilir; bu nedenle parola, token veya gizli anahtar bu değişkenlerde tutulmamalıdır.

## API uçları

API sunucusu Express ile hazırlanmıştır.

| Method | Uç | Açıklama |
|---|---|---|
| `GET` | `/api/health` | API ve MariaDB sağlık kontrolü |
| `GET` | `/api/bootstrap` | Portalın toplu öğrenci/kurs/duyuru verisi |
| `GET` | `/api/data/:table` | İzin verilen bir tablonun verileri |
| `GET` | `/api/admin/tables` | Admin tabloları ve kolon bilgileri |
| `GET` | `/api/admin/tables/:table` | Tablo kayıtları ve kolonları |
| `POST` | `/api/admin/tables/:table` | Yeni tablo kaydı oluşturur |
| `PUT` | `/api/admin/tables/:table` | Tablo kaydını günceller |
| `DELETE` | `/api/admin/tables/:table` | Tablo kaydını siler |
| `GET` | `/api/admin/reports` | Rapor verilerini döndürür |
| `POST` | `/api/support-requests` | Destek/iletişim talebi oluşturur |

Sağlık kontrolü:

```bash
curl http://localhost:3000/api/health
```

Başarılı bağlantıda `ok: true` döner. MariaDB kapalıysa API `503` durum kodu ve hata detayını döndürür.

## Uygulama özellikleri

### Web öğrenci portalı

- Atölye 34 tanıtım ve eğitim landing sayfası
- Eğitim/kurs kartları
- Duyurular ve yaklaşan programlar
- İletişim ve başvuru formu
- API bağlantısı yokken fallback içerik
- Mobil uyumlu web tasarımı

### Admin portalı

- Yönetim özeti
- Veritabanı tablolarını listeleme
- Kayıt ekleme, düzenleme ve silme formları
- Kurs, öğrenci, kullanıcı, ödeme ve destek tablolarına erişim
- API üzerinden rapor ve istatistik ekranı

### Mobil uygulama

- Ana sayfa ve genel ilerleme özeti
- Eğitimlerim ekranı
- Takvim ve yaklaşan dersler
- Profil ve öğrenci istatistikleri
- Destek/iletişim formu
- Expo Go ile Android/iOS çalıştırma
- Expo web ile tarayıcıda çalıştırma
- API erişilemediğinde fallback içerik

### Veritabanı

`db.sql` içinde kullanıcı, rol, eğitmen, öğrenci, kategori, kurs, ders içeriği, ilerleme, sınav, sertifika, yoklama, takvim, duyuru, fatura, ödeme, başvuru, destek, değerlendirme, galeri, yasal belge, sosyal medya ve rapor tabloları bulunur.

## Kontroller ve üretim derlemesi

Web TypeScript ve üretim derlemesi:

```bash
npm run build
```

Web üretim çıktısını yerel sunucuda görmek için:

```bash
npm run preview
```

Mobil TypeScript kontrolü:

```bash
cd mobile
npm run typecheck
```

Mobil web üretim export’u:

```bash
npx expo export --platform web
```

Expo config kontrolü:

```bash
npx expo config --type public
```

## Sorun giderme

### `Unable to resolve react-native-web` hatası

Mobil klasöründe web bağımlılıklarını yeniden kurun:

```bash
cd mobile
npx expo install react-native-web react-dom @expo/metro-runtime
npx expo start -c
```

### Expo Go sürüm uyuşmazlığı

Expo Go 58.0.7 kullanıyorsanız mobil proje SDK 58 olmalıdır. Bağımlılık sürümlerini kontrol edin:

```bash
cd mobile
npx expo config --type public
```

Çıktıda `sdkVersion: 58.0.0` görülmelidir.

### Türkçe karakterler bozuk görünüyorsa

Önce Metro önbelleğini temizleyin:

```bash
cd mobile
npx expo start -c
```

Kaynak dosyaları UTF-8 olarak kaydedin. Web tarafında Vite/Nginx kullanılırken HTML ve API yanıtlarının UTF-8 olması gerekir; backend MariaDB bağlantısı `utf8mb4` charset ile yapılandırılmıştır.

### Mobil cihaz API’ye bağlanamıyor

- Telefon ve bilgisayarın aynı ağda olduğunu kontrol edin.
- `EXPO_PUBLIC_API_URL` içinde `localhost` yerine bilgisayarın yerel IP’sini kullanın.
- API’nin `http://0.0.0.0:3000` veya ağdan erişilebilir bir adreste çalıştığından emin olun.
- `http://IP_ADRESI:3000/api/health` adresini telefondaki tarayıcıdan test edin.

### MariaDB bağlantı hatası

```bash
docker compose ps
docker compose logs db
curl http://localhost:3000/api/health
```

`.env` içindeki `DB_HOST` değeri Docker Compose içinde `db`, yerel MariaDB’de `localhost` olmalıdır.

### Port zaten kullanılıyor

Kullanılan portu değiştirebilir veya çalışan süreci durdurabilirsiniz. Docker port eşlemeleri `docker-compose.yml`, API portu ise `.env` üzerinden ayarlanır.

## Geliştirme notları

- API’de tablo adları whitelist ile sınırlandırılmıştır; yeni tablo eklenirse `server/index.ts` içindeki `tableMap` güncellenmelidir.
- Admin API şu an oturum doğrulama katmanı olmadan çalışır. İnternete açık üretim ortamında mutlaka kimlik doğrulama, yetkilendirme ve rate limit eklenmelidir.
- `db.sql`, ilk MariaDB konteyneri oluşturulurken otomatik yüklenir. Mevcut volume varsa SQL dosyası tekrar çalıştırılmaz.
- `.env`, `node_modules`, `dist` ve Expo yerel ayarları Git’e eklenmemelidir.
- API fallback verileri yalnızca arayüzün boş kalmaması içindir; gerçek kayıt işlemleri için MariaDB ve API birlikte çalışmalıdır.
- Türkçe metinlerde kodlama sorunlarını önlemek için tüm kaynak dosyaları UTF-8 olarak saklayın.

## Lisans ve güvenlik

Bu proje eğitim ve geliştirme amacıyla hazırlanmıştır. Üretime almadan önce:

- MariaDB root hesabı yerine sınırlı yetkili bir kullanıcı kullanın.
- `.env` ve veritabanı parolalarını gizli tutun.
- Admin paneline authentication/authorization ekleyin.
- HTTPS, güvenli CORS, input validation ve rate limiting yapılandırın.
- Yedekleme ve loglama politikası oluşturun.
