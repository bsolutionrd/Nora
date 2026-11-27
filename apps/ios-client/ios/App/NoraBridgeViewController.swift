import Capacitor
import WebKit

final class NoraBridgeViewController: CAPBridgeViewController {
    private var pendingServerURL: URL?

    override func viewDidLoad() {
        super.viewDidLoad()
        if let url = pendingServerURL {
            pendingServerURL = nil
            loadServer(url)
        }
    }

    func loadServer(_ url: URL) {
        guard let webView = bridge?.webView else {
            pendingServerURL = url
            return
        }
        webView.load(URLRequest(url: url))
    }
}
