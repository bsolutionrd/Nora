# Nora — app iOS (cliente Capacitor del servidor local)

Cliente iOS de Nora. No lleva el servidor dentro: se conecta por Wi-Fi al
servidor Nora que corre en la Mac y carga su web UI (chat, Ajustes, Bóveda,
Uso) tal como la sirve el propio servidor, igual que el shell Electron de
escritorio carga `http://127.0.0.1:<puerto>`.

- Bundle ID: `com.bsolutionrd.nora`
- Capacitor 8.6.3 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`)
- iOS 15.0+, Xcode 26, Node 22+

## Cómo se conecta

La primera pantalla es nativa (SwiftUI, en español, fondo `#0C0C0C`,
coral `#FF7950`): pide la dirección del servidor y, opcional, la clave de
acceso. Antes de entrar hace una comprobación con `URLSession` (GET a la
dirección, 8 s): si el servidor responde, guarda la dirección en
UserDefaults y carga la web en el `WKWebView` del shell de Capacitor; si
no responde, muestra el motivo exacto y no entra.

En el iPhone, `localhost` es el propio teléfono. La dirección es la IP LAN
de la Mac donde corre el servidor, por ejemplo `http://192.168.1.10:4310`
(sustituye `192.168.1.10` por la IP real de la Mac; nunca se fija una IP en
el código: `capacitor.config.ts` no trae `server.url`).

Si se escribe la clave de acceso, se entrega a la web como
`#access=<clave>`: la propia web (`src/web/lib/session.ts`, `claimAccess`)
la envía con POST a `/api/access` y el servidor pone la cookie
`nod-access-4310`. La clave nunca viaja en la URL al servidor (el
fragmento `#...` no se envía) y la web la borra de la barra de direcciones.
Sin clave, Nora pide la clave en su propia pantalla de acceso.

## El servidor en la Mac

El servidor debe estar encendido y en la misma Wi-Fi que el iPhone, con
estas variables (el puerto por defecto es 4310; `NOD_HOST` debe ser la IP
LAN de la Mac y, fuera de localhost, `NOD_AUTH_TOKEN` es obligatorio):

```sh
NOD_HOST=192.168.1.10 NOD_PUBLIC_URL=http://192.168.1.10:4310 \
  NOD_AUTH_TOKEN=<token de 43+ caracteres base64url> pnpm start
```

La clave de acceso está en el archivo `access-key` dentro de
`NOD_DATA_ROOT` (ver `src/server/access.ts`).

## Compilar en la Mac

```sh
cd apps/ios-client
pnpm install
npx cap sync ios
npx cap open ios
```

En Xcode: elige el equipo (Apple ID) en Signing & Capabilities (firma
automática), conecta el iPhone por USB, elígelo como destino y pulsa Run.
La primera vez el iPhone pedirá confiar en el certificado de desarrollador
en Ajustes → General → VPN y gestión de dispositivos.

Si el proyecto Xcode da problemas, se puede regenerar: borrar `ios/` y
ejecutar `npx cap add ios`, y después volver a copiar los archivos Swift
nativos (`ios/App/*.swift`), el `Info.plist` y los `Assets.xcassets` de
este commit. No hay que volver a escribir la pantalla de conexión.

## Iconos

Generados desde `public/nora-logo.png` (1024x1024, sin recrear ni
recolorear) con PIL. Variantes en
`ios/App/Assets.xcassets/AppIcon.appiconset/`: 20, 29, 40, 58, 60, 76,
80, 87, 120, 152, 167, 180 y 1024 px (13 archivos). Regenerar en la Mac:

```sh
python3 - <<'EOF'
from PIL import Image
src = Image.open('../../public/nora-logo.png').convert('RGBA')
bg = Image.new('RGBA', src.size, (12, 12, 12, 255))
flat = Image.alpha_composite(bg, src).convert('RGB')
for px in [20, 29, 40, 58, 60, 76, 80, 87, 120, 152, 167, 180, 1024]:
    flat.resize((px, px), Image.LANCZOS).save(f'ios/App/Assets.xcassets/AppIcon.appiconset/AppIcon-{px}.png', 'PNG')
EOF
```

## Lo que incluye v1

Conectar al servidor, chat, Ajustes (incluido el selector de idioma
ES/EN), Bóveda y Uso, todo vía la web UI servida por el servidor. La app
no reimplementa ninguna de esas pantallas en nativo.

## Lo que NO incluye

Aprobaciones y notificaciones push: el repo no documenta una API clara
para ellas, así que quedan como pendientes y no hay código falso que las
simule. Las aprobaciones se atienden desde la propia web UI (cuando el
servidor las muestra) o desde el escritorio. El servidor NO corre dentro
del iPhone: sin el servidor encendido en la Mac no hay nada que cargar.
