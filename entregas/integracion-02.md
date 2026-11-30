# Integración 02 - MVP desplegado y demo

## Entrega y alcance

Esta entrega consolida el MVP integrado de la Plataforma PSA — Gestión Operativa y de Productos de la Tribu D: un único frontend compartido que conecta los módulos de los Squads 7 y 9 con los backends públicos declarados en `config.json`.

La URL pública del frontend desplegado es [https://psa-web.onrender.com](https://psa-web.onrender.com), declarada en `config.json` junto a las bases URL (`https://two026-2c-tpg-squad-7.onrender.com/` y `https://productos-psa.onrender.com`) y las rutas `/api/health`, `/docs` y `/v3/api-docs` de ambos backends.

El alcance funcional de la demo comprende recorrer y dar de alta productos y versiones vigentes en el catálogo, consultar, publicar y votar ideas en el portal cambiando la cuenta cliente activa, consultar y filtrar empleados disponibles, crear un proyecto vinculando previamente cliente y versión, gestionar el ciclo de vida completo de proyectos (`nuevo`, `en proceso`, `bloqueado`, `finalizado` y `cancelado`, incluyendo edición y limpieza de fechas) y administrar tareas (alta con descripción obligatoria y validación de fechas, edición de planificación/responsable, imputación de horas reales, cálculo de horas/costos acumulados y baja lógica), según [`docs/integracion/recorrido-mvp.md`](../docs/integracion/recorrido-mvp.md) y [`docs/arquitectura/api-integracion.md`](../docs/arquitectura/api-integracion.md).

## Artefactos consolidados

- Frontend compartido de la tribu: [index.html](../index.html), [styles.css](../styles.css), [app.js](../app.js) y [config.json](../config.json).
- Recurso visual usado por la interfaz: [assets/logo_psa_compact.svg](../assets/logo_psa_compact.svg).
- Documentación de integración consolidada: [recorrido-mvp.md](../docs/integracion/recorrido-mvp.md), [api-integracion.md](../docs/arquitectura/api-integracion.md), [c4-contenedores.md](../docs/arquitectura/c4-contenedores.md) y [guia-tribu.md](../docs/operacion/guia-tribu.md).
- Diagnóstico de disponibilidad: [scripts/smoke-mvp.sh](../scripts/smoke-mvp.sh) y [scripts/smoke_mvp.py](../scripts/smoke_mvp.py).
- Prueba E2E del recorrido vivo contra el entorno desplegado: [tests/e2e/recorrido-mvp.spec.js](../tests/e2e/recorrido-mvp.spec.js), con [playwright.config.js](../playwright.config.js) para apuntarla mediante `TRIBU_FRONTEND_URL`.
- Pruebas E2E complementarias de estructura y acciones de la demo: [estructura-front.spec.js](../tests/e2e/estructura-front.spec.js), [empleados.spec.js](../tests/e2e/empleados.spec.js), [pedir-proyecto.spec.js](../tests/e2e/pedir-proyecto.spec.js), [proyectos.spec.js](../tests/e2e/proyectos.spec.js) y [tareas.spec.js](../tests/e2e/tareas.spec.js), ejecutables con `npm run test:e2e:estructura` y `npm run test:e2e:squad7`.

## Cambios principales

- El frontend quedó conectado a los dos backends de `config.json` (Squad 7 y Squad 9) y expone el selector global de cuenta activa en el header, la pantalla discreta de **Estado del sistema** en el footer y la separación entre vistas de consulta y alta (`e51d419`).
- En **Pedir proyecto** se integró la vinculación previa cliente-versión (`POST /api/clientes-versiones`) antes de registrar el proyecto (`POST /api/proyectos`), se resolvió la visualización y búsqueda por razón social del cliente y se amplió el timeout de operaciones (`TIMEOUT_OPERACIONES_MS = 20000`) contemplando la comunicación entre backends (`94fd4a4`, `3a9457f`, `8c35874`, `740a306`).
- Se completó el ciclo de vida en las vistas de **Proyectos** (iniciar, bloquear, reanudar, finalizar, editar/limpiar fechas y cancelar) y **Tareas** (descripción obligatoria, preservación de `tiempoReal` nulo frente a `0`, bloqueo de completitud sin horas según `RN-04`, restricción de actividad en proyectos no activos según `RN-03`, edición inline de responsable/estimación/descripción, KPI de `horasEstimadas` y cancelación de tareas) (`dff9458`, `1b23353`).
- Se incorporaron filtros, ordenamiento, paginación y caché de sesión en catálogo, portal de ideas, proyectos y empleados, junto con las specs E2E `@mvp` y `@empleados|@pedir-proyecto|@proyectos|@tareas` y la consolidación de contratos, arquitectura C4 y guía operativa (`9794ddd`, `f129ed9`, `53d350f`, `86b8b93`).

## Decisiones tomadas

- `config.json` es la única fuente de las URLs públicas del frontend y de los backends, manteniendo el frontend en HTML/CSS/JS sin framework fijo y compartido por ambos squads.
- La verificación de integración viva (`@mvp` en [recorrido-mvp.spec.js](../tests/e2e/recorrido-mvp.spec.js)) ejecuta consultas reales no destructivas contra ambos backends desplegados (catálogo, portal de ideas, resolución de cliente por cuenta activa y nómina de empleados) para comprobar conectividad extremo a extremo y ausencia de errores de CORS en CI sin contaminar la base compartida; `/api/health` queda como diagnóstico operativo en el footer (`docs/integracion/recorrido-mvp.md:71`).
- Las 11 pruebas de `npm run test:e2e:squad7` usan interceptación determinística de red (`page.route`) sobre el frontend para verificar altas, validaciones, ciclo de vida de proyectos y tareas, imputación de horas y reintento ante errores sin depender del estado mutable de la base publicada.
- El smoke comprueba controles estables `data-testid="nav-inicio"` e `iniciar-recorrido` además de health y cabeceras CORS, alineándose con `check_iteration_outputs.py:73-75` y `estructura-front.spec.js:10-13`.

## Evidencia de despliegue o ejecucion demostrable

- `python3 scripts/smoke_mvp.py` → `Diagnóstico de disponibilidad: OK`: disponibilidad HTTP 200 del frontend y health/CORS de los dos backends configurados.
- `npm run test:e2e:mvp` (`TRIBU_FRONTEND_URL=https://psa-web.onrender.com`) → `1 passed`: recorrido `@mvp` en vivo alcanzando catálogo, portal de ideas y resolución de usuario/cliente (Squad 9) más nómina de empleados (Squad 7) sin errores de página ni de CORS.
- `npm run test:e2e:squad7` → `11 passed`: cobertura funcional de empleados (2), pedir proyecto (2), ciclo de vida y filtros de proyectos (3) y alta/imputación/edición/baja de tareas (4).

## Riesgos y pendientes

- La demo depende de que los backends públicos de los Squads 7 y 9 en Render estén despiertos y respondan dentro de la ventana de timeout; ante demoras por *cold start* o errores, las vistas muestran un mensaje comprensible y permiten reintentar (cobertura en `empleados.spec.js` y `pedir-proyecto.spec.js`).
- El smoke valida `Access-Control-Allow-Origin` contra `frontendUrl` (`scripts/smoke_mvp.py:90-92`): cambiar el dominio del deploy exige actualizar simultáneamente `config.json` y los orígenes CORS permitidos en ambos backends (además de mantener habilitada la semilla de empleados en el despliegue de Squad 7).

## Proximos pasos

- Repetir `python3 scripts/smoke_mvp.py`, `npm run test:e2e:mvp` y `npm run test:e2e:squad7` después de cada deploy del frontend o de los backends y actualizar la evidencia de esta entrega si cambian las versiones desplegadas.
- Mantener sincronizados con los Squads 7 y 9 los contratos documentados en `docs/arquitectura/api-integracion.md` y `docs/integracion/recorrido-mvp.md`.
- Preparar el guion final de la demo en vivo siguiendo el orden integrado: catálogo e ideas (Squad 9) → empleados y alta de proyecto vinculando cliente-versión (Squad 9 + Squad 7) → seguimiento de proyecto, tareas e imputación de horas (Squad 7).
