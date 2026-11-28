# Nora

Nora es mi agente personal en español. Es un fork de [Nod](https://github.com/n8n-io/nod), el agente personal de código abierto de n8n. Este repositorio lo mantiene [bsolutionrd](https://github.com/bsolutionrd/Nora).

![Logo de Nora](public/nora-logo.png)

El logo de arriba es el archivo original `public/nora-logo.png`. No se recrea ni se recolorea.

## Dónde corre

El servidor de Nora corre en local, en mi propia Mac. El puerto por defecto es 4310. Los archivos, la memoria y los inicios de sesión guardados se quedan en esa máquina.

Para arrancarlo hacen falta Node.js 24.21 o posterior, pnpm 10.34.5 y Docker en marcha:

```sh
git clone https://github.com/bsolutionrd/Nora.git
cd Nora
git checkout nora
corepack enable
pnpm start
```

`pnpm start` instala dependencias si cambiaron, construye la web y levanta los contenedores que ya trae el motor heredado de Nod: PostgreSQL, el espacio de trabajo y el navegador. La interfaz queda en `http://127.0.0.1:4310`.

La documentación técnica de este código está en [`docs/`](docs/README.md). Esas páginas siguen describiendo el motor de Nod.

## Clientes

Los clientes no incluyen el servidor. Se conectan al servidor que corre en la Mac.

- **Mac.** La app de escritorio se construye con `pnpm run desktop:build`.
- **Windows.** `pnpm run desktop:windows:prepare` y `pnpm run desktop:windows:build` se ejecutan en Windows x64.
- **iOS.** Cliente en [`apps/ios-client`](apps/ios-client/README.md).
- **Android.** Cliente en [`apps/android-client`](apps/android-client/README.md). El APK de depuración se genera con Gradle en ese módulo.

En el teléfono, la dirección es la IP de la Mac en la misma red local, con el puerto 4310. Esa IP no está fija en el código: se escribe en la pantalla de conexión.

## Marca

- Fondo `#0C0C0C`
- Acento `#FF7950`
- Logo `public/nora-logo.png`

## Licencia

Nora se distribuye con la [licencia Apache 2.0](LICENSE). El aviso de copyright original de n8n GmbH se conserva. Este fork lo mantiene bsolutionrd. Ver [NOTICE](NOTICE).

Para colaborar, lee [CONTRIBUTING.md](CONTRIBUTING.md). Para un problema de seguridad, lee [SECURITY.md](SECURITY.md) y no lo publiques antes de avisar.
