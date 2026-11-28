# Integración 02 - MVP desplegado y demo

## Entrega y alcance

Esta entrega consolida el MVP integrado de la Plataforma PSA — Gestión Operativa y de Productos de la Tribu D: un único frontend compartido que conecta los módulos de los Squads 7 y 9 con los backends declarados en `config.json`.

La URL pública del frontend desplegado es [https://psa-web.onrender.com](https://psa-web.onrender.com), declarada en `config.json` junto a las bases URL y las rutas `/api/health` de ambos backends.

El alcance de la demo comprende crear un proyecto vinculando cliente y versión, consultar, filtrar y ordenar proyectos y tareas, cambiar estados, imputar horas, filtrar empleados y recorrer el catálogo y el portal de ideas (publicar y votar), según [`docs/integracion/recorrido-mvp.md`](../docs/integracion/recorrido-mvp.md).

## Artefactos consolidados

- Frontend de la tribu: [index.html](../index.html), [styles.css](../styles.css), [app.js](../app.js) y [config.json](../config.json).
- Recurso visual usado por la interfaz: [assets/logo_psa_compact.svg](../assets/logo_psa_compact.svg).
- [Recorrido integrado del MVP](../docs/integracion/recorrido-mvp.md).
- Prueba E2E del recorrido: [tests/e2e/recorrido-mvp.spec.js](../tests/e2e/recorrido-mvp.spec.js), con [playwright.config.js](../playwright.config.js) para apuntarla al frontend desplegado mediante `TRIBU_FRONTEND_URL`.
- Pruebas E2E complementarias de las acciones de la demo: [estructura-front.spec.js](../tests/e2e/estructura-front.spec.js), [empleados.spec.js](../tests/e2e/empleados.spec.js), [pedir-proyecto.spec.js](../tests/e2e/pedir-proyecto.spec.js), [proyectos.spec.js](../tests/e2e/proyectos.spec.js) y [tareas.spec.js](../tests/e2e/tareas.spec.js), ejecutables con `npm run test:e2e:squad7`.
- Evidencia de despliegue: ejecución real del 28/11/2026 con `TRIBU_FRONTEND_URL=https://psa-web.onrender.com` — `npm run test:e2e:mvp` → `1 passed (9.1s)`; `npm run test:e2e:squad7` → `11 passed (29.2s)`; `python3 scripts/smoke_mvp.py` → `Diagnóstico de disponibilidad: OK`.

## Cambios principales

- El frontend quedó conectado a los dos backends de `config.json` (Squad 7 y Squad 9) y expone el selector global de cliente activo, la pantalla discreta de health en el footer y la separación entre vistas de consulta y alta (commit `e51d419`).
- La vista "Pedir proyecto" vincula cliente-versión antes de registrar el proyecto y muestra la razón social del cliente; se corrigió la descripción obligatoria y los textos de la interfaz (commits `94fd4a4`, `3a9457f`, `dff9458`, `1b23353`).
- Se incorporaron filtros, ordenamiento, paginación y caché de sesión en catálogo, portal de ideas, proyectos y empleados, con estados de carga, vacío, validación, éxito y error (`9794ddd`; detalle en `docs/integracion/recorrido-mvp.md`).
- Se agregaron las specs E2E del recorrido `@mvp` y de empleados, pedir-proyecto, proyectos y tareas (`f129ed9` y commits posteriores), ejecutables contra `TRIBU_FRONTEND_URL`.

## Decisiones tomadas

- `config.json` es la única fuente de las URLs públicas del frontend y de los backends, con `frontendUrl` apuntando al deploy verificado.
- El frontend sigue siendo HTML/CSS/JS sin framework fijo y compartido por ambos squads; la configuración y las rutas de health se centralizan en `config.json`.
- La verificación de negocio se apoya en E2E contra el deploy; `/api/health` queda como diagnóstico operativo en el footer y no reemplaza al recorrido (`docs/integracion/recorrido-mvp.md:71`).
- El smoke comprueba controles estables `data-testid="nav-inicio"` e `iniciar-recorrido` en lugar de textos de presentación, alineándose con `check_iteration_outputs.py:73-75` y `estructura-front.spec.js:10-13`.

## Evidencia de despliegue o ejecucion demostrable

- `python3 scripts/smoke_mvp.py` → `Diagnóstico de disponibilidad: OK`: frontend y health/CORS de los dos backends configurados.
- `npm run test:e2e:mvp` → `1 passed (9.1s)`: recorrido `@mvp` por catálogo, portal de ideas, empleados y proyectos/tareas.
- `npm run test:e2e:squad7` → `11 passed (29.2s)`: empleados (2), pedir proyecto (2), proyectos (3) y tareas (4).
- Las tres ejecuciones usaron `TRIBU_FRONTEND_URL=https://psa-web.onrender.com` el 28/11/2026.

## Riesgos y pendientes

- La demo depende de que los backends públicos de los Squads 7 y 9 respondan; ante fallos las vistas muestran un mensaje comprensible y permiten reintentar (cobertura en `empleados.spec.js` y `pedir-proyecto.spec.js`).
- El smoke valida `Access-Control-Allow-Origin` contra `frontendUrl` (`scripts/smoke_mvp.py:90-92`): cambiar el dominio del deploy exige revisar CORS en ambos backends.
- Los E2E crean y modifican datos reales (proyectos, tareas, horas y votos) y esperan códigos concretos como `IMP-001`/`TAR-001`; repetirlos depende del estado de la base desplegada.
- `docs/arquitectura/c4-contenedores.md:48-49` y `docs/operacion/guia-tribu.md:77-86` todavía describen URLs y CORS como pendientes; quedaron desactualizados frente a esta entrega.

## Proximos pasos

- Repetir smoke y E2E después de cada deploy del frontend o de los backends y actualizar la evidencia de esta entrega.
- Alinear `docs/arquitectura/c4-contenedores.md:48-49` y `docs/operacion/guia-tribu.md:77-86` con las URLs y el CORS ya verificados.
- Confirmar con los Squads 7 y 9 la estabilidad de los contratos usados por el recorrido, en especial la vinculación cliente-versión y los votos del portal de ideas.
- Preparar el guion de la demo siguiendo el orden verificado: catálogo e ideas → empleados → proyecto → tareas.
