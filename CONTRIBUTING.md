# Contribuir a Nora

Gracias por mejorar Nora. Nora es un fork en español de Nod, mantenido por [bsolutionrd](https://github.com/bsolutionrd/Nora). La guía técnica de este código está en [`docs/`](docs/src/content/docs/contribute/index.mdx). Esta página tiene lo esencial del fork.

Quien participe sigue el [código de conducta](CODE_OF_CONDUCT.md).

## Formas de ayudar

- **Crear un conector de app.** Sigue [Creating your own connectors](docs/src/content/docs/contribute/apps/index.md): formatos MCP, API HTTP y CLI, la skill de construcción, las pruebas exigidas y el proceso de aprobación.
- **Mejorar la documentación.** Sigue [Write docs](docs/src/content/docs/contribute/write-docs.mdx). El sitio de documentación se puede previsualizar y construir sin arrancar Nora.
- **Reportar un fallo** en <https://github.com/bsolutionrd/Nora/issues>.
- **Hacer una pregunta o proponer una idea** en un issue del mismo repositorio: <https://github.com/bsolutionrd/Nora/issues>.
- **Reportar una vulnerabilidad** en privado, como dice la [política de seguridad](SECURITY.md). Nunca en un issue público.
- **Enviar un pull request** a la rama `nora` de <https://github.com/bsolutionrd/Nora>. Una contribución que solo añade una app y usa el perfil soportado sigue la guía de apps. Para otro trabajo más grande que un arreglo pequeño, abre antes un issue.

## Cambios solo de documentación

Para un cambio solo de documentación no hace falta instalar ni arrancar Nora, ni Docker, ni conectar un modelo. Hacen falta Node.js 24.21.0 o posterior y pnpm 10.34.5. Desde la raíz del repositorio:

```sh
pnpm --dir docs install --frozen-lockfile
pnpm --dir docs dev
```

Abre `http://localhost:4321/docs/` para ver los cambios. Antes de abrir un pull request, construye el sitio y revisa sus enlaces internos:

```sh
pnpm --dir docs build
```

El estilo de las páginas está en [Write docs](docs/src/content/docs/contribute/write-docs.mdx).

## Preparar y comprobar

Para cambios de la aplicación, sigue [Install from source](docs/src/content/docs/get-started/install-from-source.mdx) y arranca Nora con recarga automática:

```sh
pnpm run dev
```

Usa tu propia clave de modelo y tus propias cuentas. Ejecuta las comprobaciones que correspondan a los archivos y al comportamiento que cambias. Los cambios de documentación y de medios necesitan formato, enlaces y revisión visual, sin pruebas ni builds de la aplicación. Construye el sitio de documentación cuando cambien sus páginas, su configuración o su código.

En cambios de la aplicación, empieza por pruebas acotadas. Amplía las comprobaciones solo cuando haga falta verificar el comportamiento afectado. Ver [Checks and tests](docs/src/content/docs/contribute/checks-and-tests.md).

## Pull requests

- Usa un título de [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), por ejemplo `fix(backend): handle a missing session`.
- Cada pull request trata un solo cambio, completa la plantilla y explica por qué y cómo se probó.
- Si la persona que usa Nora puede ver la función, añade un [feature video](docs/src/content/docs/contribute/feature-videos.md) corto.
- Señala los cambios en aprobaciones, la comprobación de confianza, la Bóveda, el inicio de sesión, el sandbox o el aislamiento del dueño.
- Deja claves, credenciales y contenido privado fuera del código, las pruebas, los registros y las capturas.
- Actualiza la documentación en [`docs/`](docs/README.md) cuando cambie la instalación o el comportamiento.

Cada cambio lo revisa quien mantiene el fork. El detalle de revisión, fusión y publicación del motor está en [Pull requests](docs/src/content/docs/contribute/pull-requests.md).

## Licencia

Nora se distribuye bajo la [licencia Apache 2.0](LICENSE). El copyright original de n8n GmbH se conserva. Las contribuciones que envíes quedan bajo los mismos términos, como describe la sección 5 de la licencia.
