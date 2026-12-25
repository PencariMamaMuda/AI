package com.example.win11desktop;

import android.content.Context;
import android.content.pm.PackageManager;
import java.lang.reflect.Method;
import org.json.JSONObject;
import rikka.shizuku.Shizuku;

final class ShizukuHelper {
    static final String PKG = "moe.shizuku.privileged.api";

    private ShizukuHelper() {}

    static boolean installed(Context c) {
        try {
            c.getPackageManager().getPackageInfo(PKG, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static boolean running() {
        try {
            return Shizuku.pingBinder();
        } catch (Throwable t) {
            return false;
        }
    }

    static boolean granted() {
        try {
            return running() && !Shizuku.isPreV11()
                    && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    static int uid() {
        try {
            return Shizuku.getUid();
        } catch (Throwable t) {
            return -1;
        }
    }

    static void request() {
        try {
            Shizuku.requestPermission(100);
        } catch (Throwable t) {
            // ignored, UI akan menampilkan status terbaru
        }
    }

    // Shizuku.newProcess bersifat private sejak API 13, jadi dipanggil lewat reflection.
    static Process newProcess(String[] cmd) throws Exception {
        Method m = Shizuku.class.getDeclaredMethod("newProcess", String[].class, String[].class, String.class);
        m.setAccessible(true);
        return (Process) m.invoke(null, cmd, null, null);
    }

    static String status(Context c) {
        JSONObject o = new JSONObject();
        try {
            o.put("installed", installed(c));
            o.put("running", running());
            o.put("granted", granted());
            o.put("uid", uid());
        } catch (Exception e) {
            // kosong
        }
        return o.toString();
    }
}
