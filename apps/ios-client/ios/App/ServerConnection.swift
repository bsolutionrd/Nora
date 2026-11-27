import Foundation

struct ServerConnection {
    static let serverURLKey = "nora.serverURL"
    static let accessKeyKey = "nora.accessKey"
    static let autoConnectKey = "nora.autoConnect"

    static var savedServerURL: URL? {
        guard let raw = UserDefaults.standard.string(forKey: serverURLKey) else { return nil }
        return normalizedURL(from: raw)
    }

    static var savedAccessKey: String? {
        let key = UserDefaults.standard.string(forKey: accessKeyKey) ?? ""
        return key.isEmpty ? nil : key
    }

    static var autoConnect: Bool {
        get {
            if UserDefaults.standard.object(forKey: autoConnectKey) == nil { return true }
            return UserDefaults.standard.bool(forKey: autoConnectKey)
        }
        set { UserDefaults.standard.set(newValue, forKey: autoConnectKey) }
    }

    static func save(serverURL: URL, accessKey: String?) {
        UserDefaults.standard.set(serverURL.absoluteString, forKey: serverURLKey)
        if let accessKey, !accessKey.isEmpty {
            UserDefaults.standard.set(accessKey, forKey: accessKeyKey)
        } else {
            UserDefaults.standard.removeObject(forKey: accessKeyKey)
        }
    }

    static func forget() {
        UserDefaults.standard.removeObject(forKey: serverURLKey)
        UserDefaults.standard.removeObject(forKey: accessKeyKey)
    }

    static func normalizedURL(from raw: String) -> URL? {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        let withScheme = trimmed.contains("://") ? trimmed : "http://" + trimmed
        guard var components = URLComponents(string: withScheme) else { return nil }
        guard let scheme = components.scheme?.lowercased(), scheme == "http" || scheme == "https" else { return nil }
        guard let host = components.host, !host.isEmpty else { return nil }
        if components.path == "/" { components.path = "" }
        return components.url
    }

    static func isLocalhost(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased() else { return false }
        return host == "localhost" || host == "127.0.0.1" || host == "[::1]" || host == "::1"
    }

    static func isValidAccessKey(_ key: String) -> Bool {
        guard key.count == 43 else { return false }
        let allowed = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-")
        return key.unicodeScalars.allSatisfy { allowed.contains($0) }
    }

    static func loadURL(for serverURL: URL, accessKey: String?) -> URL {
        guard let accessKey, !accessKey.isEmpty else { return serverURL }
        var components = URLComponents(url: serverURL, resolvingAgainstBaseURL: false)
        components?.fragment = "access=" + accessKey
        return components?.url ?? serverURL
    }
}
