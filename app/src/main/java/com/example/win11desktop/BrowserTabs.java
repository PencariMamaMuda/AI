package com.example.win11desktop;

import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Environment;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

/** Tab peramban native yang ditempelkan di atas jendela "Peramban" pada desktop HTML. */
final class BrowserTabs {
    // Skrip pemulih: kalau pemutar YouTube menampilkan "Terjadi error", muat ulang di detik yang sama.
    static final String YT_FIX = "(function(){try{var e=document.querySelector('.ytp-error');"
            + "if(!e||!e.offsetParent)return;var n=+(sessionStorage.getItem('__ytr')||0),now=Date.now(),"
            + "l=+(sessionStorage.getItem('__ytl')||0);if(now-l<20000||n>8)return;"
            + "sessionStorage.setItem('__ytr',n+1);sessionStorage.setItem('__ytl',now);"
            + "var v=document.querySelector('video'),t=v?Math.floor(v.currentTime):0,u=new URL(location.href);"
            + "if(t>5)u.searchParams.set('t',t+'s');location.replace(u.toString())}catch(x){}})()";
    private int scale = 75;
    static final int REQ_FILE = 5;

    private final MainActivity act;
    private final FrameLayout host;
    private final Map<String, WebView> tabs = new HashMap<>();
    private boolean desktop = true;
    private ValueCallback<Uri[]> fileCb;

    BrowserTabs(MainActivity a, FrameLayout h) {
        act = a;
        host = h;
    }

    static String norm(String s) {
        s = s == null ? "" : s.trim();
        if (s.isEmpty()) return "https://www.google.com/";
        if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("file:")) return s;
        if (s.contains(" ") || !s.contains(".")) return "https://www.google.com/search?q=" + Uri.encode(s);
        return "https://" + s;
    }

    private void applyMode(WebView w) {
        WebSettings ws = w.getSettings();
        ws.setUserAgentString(desktop ? pcUa() : WebSettings.getDefaultUserAgent(act));
        ws.setUseWideViewPort(desktop);
        ws.setLoadWithOverviewMode(desktop);
    }

    // UA desktop memakai versi Chrome yang sama dengan WebView asli supaya cocok dengan client hints.
    private String pcUa() {
        String ver = "124.0.0.0";
        try {
            Matcher m = Pattern.compile("Chrome/([0-9.]+)").matcher(WebSettings.getDefaultUserAgent(act));
            if (m.find()) ver = m.group(1);
        } catch (Throwable t) {
            // pakai versi bawaan
        }
        return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/"
                + ver + " Safari/537.36";
    }

    // Skala peramban: lebar layout halaman = 980 / skala. Makin kecil skala, makin banyak isi yang muat.
    private void applyScale(WebView v) {
        if (!desktop || scale >= 100 || scale < 30) return;
        int width = Math.round(980f * 100f / scale);
        v.evaluateJavascript("(function(){try{var m=document.querySelector('meta[name=viewport]');"
                + "if(!m){m=document.createElement('meta');m.name='viewport';"
                + "(document.head||document.documentElement).appendChild(m)}"
                + "m.content='width=" + width + "'}catch(e){}})()", null);
    }

    void setScale(int pct) {
        scale = pct;
        for (WebView v : tabs.values()) applyScale(v);
    }

    private void emit(String id, WebView v, int p) {
        try {
            JSONObject o = new JSONObject();
            o.put("url", v.getUrl() == null ? "" : v.getUrl());
            o.put("title", v.getTitle() == null ? "" : v.getTitle());
            o.put("p", p);
            o.put("b", v.canGoBack());
            o.put("f", v.canGoForward());
            act.js("window.__bevt&&__bevt(" + JSONObject.quote(id) + "," + JSONObject.quote(o.toString()) + ")");
        } catch (Exception e) {
            // abaikan
        }
    }

    void create(final String id, String url) {
        if (tabs.containsKey(id)) return;
        final WebView w = new WebView(act);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        applyMode(w);
        try {
            // Hapus header X-Requested-With (nama paket app) yang bisa memicu pemblokiran di YouTube.
            if (WebViewFeature.isFeatureSupported(WebViewFeature.REQUESTED_WITH_HEADER_ALLOW_LIST)) {
                WebSettingsCompat.setRequestedWithHeaderOriginAllowList(s, Collections.<String>emptySet());
            }
        } catch (Throwable t) {
            // abaikan
        }
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(w, true);
        w.setVisibility(View.GONE);
        host.addView(w, new FrameLayout.LayoutParams(10, 10));
        tabs.put(id, w);

        final Runnable ytWatch = new Runnable() {
            @Override
            public void run() {
                if (tabs.get(id) != w) return;
                String u = w.getUrl();
                if (u != null && u.contains("youtube.com/watch")) w.evaluateJavascript(YT_FIX, null);
                w.postDelayed(this, 8000);
            }
        };
        w.postDelayed(ytWatch, 8000);

        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http://") || u.startsWith("https://")) return false;
                try {
                    act.startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (Exception e) {
                    // tidak ada aplikasi pembuka
                }
                return true;
            }

            @Override
            public void onPageStarted(WebView v, String u, Bitmap f) {
                applyScale(v);
                emit(id, v, 0);
            }

            @Override
            public void onPageFinished(WebView v, String u) {
                applyScale(v);
                emit(id, v, 100);
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView v, int p) {
                emit(id, v, p);
            }

            @Override
            public void onReceivedTitle(WebView v, String t) {
                emit(id, v, v.getProgress());
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    }
                    act.startActivityForResult(i, REQ_FILE);
                } catch (Exception e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });
        w.setDownloadListener((u, ua, cd, mime, len) -> {
            try {
                DownloadManager.Request rq = new DownloadManager.Request(Uri.parse(u));
                String name = URLUtil.guessFileName(u, cd, mime);
                rq.setMimeType(mime);
                rq.addRequestHeader("User-Agent", ua);
                rq.addRequestHeader("Cookie", CookieManager.getInstance().getCookie(u));
                rq.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                rq.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                ((DownloadManager) act.getSystemService(Context.DOWNLOAD_SERVICE)).enqueue(rq);
                Toast.makeText(act, "Mengunduh " + name, Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(act, "Unduhan gagal", Toast.LENGTH_SHORT).show();
            }
        });
        w.loadUrl(norm(url));
    }

    void showOnly(String id, int l, int t, int wdp, int hdp) {
        for (Map.Entry<String, WebView> e : tabs.entrySet()) {
            WebView v = e.getValue();
            if (e.getKey().equals(id)) {
                FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                        Math.max(1, wdp), Math.max(1, hdp));
                lp.leftMargin = l;
                lp.topMargin = t;
                v.setLayoutParams(lp);
                v.setVisibility(View.VISIBLE);
            } else {
                v.setVisibility(View.GONE);
            }
        }
    }

    void hideAll() {
        for (WebView v : tabs.values()) v.setVisibility(View.GONE);
    }

    void go(String id, String url) {
        WebView w = tabs.get(id);
        if (w != null) w.loadUrl(norm(url));
    }

    void nav(String id, String action) {
        WebView w = tabs.get(id);
        if (w == null) return;
        switch (action) {
            case "back": if (w.canGoBack()) w.goBack(); break;
            case "forward": if (w.canGoForward()) w.goForward(); break;
            case "reload": w.reload(); break;
            case "stop": w.stopLoading(); break;
            default: break;
        }
    }

    void close(String id) {
        WebView w = tabs.remove(id);
        if (w == null) return;
        host.removeView(w);
        w.destroy();
    }

    void setDesktop(boolean d) {
        desktop = d;
        for (WebView w : tabs.values()) {
            applyMode(w);
            w.reload();
        }
    }

    void onFile(int res, Intent data) {
        if (fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
        }
    }

    void destroyAll() {
        for (WebView w : tabs.values()) {
            host.removeView(w);
            w.destroy();
        }
        tabs.clear();
    }
}
