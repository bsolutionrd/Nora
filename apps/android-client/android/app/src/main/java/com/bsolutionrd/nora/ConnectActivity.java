package com.bsolutionrd.nora;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.appcompat.widget.SwitchCompat;
import java.net.HttpURLConnection;
import java.net.URI;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ConnectActivity extends AppCompatActivity {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler main = new Handler(Looper.getMainLooper());
    private EditText serverAddress;
    private EditText accessKey;
    private SwitchCompat autoConnect;
    private TextView error;
    private View progress;
    private Button connect;
    private Button forget;
    private Future<?> check;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_connect);
        serverAddress = findViewById(R.id.server_address);
        accessKey = findViewById(R.id.access_key);
        autoConnect = findViewById(R.id.auto_connect);
        error = findViewById(R.id.connect_error);
        progress = findViewById(R.id.connect_progress);
        connect = findViewById(R.id.connect_button);
        forget = findViewById(R.id.forget_server);
        Button cancel = findViewById(R.id.connect_cancel);

        String saved = ServerConnection.savedServerURL(this);
        if (saved != null) serverAddress.setText(saved);
        String savedKey = ServerConnection.savedAccessKey(this);
        if (savedKey != null) accessKey.setText(savedKey);
        autoConnect.setChecked(ServerConnection.autoConnect(this));
        forget.setVisibility(saved == null ? View.GONE : View.VISIBLE);

        connect.setOnClickListener(view -> connect());
        cancel.setOnClickListener(view -> cancel());
        forget.setOnClickListener(view -> {
            ServerConnection.forget(this);
            serverAddress.setText("");
            accessKey.setText("");
            forget.setVisibility(View.GONE);
            showError(null);
        });

        if (saved != null && ServerConnection.autoConnect(this)) connect();
    }

    @Override
    protected void onDestroy() {
        cancel();
        executor.shutdownNow();
        super.onDestroy();
    }

    private void connect() {
        cancel();
        String serverURL = ServerConnection.normalize(serverAddress.getText().toString());
        if (serverURL == null) {
            showError(getString(R.string.connect_invalid_url));
            return;
        }
        if (ServerConnection.isLocalhost(serverURL)) {
            showError(getString(R.string.connect_localhost));
            return;
        }
        String key = accessKey.getText().toString().trim();
        if (!key.isEmpty() && !ServerConnection.isValidAccessKey(key)) {
            showError(getString(R.string.connect_invalid_key));
            return;
        }
        showError(null);
        progress.setVisibility(View.VISIBLE);
        connect.setVisibility(View.GONE);
        String access = key.isEmpty() ? null : key;
        check = executor.submit(() -> probe(serverURL, access));
    }

    private void probe(String serverURL, String access) {
        String failure = null;
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) URI.create(serverURL).toURL().openConnection();
            connection.setConnectTimeout(8000);
            connection.setReadTimeout(8000);
            connection.setRequestMethod("GET");
            connection.setInstanceFollowRedirects(true);
            connection.getResponseCode();
        } catch (Exception error) {
            if (Thread.currentThread().isInterrupted()) return;
            String reason = error.getLocalizedMessage();
            if (reason == null || reason.isEmpty()) reason = getString(R.string.connect_no_response);
            String host = URI.create(serverURL).getHost();
            failure = getString(R.string.connect_failed, host == null ? serverURL : host, reason);
        } finally {
            if (connection != null) connection.disconnect();
        }
        if (Thread.currentThread().isInterrupted()) return;
        String message = failure;
        main.post(() -> {
            if (isDestroyed()) return;
            progress.setVisibility(View.GONE);
            connect.setVisibility(View.VISIBLE);
            if (message != null) {
                showError(message);
                return;
            }
            ServerConnection.save(this, serverURL, access, autoConnect.isChecked());
            Intent intent = new Intent(this, MainActivity.class);
            intent.putExtra(ServerConnection.EXTRA_URL, ServerConnection.loadURL(serverURL, access));
            startActivity(intent);
            finish();
        });
    }

    private void cancel() {
        if (check != null) check.cancel(true);
        check = null;
        if (progress != null) progress.setVisibility(View.GONE);
        if (connect != null) connect.setVisibility(View.VISIBLE);
    }

    private void showError(String message) {
        if (message == null || message.isEmpty()) {
            error.setVisibility(View.GONE);
            error.setText("");
            return;
        }
        error.setText(message);
        error.setVisibility(View.VISIBLE);
    }
}
