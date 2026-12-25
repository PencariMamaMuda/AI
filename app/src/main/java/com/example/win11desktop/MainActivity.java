package com.example.win11desktop;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.os.Build;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import rikka.shizuku.Shizuku;

public class MainActivity extends Activity {
    static final int REQ_WALL = 11;
    static final int REQ_VID = 13;
    private WebView web;
    private BrowserTabs tabs;

    private final Shizuku.OnBinderReceivedListener binderL = () -> js("window.__shz&&__shz()");
    private final Shizuku.OnBinderDeadListener deadL = () -> js("window.__shz&&__shz()");
    private final Shizuku.OnRequestPermissionResultListener permL =
            (code, res) -> js("window.__shz&&__shz()");

    void js(final String s) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(s, null);
        });
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setBackgroundColor(Color.BLACK);
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        hideBars();
        root.setOnApplyWindowInsetsListener((v, ins) -> {
            hideBars();
            return ins;
        });
        tabs = new BrowserTabs(this, root);
        web.addJavascriptInterface(new Bridge(this, web, tabs), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Tanpa ini, renderer yang mati (mis. karena video wallpaper) ikut mematikan aplikasi.
                // Hapus video wallpaper supaya tidak crash berulang, lalu muat ulang halaman.
                try {
                    SharedPreferences sp = getSharedPreferences("dpc", MODE_PRIVATE);
                    String old = sp.getString("vid", "");
                    if (!old.isEmpty()) new File(getFilesDir(), old).delete();
                    sp.edit().remove("vid").apply();
                    v.loadUrl("file:///android_asset/index.html");
                } catch (Throwable t) {
                    // abaikan
                }
                return true;
            }
        });
        web.loadUrl("file:///android_asset/index.html");
        try {
            Shizuku.addBinderReceivedListenerSticky(binderL);
            Shizuku.addBinderDeadListener(deadL);
            Shizuku.addRequestPermissionResultListener(permL);
        } catch (Throwable t) {
            // Shizuku belum siap, tidak masalah
        }
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        try {
            hideBarsUnsafe();
        } catch (Throwable t) {
            // jangan sampai urusan status bar membuat aplikasi force close
        }
    }

    @SuppressWarnings("deprecation")
    private void hideBarsUnsafe() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) hideBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideBars();
        js("window.__resume&&__resume()");
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        if (i != null && i.hasCategory(Intent.CATEGORY_HOME)) js("window.__home&&__home()");
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        js("window.__back&&__back()");
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == BrowserTabs.REQ_FILE && tabs != null) tabs.onFile(res, data);
        if (req == REQ_WALL && res == RESULT_OK && data != null && data.getData() != null) {
            saveWallpaper(data.getData());
        }
        if (req == REQ_VID && res == RESULT_OK && data != null && data.getData() != null) {
            saveVideo(data.getData());
        }
    }

    private void saveVideo(final Uri u) {
        js("window.__toast&&__toast('Menyalin video...')");
        new Thread(() -> {
            try {
                SharedPreferences sp = getSharedPreferences("dpc", MODE_PRIVATE);
                String old = sp.getString("vid", "");
                String name = "wallv_" + System.currentTimeMillis() + ".mp4";
                InputStream in = getContentResolver().openInputStream(u);
                FileOutputStream out = new FileOutputStream(new File(getFilesDir(), name));
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                in.close();
                out.close();
                if (!old.isEmpty()) new File(getFilesDir(), old).delete();
                sp.edit().putString("vid", name).apply();
                js("window.__wallv&&__wallv()");
            } catch (Exception e) {
                js("window.__toast&&__toast('Gagal menyalin video')");
            }
        }).start();
    }

    private void saveWallpaper(final Uri u) {
        new Thread(() -> {
            try {
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inJustDecodeBounds = true;
                InputStream a = getContentResolver().openInputStream(u);
                BitmapFactory.decodeStream(a, null, o);
                a.close();
                int sample = 1;
                while (o.outWidth / (sample * 2) >= 1920) sample *= 2;
                BitmapFactory.Options o2 = new BitmapFactory.Options();
                o2.inSampleSize = sample;
                InputStream c = getContentResolver().openInputStream(u);
                Bitmap bm = BitmapFactory.decodeStream(c, null, o2);
                c.close();
                if (bm == null) return;
                FileOutputStream f = new FileOutputStream(new File(getFilesDir(), "wall.jpg"));
                bm.compress(Bitmap.CompressFormat.JPEG, 82, f);
                f.close();
                bm.recycle();
                js("window.__wall&&__wall()");
            } catch (Exception e) {
                js("window.__toast&&__toast('Gagal memuat gambar')");
            }
        }).start();
    }

    @Override
    protected void onDestroy() {
        try {
            Shizuku.removeBinderReceivedListener(binderL);
            Shizuku.removeBinderDeadListener(deadL);
            Shizuku.removeRequestPermissionResultListener(permL);
        } catch (Throwable t) {
            // abaikan
        }
        if (tabs != null) tabs.destroyAll();
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
