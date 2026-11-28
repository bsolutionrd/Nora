package com.bsolutionrd.nora;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import java.util.Locale;

final class ServerConnection {
    static final String EXTRA_URL = "nora.serverUrl";
    private static final String PREFS = "nora.connection";
    private static final String SERVER_URL = "serverURL";
    private static final String ACCESS_KEY = "accessKey";
    private static final String AUTO_CONNECT = "autoConnect";

    private ServerConnection() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static String savedServerURL(Context context) {
        return normalize(prefs(context).getString(SERVER_URL, null));
    }

    static String savedAccessKey(Context context) {
        String key = prefs(context).getString(ACCESS_KEY, "");
        return key == null || key.isEmpty() ? null : key;
    }

    static boolean autoConnect(Context context) {
        return prefs(context).getBoolean(AUTO_CONNECT, true);
    }

    static void save(Context context, String serverURL, String accessKey, boolean autoConnect) {
        SharedPreferences.Editor editor = prefs(context).edit();
        editor.putString(SERVER_URL, serverURL);
        if (accessKey == null || accessKey.isEmpty()) editor.remove(ACCESS_KEY);
        else editor.putString(ACCESS_KEY, accessKey);
        editor.putBoolean(AUTO_CONNECT, autoConnect);
        editor.apply();
    }

    static void forget(Context context) {
        prefs(context).edit().remove(SERVER_URL).remove(ACCESS_KEY).apply();
    }

    static String normalize(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) return null;
        String withScheme = trimmed.contains("://") ? trimmed : "http://" + trimmed;
        Uri uri = Uri.parse(withScheme);
        String scheme = uri.getScheme();
        if (scheme == null) return null;
        scheme = scheme.toLowerCase(Locale.US);
        if (!scheme.equals("http") && !scheme.equals("https")) return null;
        String host = uri.getHost();
        if (host == null || host.isEmpty()) return null;
        Uri.Builder builder = uri.buildUpon();
        if ("/".equals(uri.getPath())) builder.path("");
        builder.fragment(null);
        return builder.build().toString();
    }

    static boolean isLocalhost(String serverURL) {
        String host = Uri.parse(serverURL).getHost();
        if (host == null) return false;
        host = host.toLowerCase(Locale.US);
        return host.equals("localhost") || host.equals("127.0.0.1") || host.equals("[::1]") || host.equals("::1");
    }

    static boolean isValidAccessKey(String key) {
        if (key.length() != 43) return false;
        for (int i = 0; i < key.length(); i++) {
            char c = key.charAt(i);
            boolean ok =
                (c >= 'A' && c <= 'Z') ||
                (c >= 'a' && c <= 'z') ||
                (c >= '0' && c <= '9') ||
                c == '_' ||
                c == '-';
            if (!ok) return false;
        }
        return true;
    }

    static String loadURL(String serverURL, String accessKey) {
        if (accessKey == null || accessKey.isEmpty()) return serverURL;
        return Uri.parse(serverURL).buildUpon().encodedFragment("access=" + accessKey).build().toString();
    }
}
