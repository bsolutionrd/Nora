import SwiftUI
import UIKit

final class RootViewController: UIViewController {
    private var bridgeViewController: NoraBridgeViewController?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0x0C / 255, green: 0x0C / 255, blue: 0x0C / 255, alpha: 1)
        showConnect()
    }

    func showConnect() {
        removeChildren()
        bridgeViewController = nil
        let connectView = ConnectView { [weak self] serverURL, accessKey in
            self?.showWeb(serverURL: serverURL, accessKey: accessKey)
        }
        let hosting = UIHostingController(rootView: connectView)
        addChildViewController(hosting)
    }

    func showWeb(serverURL: URL, accessKey: String?) {
        removeChildren()
        let bridge = NoraBridgeViewController()
        addChildViewController(bridge)
        bridgeViewController = bridge
        bridge.loadServer(ServerConnection.loadURL(for: serverURL, accessKey: accessKey))
    }

    private func addChildViewController(_ child: UIViewController) {
        addChild(child)
        child.view.frame = view.bounds
        child.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(child.view)
        child.didMove(toParent: self)
    }

    private func removeChildren() {
        for child in children {
            child.willMove(toParent: nil)
            child.view.removeFromSuperview()
            child.removeFromParent()
        }
    }
}
