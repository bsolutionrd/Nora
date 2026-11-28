# Política de seguridad de Nora

Nora es un fork en español de Nod, mantenido por [bsolutionrd](https://github.com/bsolutionrd/Nora). Guarda inicios de sesión, claves de modelo y cuentas conectadas, y actúa en nombre de quien lo usa. Los reportes sobre este fork se toman en serio.

## Reportar una vulnerabilidad

No abras un issue público, una discusión ni un pull request para una vulnerabilidad. No publiques los detalles, una prueba de concepto ni un aviso antes de que quienes mantienen Nora hayan respondido.

Repórtala en privado por el [aviso de seguridad de GitHub](https://github.com/bsolutionrd/Nora/security/advisories/new) del repositorio bsolutionrd/Nora. Solo quienes mantienen Nora y tú ven el reporte.

Incluye:

- la versión de Nora (en la app de escritorio: **Acerca de** en el menú de la app; en el código: `git rev-parse --short HEAD`) y cómo la ejecutas (app de escritorio, `pnpm start` o `pnpm run dev`);
- la parte afectada, por ejemplo las aprobaciones, la Bóveda, el sandbox, el navegador, un canal o el actualizador de escritorio;
- los pasos para reproducirlo, el impacto que observaste y qué necesita quien ataca;
- una prueba de concepto con datos sintéticos y cuentas que sean tuyas.

No envíes contraseñas reales, claves de API, tokens, conversaciones privadas ni datos de otras personas. Descríbelos.

## Qué esperar

- El objetivo es confirmar la recepción en 3 días hábiles.
- El objetivo es dar una primera valoración, incluida si se considera una vulnerabilidad, en 10 días hábiles.
- Se te informa mientras se trabaja en una corrección y cuando esa corrección queda publicada.
- Las vulnerabilidades confirmadas se publican como aviso de seguridad de GitHub y se te acredita, salvo que pidas no aparecer.

Mantén los detalles en privado hasta que salga una corrección, o durante 90 días desde tu reporte si eso ocurre antes. Si la corrección necesita más tiempo, se explica el motivo y se acuerda una fecha contigo.

## Versiones cubiertas

Nora es un fork en desarrollo. Las correcciones entran en la rama `nora` de <https://github.com/bsolutionrd/Nora>.

| Versión                                      | Cubierta |
| -------------------------------------------- | -------- |
| Punta actual de la rama `nora`               | Sí       |
| Commits anteriores de Nora y paquetes viejos | No       |

## Alcance

Reporta lo que rompa los límites descritos en [Cómo protege Nora los datos](#cómo-protege-nora-los-datos), por ejemplo:

- saltarse una comprobación del servidor que debía detener o retener una acción, como una aprobación, un turno de solo lectura o una comprobación de dueño;
- llegar a la máquina anfitriona, a las claves del proveedor o a otro sandbox desde el espacio de trabajo o el navegador;
- leer inicios de sesión guardados, tarjetas, claves de modelo o datos de otra persona dueña sin acceso;
- hacer que Nora ejecute una acción que el servidor debía retener para confirmación, colocando contenido delante, como una página web, un correo o un archivo;
- llegar al servidor local de Nora sin su clave de acceso o su token de arranque;
- hacer que la app de escritorio instale una actualización sin firmar o que no sea la publicación prevista;
- secretos que aparecen en registros, en la salida de una herramienta, en reportes de diagnóstico o en analítica.

Queda fuera de alcance:

- vulnerabilidades en proveedores de modelos, Composio, Telegram, WhatsApp o los sitios que Nora visita; repórtalas a quienes los mantienen;
- ataques que necesitan un ordenador ya comprometido, o acceso de administrador a ese ordenador;
- un servidor local que su dueño expuso a una red, en contra de la [guía de instalación](docs/src/content/docs/get-started/install-from-source.mdx);
- denegación de servicio contra tu propia instalación por agotamiento de recursos;
- ingeniería social, phishing y ataques físicos;
- falta de endurecimiento, como una cabecera o una cadena de versión, sin un impacto demostrado;
- una dependencia vulnerable sin un camino que funcione a través de Nora. Repórtala aguas arriba y avisa aquí si Nora es explotable.

Si no está claro si algo entra en el alcance, repórtalo en privado de todas formas.

Un fallo que solo existe en el Nod original, y no en este fork, corresponde a <https://github.com/n8n-io/nod>. Un fallo de este fork se reporta a bsolutionrd/Nora.

## Reglas de investigación

Prueba solo instalaciones y cuentas que sean tuyas. Usa datos sintéticos. No accedas ni cambies datos de otras personas, no envíes mensajes a destinatarios reales y no degrades servicios que corran otras personas. Para y reporta en cuanto hayas mostrado el problema.

## Cómo protege Nora los datos

Nora usa un modelo de lenguaje. El contenido externo puede influir en sus decisiones. El servidor limita lo que el modelo puede hacer. Esos límites no garantizan que cada decisión sea correcta. Si un problema puede poner en riesgo a quien usa Nora, repórtalo en privado y no lo publiques antes de avisar.

El [modelo de seguridad](docs/src/content/docs/trust/security-model.md) define los límites actuales. [Trust and Vault](docs/src/content/docs/trust/index.mdx) explica los permisos y los datos guardados. [Payments](docs/src/content/docs/trust/payments.mdx) explica el uso de tarjetas y sus límites. [Architecture](docs/src/content/docs/how-it-works/architecture.mdx) describe el sistema.

[AGENTS.md](AGENTS.md#safety-invariants) lista las reglas para los cambios de implementación.
