# Atölye 34 Mobile

Expo SDK 58 ile çalışan öğrenci mobil uygulaması. Expo Go 58.0.7 ile açılacak şekilde yapılandırılmıştır.

## Çalıştırma

```bash
npm install
npx expo start
```

Expo Go bağlantısında QR kodu tarayın. Uygulama bağımlılıkları Expo SDK 58, React Native 0.88 ve React 19.3 sürümlerine sabitlenmiştir.

Backend kök dizinde `npm run api` ile çalışırken uygulama `/api/bootstrap` ve `/api/support-requests` uçlarını kullanır.

Fiziksel cihazda `mobile/.env` dosyasındaki `EXPO_PUBLIC_API_URL` değerini bilgisayarın yerel IP adresiyle değiştirin. Android emülatöründe `http://10.0.2.2:3000`, iOS simülatöründe `http://localhost:3000` kullanılabilir.