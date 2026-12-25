# StarlingWindows / Windows 11 Neon Glass UI (v6)

Pembaruan v6 merombak tampilan desktop menjadi gaya Windows 11 futuristik:
- Boot screen Windows 11 dengan logo bercahaya dan animasi loading.
- Tema dark glassmorphism dengan aksen neon biru/ungu.
- Start menu, taskbar, flyout, jendela aplikasi, File Explorer, dan dialog memakai panel acrylic.
- Efek transisi dan glow dengan fallback CSS untuk perangkat yang tidak mendukung blur.

Fungsi aplikasi yang sudah ada tetap dipertahankan pada lapisan HTML/JavaScript dan Android bridge.

## Build APK
1. Upload isi ZIP ini ke repository GitHub.
2. Buka tab **Actions**.
3. Jalankan workflow **Build APK** (atau push commit baru).
4. Unduh artifact **Win11Desktop-APK** dari hasil workflow.

Atau buka proyek di Android Studio dan pilih **Build > Build APK(s)**.

Target build: Android SDK 34, Java 17, Gradle 8.7.
