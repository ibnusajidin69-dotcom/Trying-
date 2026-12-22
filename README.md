# Hell Archer v1.1.0 (Android APK via GitHub Actions)

1. Ekstrak seluruh isi ZIP ini ke *root* repositori GitHub Anda (jangan bersarang dalam subfolder tambahan).
2. Buka tab **Actions** → pilih **Build Hell Archer Android APK** → klik **Run workflow** (otomatis juga berjalan setiap kali *push* ke `main` atau *tag* `v*.*.*`).
3. Workflow akan otomatis menjalankan `npm run test:all`, `vite build` ke `www/`, membuat proyek Capacitor `android/` beserta `gradlew` jika belum ada, lalu menghasilkan `hell-archer-android-debug.apk` (atau *signed release* APK jika *secrets* keystore diisi).
4. Unduh APK dari **Artifacts** (atau **Releases** untuk *tag*) dan pasang di HP Android.
