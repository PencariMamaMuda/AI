# StarlingWindows + Prismadroid VR5 integration

## What is included
- Original StarlingWindows v6 Android project is preserved.
- Prismadroid VR5 desktop web frontend is copied into:
  `app/src/main/assets/prismadroid/desktop/`
- This includes its HTML, CSS, JavaScript, icons, wallpapers, sounds, and vendor files.

## Important compatibility finding
The current StarlingWindows app loads `file:///android_asset/index.html` and injects a JavaScript interface named `Native` (`Bridge.java`). Prismadroid's frontend loads `prismadroid/desktop/index.html` and expects a different interface named `PrismaAndroid`, wrapped by `PrismaNative` in `js/native-bridge.js`.

These interfaces are not interchangeable. The Prismadroid frontend is therefore staged alongside the existing app and is NOT made the active screen in this package. Replacing the current `index.html` without implementing and testing a compatibility adapter would break native features and could cause crashes.

## Next engineering steps before activating the port
1. Build a documented mapping from every PrismaAndroid method to the existing Bridge methods (and add missing native methods where appropriate).
2. Port asynchronous callback and event delivery (`_cb`, `_event`) with strict input validation.
3. Verify file access using Android's Storage Access Framework / MediaStore; do not rely on legacy broad storage permissions.
4. Verify app discovery/launch, freeform behavior, Wi-Fi/Bluetooth limitations imposed by Android, and Shizuku permission states.
5. Run Gradle build and device tests on Android 16 / Realme C71 before changing the default launch page.

## Asset optimization guidance
- Keep vector SVG icons where supported; they are smaller than raster equivalents.
- Do not load both `icons/ui` and `icons/ui-win11` for the same control set.
- Load large cursor data only when cursor customization is enabled.
- Keep wallpaper and audio files lazy-loaded; do not decode large images at startup.
- Preserve audio files in their original formats until playback compatibility is verified.

## Current status
Source/assets integration: staged.
Native bridge port: not yet completed.
APK build/device validation: not performed in this environment.
