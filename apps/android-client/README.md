# Nora — app Android (cliente Capacitor del servidor local)

Cliente Android de Nora. No lleva el servidor dentro: se conecta por Wi-Fi al
servidor Nora que corre en la Mac y carga su web UI (chat, Ajustes, Bóveda,
Uso) tal como la sirve el propio servidor, igual que el shell Electron de
escritorio carga `http://127.0.0.1:<puerto>` y que `apps/ios-client`.

- Application ID: `com.bsolutionrd.nora`
- Capacitor 8.6.3 (`@capacitor/core`, `@capacitor/cli`, `@capacitor/android`)
- Android 7.0+ (minSdk 24)

## Cómo se conecta

La primera pantalla es nativa (fondo `#0C0C0C`, coral `#FF7950`, logo
`public/nora-logo.png` a 64dp). Al abrir busca sola el servidor de la Mac
en la misma Wi-Fi: primero el último servidor que funcionó, luego el
anuncio mDNS `_nora._tcp` y, si hace falta, el puerto 4310 de la red
local. Si lo encuentra, entra sin pedir una dirección. Solo si pasan unos
segundos sin servidor muestra la pantalla manual, con el aviso de encender
Nora en la Mac y en la misma Wi-Fi. La comprobación sigue siendo un GET
con `HttpURLConnection`.

En el teléfono, `localhost` es el propio teléfono. La dirección es la IP LAN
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

El servidor debe estar encendido y en la misma Wi-Fi que el teléfono, con
estas variables (el puerto por defecto es 4310; `NOD_HOST` debe ser la IP
LAN de la Mac y, fuera de localhost, `NOD_AUTH_TOKEN` es obligatorio):

```sh
NOD_HOST=192.168.1.10 NOD_PUBLIC_URL=http://192.168.1.10:4310 \
  NOD_AUTH_TOKEN=<token de 43+ caracteres base64url> pnpm start
```

La clave de acceso está en el archivo `access-key` dentro de
`NOD_DATA_ROOT` (ver `src/server/access.ts`).

## Compilar

```sh
cd apps/android-client
pnpm install
npx cap sync android
```

Abre `android/` en Android Studio, o desde la raíz del módulo:

```sh
cd android
./gradlew assembleDebug
```

Hace falta un JDK y el Android SDK (compileSdk 36). El APK de depuración
queda en `android/app/build/outputs/apk/debug/`.

## Iconos

Generados desde `public/nora-logo.png` (1024x1024, sin recrear ni
recolorear) con `sips`. El mismo archivo está en
`android/app/src/main/res/drawable-nodpi/nora_logo.png` para la pantalla
de conexión. Regenerar en la Mac, desde `apps/android-client`:

```sh
cp ../../public/nora-logo.png android/app/src/main/res/drawable-nodpi/nora_logo.png
find android/app/src/main/res \( -name 'ic_launcher*.png' -o -name 'splash.png' \) -print0 |
  while IFS= read -r -d '' file; do
    height=$(sips -g pixelHeight "$file" | awk '/pixelHeight/{print $2}')
    width=$(sips -g pixelWidth "$file" | awk '/pixelWidth/{print $2}')
    sips -z "$height" "$width" ../../public/nora-logo.png --out "$file" >/dev/null
  done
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
del teléfono: sin el servidor encendido en la Mac no hay nada que cargar.
