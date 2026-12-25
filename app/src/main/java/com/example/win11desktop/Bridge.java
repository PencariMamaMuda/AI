package com.example.win11desktop;

import android.Manifest;
import android.app.ActivityManager;
import android.app.ActivityOptions;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.SharedPreferences;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Environment;
import android.os.StatFs;
import android.provider.Settings;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public class Bridge {
    private final MainActivity act;
    private final WebView web;
    private final PackageManager pm;
    private final BrowserTabs tabs;

    Bridge(MainActivity a, WebView w, BrowserTabs t) {
        act = a;
        web = w;
        tabs = t;
        pm = a.getPackageManager();
    }

    // ---------- util ----------
    private void post(String id, String json) {
        final String js = "window.__cb(" + JSONObject.quote(id) + "," + JSONObject.quote(json) + ")";
        act.runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private static String errJson(String m) {
        try {
            return new JSONObject().put("err", m).toString();
        } catch (Exception e) {
            return "{\"err\":\"error\"}";
        }
    }

    private void toast(String m) {
        act.js("window.__toast&&__toast(" + JSONObject.quote(m) + ")");
    }

    private boolean hasAllFiles() {
        if (Build.VERSION.SDK_INT >= 30) return Environment.isExternalStorageManager();
        return act.checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED;
    }


    // ---------- layar ----------
    @JavascriptInterface
    public String getScreenPx() {
        DisplayMetrics dm = act.getResources().getDisplayMetrics();
        try {
            return new JSONObject().put("w", Math.max(dm.widthPixels, dm.heightPixels))
                    .put("h", Math.min(dm.widthPixels, dm.heightPixels)).toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    // Ukuran WebView utama yang sebenarnya (px), dipakai untuk menempatkan tab peramban native.
    @JavascriptInterface
    public String getViewPx() {
        return "{\"w\":" + web.getWidth() + ",\"h\":" + web.getHeight() + "}";
    }

    @JavascriptInterface
    public void closeApp(final String pkg) {
        if (pkg == null || !pkg.matches("[A-Za-z0-9._]+")) return;
        new Thread(() -> {
            try {
                Process p = ShizukuHelper.newProcess(new String[]{"sh", "-c", "am force-stop " + pkg});
                p.waitFor();
            } catch (Throwable t) {
                // abaikan
            }
        }).start();
    }

    @JavascriptInterface
    public void copyText(final String t) {
        act.runOnUiThread(() -> {
            ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Desktop PC", t));
        });
    }

    private SharedPreferences prefs() {
        return act.getSharedPreferences("dpc", Context.MODE_PRIVATE);
    }

    // ---------- wallpaper video ----------
    @JavascriptInterface
    public void pickVideoWallpaper() {
        act.runOnUiThread(() -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("video/*");
            act.startActivityForResult(i, MainActivity.REQ_VID);
        });
    }

    @JavascriptInterface
    public String getVideoWallpaper() {
        String n = prefs().getString("vid", "");
        if (n.isEmpty()) return "";
        File f = new File(act.getFilesDir(), n);
        return f.exists() ? "file://" + f.getAbsolutePath() : "";
    }

    @JavascriptInterface
    public void clearVideoWallpaper() {
        String n = prefs().getString("vid", "");
        if (!n.isEmpty()) new File(act.getFilesDir(), n).delete();
        prefs().edit().remove("vid").apply();
    }

    // ---------- info perangkat ----------
    @JavascriptInterface
    public String getInfo() {
        JSONObject o = new JSONObject();
        try {
            o.put("model", Build.MODEL);
            o.put("brand", Build.MANUFACTURER);
            o.put("android", Build.VERSION.RELEASE);
            o.put("sdk", Build.VERSION.SDK_INT);
            ActivityManager am = (ActivityManager) act.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(mi);
            o.put("ramTotal", mi.totalMem);
            o.put("ramFree", mi.availMem);
            File root = Environment.getExternalStorageDirectory();
            StatFs sf = new StatFs(root.getPath());
            o.put("stTotal", sf.getTotalBytes());
            o.put("stFree", sf.getAvailableBytes());
            o.put("root", root.getAbsolutePath());
            o.put("allFiles", hasAllFiles());
        } catch (Exception e) {
            // sebagian info kosong
        }
        return o.toString();
    }

    @JavascriptInterface
    public String getBattery() {
        try {
            Intent i = act.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int l = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            int s = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
            int st = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
            boolean ch = st == BatteryManager.BATTERY_STATUS_CHARGING
                    || st == BatteryManager.BATTERY_STATUS_FULL;
            return new JSONObject().put("l", l * 100 / s).put("c", ch).toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    @JavascriptInterface
    public int getVolume() {
        AudioManager am = (AudioManager) act.getSystemService(Context.AUDIO_SERVICE);
        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        return max == 0 ? 0 : am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100 / max;
    }

    @JavascriptInterface
    public void setVolume(int pct) {
        AudioManager am = (AudioManager) act.getSystemService(Context.AUDIO_SERVICE);
        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        am.setStreamVolume(AudioManager.STREAM_MUSIC, Math.round(max * pct / 100f), 0);
    }

    @JavascriptInterface
    public void setBrightness(final int pct) {
        act.runOnUiThread(() -> {
            WindowManager.LayoutParams lp = act.getWindow().getAttributes();
            lp.screenBrightness = pct >= 100
                    ? WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
                    : Math.max(0.03f, pct / 100f);
            act.getWindow().setAttributes(lp);
        });
    }

    // ---------- jaringan ----------
    @JavascriptInterface
    public String getNet() {
        JSONObject o = new JSONObject();
        try {
            ConnectivityManager cm = (ConnectivityManager) act.getSystemService(Context.CONNECTIVITY_SERVICE);
            Network n = cm.getActiveNetwork();
            NetworkCapabilities c = n == null ? null : cm.getNetworkCapabilities(n);
            boolean wifi = c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
            o.put("wifi", wifi);
            o.put("cell", c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR));
            o.put("internet", c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET));
            o.put("validated", c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
            WifiManager wm = (WifiManager) act.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            o.put("wifiOn", wm.isWifiEnabled());
            if (wifi) {
                WifiInfo wi = wm.getConnectionInfo();
                String ssid = wi.getSSID();
                if (ssid != null) ssid = ssid.replace("\"", "");
                o.put("ssid", ssid);
                o.put("rssi", wi.getRssi());
                o.put("speed", wi.getLinkSpeed());
            }
            o.put("loc", act.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                    == PackageManager.PERMISSION_GRANTED);
        } catch (Exception e) {
            // abaikan
        }
        return o.toString();
    }

    @JavascriptInterface
    public void requestLocation() {
        act.runOnUiThread(() -> act.requestPermissions(
                new String[]{Manifest.permission.ACCESS_FINE_LOCATION}, 13));
    }

    @JavascriptInterface
    public void openSystem(final String which) {
        act.runOnUiThread(() -> {
            String action;
            switch (which) {
                case "wifi": action = "android.settings.panel.action.WIFI"; break;
                case "net": action = Settings.ACTION_WIRELESS_SETTINGS; break;
                case "bluetooth": action = Settings.ACTION_BLUETOOTH_SETTINGS; break;
                case "display": action = Settings.ACTION_DISPLAY_SETTINGS; break;
                case "sound": action = Settings.ACTION_SOUND_SETTINGS; break;
                case "battery": action = Intent.ACTION_POWER_USAGE_SUMMARY; break;
                case "apps": action = Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS; break;
                case "storage": action = Settings.ACTION_INTERNAL_STORAGE_SETTINGS; break;
                case "home": action = Settings.ACTION_HOME_SETTINGS; break;
                default: action = Settings.ACTION_SETTINGS;
            }
            try {
                act.startActivity(new Intent(action));
            } catch (Exception e) {
                try {
                    act.startActivity(new Intent(which.equals("wifi")
                            ? Settings.ACTION_WIFI_SETTINGS : Settings.ACTION_SETTINGS));
                } catch (Exception e2) {
                    toast("Tidak bisa membuka pengaturan");
                }
            }
        });
    }

    @JavascriptInterface
    public void requestAllFiles() {
        act.runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    act.startActivity(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                            Uri.parse("package:" + act.getPackageName())));
                } else {
                    act.requestPermissions(new String[]{
                            Manifest.permission.READ_EXTERNAL_STORAGE,
                            Manifest.permission.WRITE_EXTERNAL_STORAGE}, 12);
                }
            } catch (Exception e) {
                try {
                    act.startActivity(new Intent(Settings.ACTION_SETTINGS));
                } catch (Exception e2) {
                    // abaikan
                }
            }
        });
    }

    // ---------- aplikasi Android ----------
    private String iconB64(Drawable d) {
        int sz = 72;
        Bitmap b = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        d.setBounds(0, 0, sz, sz);
        d.draw(c);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, bo);
        b.recycle();
        return Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
    }

    @JavascriptInterface
    public void listApps(final String id) {
        new Thread(() -> {
            try {
                Intent q = new Intent(Intent.ACTION_MAIN);
                q.addCategory(Intent.CATEGORY_LAUNCHER);
                List<ResolveInfo> l = pm.queryIntentActivities(q, 0);
                List<JSONObject> arr = new ArrayList<>();
                for (ResolveInfo r : l) {
                    String p = r.activityInfo.packageName;
                    if (p.equals(act.getPackageName())) continue;
                    JSONObject o = new JSONObject();
                    o.put("n", String.valueOf(r.loadLabel(pm)));
                    o.put("p", p);
                    o.put("i", iconB64(r.loadIcon(pm)));
                    arr.add(o);
                }
                Collections.sort(arr, (a, b) -> a.optString("n").compareToIgnoreCase(b.optString("n")));
                post(id, new JSONArray(arr).toString());
            } catch (Exception e) {
                post(id, errJson(String.valueOf(e.getMessage())));
            }
        }).start();
    }

    @JavascriptInterface
    public boolean launch(String pkg) {
        final Intent i = pm.getLaunchIntentForPackage(pkg);
        if (i == null) return false;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        act.runOnUiThread(() -> {
            try {
                act.startActivity(i);
            } catch (Exception e) {
                toast("Aplikasi tidak bisa dibuka");
            }
        });
        return true;
    }

    @JavascriptInterface
    public boolean launchWindowed(String pkg) {
        final Intent i = pm.getLaunchIntentForPackage(pkg);
        if (i == null) return false;
        final ComponentName cn = i.getComponent();
        if (ShizukuHelper.granted() && cn != null) {
            new Thread(() -> {
                try {
                    Process p = ShizukuHelper.newProcess(new String[]{"sh", "-c",
                            "am start --windowingMode 5 -n " + cn.flattenToShortString()});
                    p.waitFor();
                } catch (Exception e) {
                    // abaikan
                }
            }).start();
            return true;
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        act.runOnUiThread(() -> {
            try {
                ActivityOptions o = ActivityOptions.makeBasic();
                DisplayMetrics dm = act.getResources().getDisplayMetrics();
                o.setLaunchBounds(new Rect(dm.widthPixels / 6, dm.heightPixels / 10,
                        dm.widthPixels * 5 / 6, dm.heightPixels * 9 / 10));
                act.startActivity(i, o.toBundle());
            } catch (Exception e) {
                try {
                    act.startActivity(i);
                } catch (Exception e2) {
                    // abaikan
                }
            }
        });
        return false;
    }

    @JavascriptInterface
    public void appInfo(final String pkg) {
        act.runOnUiThread(() -> {
            try {
                act.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.fromParts("package", pkg, null)));
            } catch (Exception e) {
                // abaikan
            }
        });
    }

    @JavascriptInterface
    public void uninstall(final String pkg) {
        act.runOnUiThread(() -> {
            try {
                act.startActivity(new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + pkg)));
            } catch (Exception e) {
                toast("Tidak bisa mencopot aplikasi");
            }
        });
    }

    // ---------- peramban (tab native di dalam jendela) ----------
    @JavascriptInterface
    public void bNew(final String id, final String url) {
        act.runOnUiThread(() -> tabs.create(id, url));
    }

    @JavascriptInterface
    public void bShow(final String id, final int l, final int t, final int w, final int h) {
        act.runOnUiThread(() -> tabs.showOnly(id, l, t, w, h));
    }

    @JavascriptInterface
    public void bScale(final int pct) {
        act.runOnUiThread(() -> tabs.setScale(pct));
    }

    @JavascriptInterface
    public void bHideAll() {
        act.runOnUiThread(() -> tabs.hideAll());
    }

    @JavascriptInterface
    public void bGo(final String id, final String url) {
        act.runOnUiThread(() -> tabs.go(id, url));
    }

    @JavascriptInterface
    public void bNav(final String id, final String action) {
        act.runOnUiThread(() -> tabs.nav(id, action));
    }

    @JavascriptInterface
    public void bClose(final String id) {
        act.runOnUiThread(() -> tabs.close(id));
    }

    @JavascriptInterface
    public void bMode(final boolean desktop) {
        act.runOnUiThread(() -> tabs.setDesktop(desktop));
    }

    @JavascriptInterface
    public void openExternal(final String url) {
        act.runOnUiThread(() -> {
            try {
                act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            } catch (Exception e) {
                toast("Tidak ada aplikasi untuk membuka tautan ini");
            }
        });
    }

    @JavascriptInterface
    public String getFreeform() {
        JSONObject o = new JSONObject();
        try {
            o.put("feature", pm.hasSystemFeature("android.software.freeform_window_management"));
            o.put("enabled", Settings.Global.getInt(act.getContentResolver(), "enable_freeform_support", 0));
            o.put("force", Settings.Global.getInt(act.getContentResolver(), "force_resizable_activities", 0));
        } catch (Exception e) {
            // abaikan
        }
        return o.toString();
    }

    @JavascriptInterface
    public void minimize() {
        act.runOnUiThread(() -> act.moveTaskToBack(true));
    }

    // ---------- wallpaper ----------
    @JavascriptInterface
    public void pickWallpaper() {
        act.runOnUiThread(() -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("image/*");
            act.startActivityForResult(i, MainActivity.REQ_WALL);
        });
    }

    @JavascriptInterface
    public String getWallpaper() {
        try {
            File f = new File(act.getFilesDir(), "wall.jpg");
            if (!f.exists()) return "";
            byte[] buf = new byte[(int) f.length()];
            InputStream in = new FileInputStream(f);
            int off = 0;
            while (off < buf.length) {
                int n = in.read(buf, off, buf.length - off);
                if (n < 0) break;
                off += n;
            }
            in.close();
            return "data:image/jpeg;base64," + Base64.encodeToString(buf, Base64.NO_WRAP);
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public void clearWallpaper() {
        new File(act.getFilesDir(), "wall.jpg").delete();
    }

    // ---------- berkas ----------
    @JavascriptInterface
    public String listDir(String path) {
        try {
            File d = new File(path);
            File[] fs = d.listFiles();
            if (fs == null) return errJson(d.exists() ? "Tidak bisa membuka folder ini" : "Folder tidak ditemukan");
            Arrays.sort(fs, (x, y) -> {
                if (x.isDirectory() != y.isDirectory()) return x.isDirectory() ? -1 : 1;
                return x.getName().compareToIgnoreCase(y.getName());
            });
            JSONArray arr = new JSONArray();
            for (File f : fs) {
                JSONObject o = new JSONObject();
                o.put("n", f.getName());
                o.put("d", f.isDirectory());
                o.put("s", f.length());
                o.put("m", f.lastModified());
                arr.put(o);
            }
            return new JSONObject().put("items", arr).toString();
        } catch (Exception e) {
            return errJson(String.valueOf(e.getMessage()));
        }
    }

    @JavascriptInterface
    public String readText(String path) {
        try {
            File f = new File(path);
            if (f.length() > 2 * 1024 * 1024) return errJson("File terlalu besar untuk Notepad (maks 2 MB)");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            InputStream in = new FileInputStream(f);
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return new JSONObject().put("t", bo.toString("UTF-8")).toString();
        } catch (Exception e) {
            return errJson(String.valueOf(e.getMessage()));
        }
    }

    @JavascriptInterface
    public String writeText(String path, String text) {
        try {
            OutputStream o = new FileOutputStream(new File(path));
            o.write(text.getBytes("UTF-8"));
            o.close();
            return "ok";
        } catch (Exception e) {
            return String.valueOf(e.getMessage());
        }
    }

    private static File uniq(File f) {
        if (!f.exists()) return f;
        String name = f.getName();
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String ext = dot > 0 ? name.substring(dot) : "";
        for (int n = 1; n < 1000; n++) {
            File c = new File(f.getParentFile(), base + " - Salinan" + (n > 1 ? " (" + n + ")" : "") + ext);
            if (!c.exists()) return c;
        }
        return f;
    }

    private static boolean delRec(File f) {
        if (f.isDirectory()) {
            File[] k = f.listFiles();
            if (k != null) for (File c : k) delRec(c);
        }
        return f.delete();
    }

    private static void cp(File s, File d) throws Exception {
        if (s.isDirectory()) {
            d.mkdirs();
            File[] k = s.listFiles();
            if (k != null) for (File c : k) cp(c, new File(d, c.getName()));
            return;
        }
        InputStream in = new FileInputStream(s);
        OutputStream out = new FileOutputStream(d);
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        out.close();
    }

    @JavascriptInterface
    public void fileOp(final String op, final String a, final String b, final String id) {
        new Thread(() -> {
            String r = "";
            try {
                File fa = new File(a);
                switch (op) {
                    case "mkdir":
                        r = (fa.mkdirs() || fa.isDirectory()) ? "" : "Gagal membuat folder";
                        break;
                    case "newfile": {
                        File f = uniq(fa);
                        r = f.createNewFile() ? "" : "Gagal membuat file";
                        break;
                    }
                    case "rename": {
                        File t = new File(b);
                        r = t.exists() ? "Nama itu sudah dipakai" : (fa.renameTo(t) ? "" : "Gagal mengganti nama");
                        break;
                    }
                    case "delete":
                        r = delRec(fa) ? "" : "Gagal menghapus";
                        break;
                    case "copy": {
                        File t = uniq(new File(b));
                        if (t.getParentFile() != null) t.getParentFile().mkdirs();
                        cp(fa, t);
                        break;
                    }
                    case "move": {
                        File t = uniq(new File(b));
                        if (t.getParentFile() != null) t.getParentFile().mkdirs();
                        if (!fa.renameTo(t)) {
                            cp(fa, t);
                            delRec(fa);
                        }
                        break;
                    }
                    default:
                        r = "Perintah tidak dikenal";
                }
            } catch (Exception e) {
                r = String.valueOf(e.getMessage());
            }
            post(id, r.isEmpty() ? "{\"ok\":true}" : errJson(r));
        }).start();
    }

    @JavascriptInterface
    public void openFile(final String path) {
        act.runOnUiThread(() -> {
            try {
                File f = new File(path);
                Uri u = FileProvider.getUriForFile(act, act.getPackageName() + ".files", f);
                String name = f.getName();
                String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1).toLowerCase() : "";
                String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(u, mime == null ? "*/*" : mime);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                act.startActivity(Intent.createChooser(i, "Buka dengan"));
            } catch (Exception e) {
                toast("Tidak ada aplikasi untuk membuka file ini");
            }
        });
    }

    // ---------- shell & Shizuku ----------
    @JavascriptInterface
    public void shell(final String script, final boolean useShizuku, final String id) {
        new Thread(() -> {
            try {
                String[] cmd = {"sh", "-c", "exec 2>&1; " + script};
                final Process p = useShizuku ? ShizukuHelper.newProcess(cmd) : Runtime.getRuntime().exec(cmd);
                final Thread wd = new Thread(() -> {
                    try {
                        Thread.sleep(30000);
                        p.destroy();
                    } catch (InterruptedException e) {
                        // selesai lebih cepat
                    }
                });
                wd.start();
                BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream(), "UTF-8"));
                StringBuilder sb = new StringBuilder();
                char[] buf = new char[4096];
                int n;
                while ((n = r.read(buf)) > 0 && sb.length() < 200000) sb.append(buf, 0, n);
                try {
                    p.waitFor();
                } catch (Exception e) {
                    // abaikan
                }
                wd.interrupt();
                post(id, new JSONObject().put("o", sb.toString()).toString());
            } catch (Throwable t) {
                post(id, errJson(String.valueOf(t.getMessage())));
            }
        }).start();
    }

    @JavascriptInterface
    public String shizukuStatus() {
        return ShizukuHelper.status(act);
    }

    @JavascriptInterface
    public void shizukuRequest() {
        if (!ShizukuHelper.running()) {
            openShizuku();
            return;
        }
        act.runOnUiThread(ShizukuHelper::request);
    }

    @JavascriptInterface
    public void openShizuku() {
        act.runOnUiThread(() -> {
            Intent i = pm.getLaunchIntentForPackage(ShizukuHelper.PKG);
            if (i == null) {
                toast("Shizuku belum terpasang. Pasang dulu dari GitHub atau Play Store.");
                return;
            }
            act.startActivity(i);
        });
    }
}
