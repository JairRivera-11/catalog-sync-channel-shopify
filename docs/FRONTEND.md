# Integración y modernización del frontend

Proyecto intervenido: `shopify-channel-sync 2 copia`. Fecha: 27 de octubre de 2026.

## Diagnóstico y compatibilidad

La aplicación existente es una SPA React con Vite, un servidor Express y persistencia SQLite. El estado y las solicitudes HTTP estaban concentrados en `src/App.tsx`; no había un router ni un gestor de estado adicional. Se conserva esa arquitectura y la API existente.

| Herramienta | Versión efectiva final | Decisión |
| --- | --- | --- |
| React / React DOM | 19.2.5 | Conservar |
| TypeScript | 5.8.3 | Conservar `strict: true` |
| Vite | 6.4.5 | Actualización compatible desde 6.4.2 |
| Tailwind CSS / plugin Vite | 4.2.4 | Conservar integración existente |
| Lucide React | 0.546.0 | Conservar e importar iconos individualmente |
| Node de validación | 24.22.1 | Compatible con `.nvmrc` y SQLite |

La terminal global usaba Node 26.3.0, incompatible con el servidor y con el binario instalado de `better-sqlite3`. Las validaciones se ejecutaron con Node 24; no se cambió el Node global.

Antes de la integración, TypeScript ya fallaba porque `JobManager` y las pruebas invocaban `store.selectPublications`, que no existía. Además, guardar o refrescar canales borraba la selección compartida que utiliza la API actual. Se restauró ese método mediante una transacción y se preserva la selección al reconectar a la misma tienda o refrescar canales disponibles. Cambiar destinos o perder un canal seleccionado invalida la auditoría. Se mantienen las estructuras existentes de destinos por producto, sin introducir endpoints ni migraciones nuevas.

## Integración realizada

1. Auditar estructura, lockfile, estilos, versiones, API, sesiones y pruebas.
2. Resolver el alias `@/` en TypeScript y Vite.
3. Inicializar shadcn/ui sobre Vite existente mediante su CLI oficial, con base Radix y preset `nova`.
4. Añadir individualmente los componentes utilizados y `@magicui/blur-fade` desde el registro oficial.
5. Reutilizar `cn` con las dependencias existentes `clsx` y `tailwind-merge`, retirando el paquete redundante `cn` añadido por la CLI.
6. Aplicar tokens, componentes y animaciones a la interfaz conservando los flujos y contratos actuales.
7. Compilar y verificar con pruebas unitarias, de API, de navegador y accesibilidad.

Configuración del registro: `components.json`, con `style: radix-nova`, TypeScript, CSS variables, iconos Lucide y alias locales. shadcn queda como dependencia de desarrollo; su CSS se usa al compilar. Magic UI incorpora código fuente local, sin instalar un paquete global de efectos.

### Dependencias añadidas

| Dependencia | Versión efectiva | Uso |
| --- | --- | --- |
| `motion` | 14.7.1 | Entradas discretas y progreso; API `motion/react` |
| `radix-ui` | 1.8.1 | Confirmaciones accesibles y selección de canales |
| `class-variance-authority` | 0.7.1 | Variantes de botones y badges |
| `tw-animate-css` | 1.4.0 | Estados animados de componentes del registro |
| `@fontsource-variable/geist` | 5.3.0 | Tipografía variable servida por la aplicación |
| `shadcn` | 4.23.0 | CLI y estilos del registro; desarrollo |
| `playwright` | 1.64.1 | Recorrido reproducible en navegador; desarrollo |
| `@axe-core/playwright` | 4.14.0 | Comprobaciones de accesibilidad; desarrollo |

No se instaló otra versión de Tailwind o Lucide, ni un segundo sistema de navegación o de estado.

## Archivos y componentes

| Archivos | Cambio |
| --- | --- |
| `package.json`, `package-lock.json` | Dependencias, versiones resueltas y scripts `typecheck` / `test:browser` |
| `components.json` | Configuración de shadcn/ui para el proyecto existente |
| `tsconfig.json`, `vite.config.ts` | Alias `@/` conservando plugins y restricciones de archivos |
| `index.html` | Descripción e inicialización del tema antes del primer render |
| `src/index.css` | Tokens semánticos, temas claro/oscuro, foco, tipografía y movimiento reducido; se conservan los tokens `primary-500` / `primary-600` |
| `src/main.tsx` | `MotionConfig` respetando la preferencia de movimiento reducido |
| `src/App.tsx` | Conservar sesiones, credenciales, polling, acciones y confirmaciones; delegar presentación y anunciar resultados |
| `src/lib/utils.ts` | Mantener la utilidad local `cn` y reutilizarla en componentes |
| `src/lib/db.ts` | Reparación del fallo previo de selección y conservación de destinos |
| `src/components/ui/button.tsx`, `input.tsx`, `card.tsx`, `badge.tsx`, `skeleton.tsx` | Primitivas de interfaz reutilizables del registro shadcn |
| `src/components/ui/checkbox.tsx`, `native-select.tsx`, `table.tsx`, `alert-dialog.tsx` | Selección, filtros, resultados y base accesible de confirmaciones |
| `src/components/magicui/blur-fade.tsx` | Componente oficial adaptado para movimiento reducido; solo entradas de encabezados/contenido estático |
| `src/components/layout/app-header.tsx` | Marca, tienda conectada, cierre de sesión y tema |
| `src/components/shared/notice.tsx` | Errores accesibles con entrada breve |
| `src/components/shared/confirmation-dialog.tsx` | Foco inicial en Cancelar, confinamiento, Escape, retorno de foco, estado pendiente y errores dentro del diálogo |
| `src/components/features/connection-view.tsx` | Formulario de conexión y explicación del flujo |
| `src/components/features/audit-summary.tsx` | Métricas y esqueletos de carga |
| `src/components/features/audit-results.tsx` | Tabla, estados, filtros, vacío, carga y paginación |
| `src/components/features/operations-panel.tsx` | Escanear, detener/reanudar, corregir/reintentar y reiniciar |
| `src/components/features/channels-panel.tsx` | Selección, guardado y actualización de canales |
| `tests/store.test.ts` | Tres regresiones de selección, reconexión e invalidación |
| `tests/jobs.test.ts` | Comparar conjuntos de destinos sin depender de su orden alfabético; se mantienen los mismos IDs y llamadas esperadas |
| `tests/browser-smoke.mjs` | API real, bundle de producción, SQLite en memoria y Shopify simulado |
| `README.md`, `docs/FRONTEND.md` | Uso, comandos, diagnóstico y resultados |

### Ejemplos de reutilización

```tsx
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/shared/notice';
import { BlurFade } from '@/components/magicui/blur-fade';

<Button variant="outline" onClick={refresh}>Actualizar</Button>
<label htmlFor="nombre">Nombre</label>
<Input id="nombre" value={name} onChange={event => setName(event.target.value)} />
<Notice>No se pudo guardar. Intenta nuevamente.</Notice>
<BlurFade duration={0.25} blur="2px"><h2>Resumen</h2></BlurFade>
```

`ConfirmationDialog` recibe `open`, `title`, `pending`, `error`, `onCancel` y `onConfirm`; el texto explicativo se pasa como `children`. Los componentes de `features/` reciben datos y callbacks tipados. La lógica de operaciones continúa en `App` y en los módulos originales del servidor.

## Diseño, accesibilidad y preservación

- Temas claro y oscuro con tokens compartidos para superficies, bordes, texto, foco y estados. El hover primario tiene un color explícito para conservar contraste.
- El tema oscuro sigue siendo el predeterminado. Solo la elección visual se guarda en `localStorage` bajo `channel-sync-theme`; las credenciales siguen fuera del almacenamiento del navegador.
- Diseño revisado a 1440 px de escritorio y 320, 390 y 768 px de ancho. En móvil, los controles preceden a los resultados; la tabla se desplaza dentro de su región y ofrece una indicación visible.
- Formularios con etiquetas y ayuda asociada; iconos decorativos ocultos a lectores; nombres accesibles en botones de icono; enlace para saltar al contenido.
- Estados de carga, vacío, guardado, error de producto, fallo de operación y pérdida de conexión. Los estados incluyen texto además de color.
- Confirmaciones Radix con descripción, foco y cancelación por teclado. Las acciones pendientes bloquean el cierre y los errores de API quedan visibles dentro del diálogo.
- Movimiento reducido aplicado a Motion, al componente de Magic UI y al CSS. No se animan las filas durante cada actualización del polling.
- Se conservan los endpoints, la cookie `HttpOnly`, el cierre mediante `pagehide`, el lease de sesión, el descarte del token, la revalidación de productos y la verificación de publicaciones.
- Las pruebas de navegador usan exclusivamente un gateway simulado y una base en memoria; no publican en Shopify ni abren la base de datos de la tienda.

## Validación reproducible

Con Node 24 activado:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:browser
```

Para utilizar Chrome instalado: `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`. El recorrido requiere un navegador compatible y permiso para abrir un puerto local temporal. Sus capturas y reporte se escriben en `test-results/frontend/`, que ya está excluido de Git.

Resultados ejecutados con Node 24.22.1:

| Validación | Resultado |
| --- | --- |
| `npm run typecheck` | Correcto |
| `npm run lint` | Correcto; este script es `tsc --noEmit`, no ESLint |
| `npm run build` | Correcto; Vite 6.4.5, aproximadamente 148.5 kB gzip de JavaScript y 10.1 kB gzip de CSS |
| `npm test` | 28 pruebas correctas, 0 fallos |
| `npm run test:browser` | Correcto con Chromium Headless Shell de Playwright |
| axe-core | 10 escenarios, 0 infracciones detectadas con etiquetas WCAG 2 A/AA, 2.1 AA y 2.2 AA |
| Teclado y foco | Cancelar recibe foco; Tab permanece en la confirmación; Escape cierra; se devuelve el foco al botón de origen |
| Adaptación | Sin desbordamiento horizontal de página a 320, 390, 768 y 1440 px; tabla con desplazamiento interno |
| Errores | Fallo de API visible dentro de la confirmación; error por producto y reintento explícito; desconexión/reconexión del polling |
| Credenciales | Solo el tema visual en almacenamiento local; cookie de sesión HttpOnly; tokens vacíos después de cerrar o caducar |
| `git diff --check` | Correcto |

Escenarios axe: conexión en ambos temas, auditoría vacía, resultados claros, confirmación clara, error de API dentro de la confirmación, error de producto, resultados oscuros, móvil oscuro y confirmación móvil con movimiento reducido. También se verificaron guardado de canales, escaneo sin publicaciones, corrección verificada, filtros, paginación, reinicio, `pagehide`, cierre explícito y expiración de sesión. No hubo excepciones de JavaScript en la página.

Capturas disponibles en `test-results/frontend/`: `connection-dark-desktop.png`, `connection-light-mobile.png`, `audit-light-desktop.png`, `audit-dark-desktop.png`, `audit-dark-mobile.png` y `dialog-dark-mobile.png`. El reporte estructurado de la ejecución final está en `test-results/frontend/report.json`.

En este entorno Chrome instalado no terminó de iniciar; la ejecución final pasó con Chromium Headless Shell descargado en una carpeta temporal. La base persistente `shopify_sync.db` no se abrió durante estas validaciones.

## Dependencias auditadas y límites

`npm audit fix` se ejecutó sin `--force`. Se aplicaron actualizaciones compatibles de Vite y dependencias transitivas. El último resultado conserva dos avisos transitivos existentes: `qs` (moderado, dependencias de Express/Supertest) y `esbuild` (bajo, dependencia de tsx). No se introdujeron overrides ni saltos de versión mayor para forzar su resolución.

La revisión automatizada y las pruebas de teclado no constituyen una certificación completa de WCAG. No se ha efectuado una revisión manual con lectores de pantalla ni pruebas en Safari/Firefox o dispositivos físicos. La publicación contra una tienda real requiere credenciales y una validación de integración específica.

## Recomendaciones

1. Añadir el recorrido de navegador al CI usando Node 24 y Chromium de Playwright.
2. Completar pruebas manuales con lector de pantalla y navegadores de los usuarios.
3. Revisar actualizaciones compatibles de Express/tsx para resolver los avisos transitivos restantes sin overrides innecesarios.
4. Medir el uso real antes de incorporar virtualización o separar en más chunks el panel autenticado; el bundle actual es aproximadamente 149 kB gzip de JavaScript y 10 kB gzip de CSS.

## Documentación oficial consultada

- [Tailwind CSS con Vite](https://tailwindcss.com/docs/installation/using-vite).
- [shadcn/ui en Vite existente](https://ui.shadcn.com/docs/installation/vite) y [CLI](https://ui.shadcn.com/docs/cli).
- [Magic UI: Blur Fade](https://magicui.design/docs/components/blur-fade).
- [Lucide para React](https://lucide.dev/guide/react).
- [Motion para React: instalación](https://motion.dev/docs/react-installation).
