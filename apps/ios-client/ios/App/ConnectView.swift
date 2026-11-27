import SwiftUI

final class ConnectViewModel: ObservableObject {
    enum State: Equatable {
        case idle
        case checking
        case failed(String)
    }

    @Published var serverAddress = ""
    @Published var accessKey = ""
    @Published var autoConnect = true
    @Published var state: State = .idle
    @Published var hasSavedServer = false

    private var task: URLSessionDataTask?
    var onConnected: ((URL, String?) -> Void)?

    init() {
        hasSavedServer = ServerConnection.savedServerURL != nil
        serverAddress = ServerConnection.savedServerURL?.absoluteString ?? ""
        accessKey = ServerConnection.savedAccessKey ?? ""
        autoConnect = ServerConnection.autoConnect
    }

    func startIfSaved() {
        guard ServerConnection.autoConnect, ServerConnection.savedServerURL != nil else { return }
        connect()
    }

    func connect() {
        task?.cancel()
        guard let serverURL = ServerConnection.normalizedURL(from: serverAddress) else {
            state = .failed("Esa dirección no es una URL válida. Usa la forma http://192.168.1.10:4310, con la IP de la Mac en tu Wi-Fi.")
            return
        }
        if ServerConnection.isLocalhost(serverURL) {
            state = .failed("En el iPhone, localhost es el propio teléfono, no la Mac. Usa la IP de la Mac en tu Wi-Fi, por ejemplo http://192.168.1.10:4310.")
            return
        }
        let key = accessKey.trimmingCharacters(in: .whitespacesAndNewlines)
        if !key.isEmpty && !ServerConnection.isValidAccessKey(key) {
            state = .failed("La clave de acceso debe tener 43 caracteres: letras, números, guion y guion bajo.")
            return
        }
        state = .checking
        var request = URLRequest(url: serverURL, timeoutInterval: 8)
        request.httpMethod = "GET"
        task = URLSession.shared.dataTask(with: request) { [weak self] _, response, error in
            DispatchQueue.main.async {
                guard let self else { return }
                if response is HTTPURLResponse {
                    ServerConnection.save(serverURL: serverURL, accessKey: key.isEmpty ? nil : key)
                    ServerConnection.autoConnect = self.autoConnect
                    self.state = .idle
                    self.onConnected?(serverURL, key.isEmpty ? nil : key)
                } else {
                    let reason = error?.localizedDescription ?? "sin respuesta del servidor"
                    let host = serverURL.host ?? serverURL.absoluteString
                    self.state = .failed("No se pudo conectar con \(host): \(reason). Revisa la dirección y que el servidor Nora esté encendido en la Mac, en la misma Wi-Fi.")
                }
            }
        }
        task?.resume()
    }

    func cancel() {
        task?.cancel()
        state = .idle
    }

    func forgetSaved() {
        ServerConnection.forget()
        serverAddress = ""
        accessKey = ""
        hasSavedServer = false
        state = .idle
    }
}

struct ConnectView: View {
    @StateObject private var viewModel = ConnectViewModel()
    var onConnected: ((URL, String?) -> Void)?

    private let background = Color(red: 0x0C / 255, green: 0x0C / 255, blue: 0x0C / 255)
    private let coral = Color(red: 0xFF / 255, green: 0x79 / 255, blue: 0x50 / 255)
    private let fieldBackground = Color(white: 0.12)
    private let secondaryText = Color(white: 0.7)

    var body: some View {
        ZStack {
            background.ignoresSafeArea()
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    HStack {
                        Spacer()
                        Image("Logo")
                            .resizable()
                            .scaledToFit()
                            .frame(width: 96, height: 96)
                        Spacer()
                    }
                    .padding(.top, 32)
                    Text("Conectar con Nora")
                        .font(.largeTitle)
                        .bold()
                        .foregroundColor(.white)
                    Text("Conectar a un servidor")
                        .font(.title3)
                        .foregroundColor(secondaryText)
                    Text("Nora corre en tu Mac. Escribe la dirección del servidor en tu Wi-Fi. En el iPhone, localhost es el propio teléfono: usa la IP de la Mac, por ejemplo http://192.168.1.10:4310.")
                        .font(.body)
                        .foregroundColor(secondaryText)
                    VStack(alignment: .leading, spacing: 8) {
                        Text("URL del servidor")
                            .font(.headline)
                            .foregroundColor(.white)
                        TextField("http://192.168.1.10:4310", text: $viewModel.serverAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .keyboardType(.URL)
                            .padding()
                            .background(fieldBackground)
                            .cornerRadius(8)
                            .foregroundColor(.white)
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Clave de acceso (opcional)")
                            .font(.headline)
                            .foregroundColor(.white)
                        SecureField("Clave de acceso de 43 caracteres", text: $viewModel.accessKey)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .padding()
                            .background(fieldBackground)
                            .cornerRadius(8)
                            .foregroundColor(.white)
                        Text("Es la clave del archivo access-key del servidor. Si la dejas vacía, Nora te la pedirá en su propia pantalla.")
                            .font(.footnote)
                            .foregroundColor(secondaryText)
                    }
                    Toggle("Conectar automáticamente al abrir", isOn: $viewModel.autoConnect)
                        .foregroundColor(.white)
                        .tint(coral)
                    if case .failed(let message) = viewModel.state {
                        Text(message)
                            .font(.body)
                            .foregroundColor(Color(red: 0.98, green: 0.55, blue: 0.45))
                    }
                    if viewModel.state == .checking {
                        HStack(spacing: 12) {
                            ProgressView()
                                .tint(coral)
                            Text("Conectando…")
                                .foregroundColor(.white)
                            Spacer()
                            Button("Cancelar") { viewModel.cancel() }
                                .foregroundColor(coral)
                        }
                    } else {
                        Button("Conectar") { viewModel.connect() }
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(coral)
                            .foregroundColor(.white)
                            .bold()
                            .cornerRadius(8)
                    }
                    if viewModel.hasSavedServer {
                        Button("Olvidar este servidor") { viewModel.forgetSaved() }
                            .foregroundColor(Color(red: 0.98, green: 0.55, blue: 0.45))
                    }
                }
                .padding(.horizontal, 24)
                .padding(.bottom, 32)
            }
        }
        .onAppear {
            viewModel.onConnected = onConnected
            viewModel.startIfSaved()
        }
    }
}
