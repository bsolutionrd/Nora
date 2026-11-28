package com.bsolutionrd.nora;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.net.wifi.WifiManager;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.URI;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;

final class ServerDiscovery {
    interface Listener {
        void onFound(String serverURL);
        void onGiveUp();
    }

    private final ExecutorService executor = Executors.newFixedThreadPool(32);
    private final AtomicBoolean done = new AtomicBoolean(false);
    private final AtomicBoolean stopped = new AtomicBoolean(false);
    private NsdManager nsd;
    private NsdManager.DiscoveryListener discovery;
    private WifiManager.MulticastLock multicast;
    private Future<?> scan;
    private Future<?> deadline;

    void start(Context context, String savedURL, Listener listener) {
        Context app = context.getApplicationContext();
        WifiManager wifi = (WifiManager) app.getSystemService(Context.WIFI_SERVICE);
        if (wifi != null) {
            multicast = wifi.createMulticastLock("nora");
            multicast.setReferenceCounted(false);
            multicast.acquire();
        }
        if (savedURL != null) executor.submit(() -> probe(savedURL, true, listener));
        nsd = (NsdManager) app.getSystemService(Context.NSD_SERVICE);
        if (nsd != null) {
            discovery = new NsdManager.DiscoveryListener() {
                @Override
                public void onDiscoveryStarted(String serviceType) {}

                @Override
                public void onServiceFound(NsdServiceInfo service) {
                    if (done.get() || nsd == null) return;
                    nsd.resolveService(service, new NsdManager.ResolveListener() {
                        @Override
                        public void onResolveFailed(NsdServiceInfo info, int errorCode) {}

                        @Override
                        public void onServiceResolved(NsdServiceInfo info) {
                            InetAddress address = info.getHost();
                            if (address == null) return;
                            String host = address.getHostAddress();
                            if (host == null || host.contains(":")) return;
                            probe("http://" + host + ":" + info.getPort(), false, listener);
                        }
                    });
                }

                @Override
                public void onServiceLost(NsdServiceInfo service) {}

                @Override
                public void onDiscoveryStopped(String serviceType) {}

                @Override
                public void onStartDiscoveryFailed(String serviceType, int errorCode) {}

                @Override
                public void onStopDiscoveryFailed(String serviceType, int errorCode) {}
            };
            try {
                nsd.discoverServices("_nora._tcp.", NsdManager.PROTOCOL_DNS_SD, discovery);
            } catch (RuntimeException ignored) {
                discovery = null;
            }
        }
        scan = executor.submit(() -> {
            try {
                Thread.sleep(4000);
            } catch (InterruptedException error) {
                return;
            }
            if (done.get()) return;
            for (String address : localNetworks()) {
                if (done.get()) return;
                scanNetwork(address, listener);
            }
        });
        deadline = executor.submit(() -> {
            try {
                Thread.sleep(8000);
            } catch (InterruptedException error) {
                return;
            }
            if (done.compareAndSet(false, true)) listener.onGiveUp();
        });
    }

    void stop() {
        stopped.set(true);
        done.set(true);
        if (scan != null) scan.cancel(true);
        if (deadline != null) deadline.cancel(true);
        if (nsd != null && discovery != null) {
            try {
                nsd.stopServiceDiscovery(discovery);
            } catch (RuntimeException ignored) {}
        }
        if (multicast != null && multicast.isHeld()) multicast.release();
        executor.shutdownNow();
    }

    private void probe(String serverURL, boolean saved, Listener listener) {
        if (done.get() || ServerConnection.isLocalhost(serverURL)) return;
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) URI.create(serverURL).toURL().openConnection();
            connection.setConnectTimeout(saved ? 3000 : 800);
            connection.setReadTimeout(saved ? 3000 : 800);
            connection.setRequestMethod("GET");
            connection.setInstanceFollowRedirects(false);
            connection.getResponseCode();
            if (saved || "1".equals(connection.getHeaderField("X-Nora-Local"))) finish(serverURL, listener);
        } catch (Exception ignored) {
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    private void finish(String serverURL, Listener listener) {
        if (done.compareAndSet(false, true)) listener.onFound(serverURL);
    }

    private void scanNetwork(String local, Listener listener) {
        String[] parts = local.split("\\.");
        if (parts.length != 4) return;
        String prefix = parts[0] + "." + parts[1] + "." + parts[2] + ".";
        List<Future<?>> checks = new ArrayList<>();
        for (int host = 1; host < 255; host++) {
            if (done.get()) break;
            String address = prefix + host;
            if (address.equals(local)) continue;
            checks.add(executor.submit(() -> {
                if (done.get() || !portOpen(address)) return;
                probe("http://" + address + ":4310", false, listener);
            }));
        }
        for (Future<?> check : checks) {
            if (done.get()) break;
            try {
                check.get();
            } catch (Exception ignored) {}
        }
    }

    private boolean portOpen(String address) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(address, 4310), 250);
            return true;
        } catch (Exception error) {
            return false;
        }
    }

    private List<String> localNetworks() {
        List<String> addresses = new ArrayList<>();
        try {
            for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!network.isUp() || network.isLoopback()) continue;
                for (InetAddress address : Collections.list(network.getInetAddresses())) {
                    if (!(address instanceof Inet4Address)) continue;
                    String host = address.getHostAddress();
                    if (host != null && isPrivate(host)) addresses.add(host);
                }
            }
        } catch (Exception ignored) {}
        return addresses;
    }

    private boolean isPrivate(String host) {
        String[] parts = host.split("\\.");
        if (parts.length != 4) return false;
        try {
            int first = Integer.parseInt(parts[0]);
            int second = Integer.parseInt(parts[1]);
            return first == 10
                || (first == 192 && second == 168)
                || (first == 172 && second >= 16 && second <= 31)
                || (first == 169 && second == 254);
        } catch (NumberFormatException error) {
            return false;
        }
    }
}
