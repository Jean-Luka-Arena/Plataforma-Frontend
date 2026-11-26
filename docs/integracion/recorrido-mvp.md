# Recorrido integrado del MVP

## Objetivo

Documentar el recorrido de negocio integrado de la **Plataforma PSA (Tribu D)**, combinando las capacidades priorizadas de **Producto (Squad 9)** e **Implementaciones (Squad 7)** en una experiencia web compartida.

El primer corte demostrable comprende las historias `HU-10`, `HU-11`, `HU-18` y `HU-19` (Squad 9) junto con `HU-04` y `HU-05` (Squad 7), según `docs/vision/vision-tribu.md` y `docs/requisitos/historias-usuario.md`.

## Recorrido principal

| Paso | Acción de negocio | Ruta | Selector | Estado | Squad | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Acceder a la portada integrada y navegar por los módulos | `/` | `nav-catalogo` | Navegación y accesos rápidos visibles | Frontend Tribu D | `tests/e2e/estructura-front.spec.js` |
| 2 | Consultar el catálogo de productos y sus versiones vigentes (`HU-10`, `HU-11`) | `/?espacio=catalogo` | `tabla-catalogo` | Listado cargado desde `GET /api/productos` con filtros, ordenamiento y paginación | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 3 | Dar de alta un producto y una versión vigente (`HU-10`, `HU-11`) | `/?espacio=alta-catalogo` | `crear-producto`, `registrar-version` | Alta validada contra `POST /api/productos` y `POST /api/productos/{codigo}/versiones` | Squad 9 (Producto) | Disponible en UI |
| 4 | Consultar, filtrar, ordenar y votar ideas en el Portal de ideas (`HU-19`) | `/?espacio=portal-ideas` | `tabla-ideas`, `votar-idea` | Listado paginado desde `GET /api/ideas` y voto con `POST /api/ideas/{codigo}/votos` | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 5 | Publicar una nueva idea asociada al cliente del usuario (`HU-18`) | `/?espacio=publicar-idea` | `publicar-idea` | Identificación con `GET /api/usuarios/actual` y publicación con `POST /api/ideas` | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 6 | Consultar empleados disponibles (`Squad 7`) | `/?espacio=empleados` | `cargar-empleados` | Listado desde `GET /api/empleados` con ordenamiento, búsqueda y paginación | Squad 7 (Implementaciones) | `tests/e2e/empleados.spec.js` |
| 7 | Registrar un proyecto de implementación (`Squad 7`) | `/?espacio=pedir-proyecto` | `crear-proyecto` | Alta contra `POST /api/proyectos` con resumen de confirmación | Squad 7 (Implementaciones) | `tests/e2e/pedir-proyecto.spec.js` |
| 8 | Imputar horas y consultar horas y costos de un proyecto (`HU-04`, `HU-05`) | `/?espacio=tareas`, `/?espacio=proyectos` | `espacio-tareas`, `espacio-proyectos` | Pendiente de integración por Squad 7 | Squad 7 (Implementaciones) | Pendiente (Squad 7) |

## Trazabilidad con el frontend

### Navegación y estructura general

| Control | `data-testid` | Función |
| --- | --- | --- |
| Navegación a Inicio | `nav-inicio` | Ir a la portada |
| Navegación a Recorrido | `nav-recorrido` | Ir a la sección Recorrido |
| Navegación a Historias | `nav-historias` | Ir a Historias priorizadas |
| Consultar estado | `nav-diagnostico` | Abrir el popover de diagnóstico de backends |
| Actualizar diagnóstico | `actualizar-diagnostico` | Forzar consulta de `/api/health` |
| Cambio de tema | `theme-toggle` | Alternar entre modo claro y modo oscuro |
| Acceso desde Inicio | `iniciar-recorrido` | Ir al recorrido integrado |
| Exploración de historias | `accion-explorar` | Desplazarse a Historias priorizadas |
| Consulta rápida | `campo-accion`, `accion-continuar`, `resultado-recorrido` | Probar una consulta rápida hacia el Portal de ideas |

### Vistas de Squad 9 · Producto

| Vista | Ruta | Controles (`data-testid`) | Endpoints consumidos |
| --- | --- | --- | --- |
| Portal de ideas | `/?espacio=portal-ideas` | `nav-portal-ideas`, `select-usuario-ideas`, `select-producto-ideas`, `select-orden-ideas`, `toggle-direccion-ideas`, `input-buscar-ideas`, `buscar-ideas`, `tabla-ideas`, `ideas-body`, `votar-idea`, `idea-votada`, `ideas-anterior`, `ideas-siguiente` | `GET /api/productos`, `GET /api/ideas`, `POST /api/ideas/{codigo}/votos` |
| Publicar una idea | `/?espacio=publicar-idea` | `nav-idea`, `select-usuario-idea`, `idea-cliente`, `select-producto-idea`, `input-idea-titulo`, `input-idea-descripcion`, `publicar-idea`, `estado-idea` | `GET /api/usuarios/actual`, `GET /api/productos`, `POST /api/ideas` |
| Catálogo de productos y versiones | `/?espacio=catalogo` | `nav-catalogo`, `select-versiones-catalogo`, `select-orden-catalogo`, `toggle-direccion-catalogo`, `input-buscar-catalogo`, `buscar-catalogo`, `tabla-catalogo`, `catalogo-body`, `catalogo-anterior`, `catalogo-siguiente` | `GET /api/productos` |
| Dar de alta productos y versiones | `/?espacio=alta-catalogo` | `nav-alta-catalogo`, `input-producto-nombre`, `input-producto-descripcion`, `crear-producto`, `estado-alta-producto`, `select-producto-version`, `input-version-numero`, `input-version-nombre`, `input-version-fecha`, `input-version-descripcion`, `registrar-version`, `estado-alta-version` | `GET /api/productos`, `POST /api/productos`, `POST /api/productos/{codigo}/versiones` |

### Vistas de Squad 7 · Implementaciones

| Vista | Ruta | Controles (`data-testid`) | Endpoints consumidos |
| --- | --- | --- | --- |
| Empleados | `/?espacio=empleados` | `nav-empleados`, `cargar-empleados`, `select-orden-empleados`, `toggle-direccion-empleados`, `input-buscar-empleados`, `buscar-empleados`, `tabla-empleados`, `empleados-body`, `estado-empleados`, `empleados-anterior`, `empleados-siguiente` | `GET /api/empleados` |
| Pedir proyecto | `/?espacio=pedir-proyecto` | `nav-pedir-proyecto`, `input-proyecto-nombre`, `input-proyecto-cliente`, `input-proyecto-producto`, `input-proyecto-version`, `select-proyecto-tipo`, `input-proyecto-fecha-inicio`, `input-proyecto-fecha-fin`, `input-proyecto-modalidad`, `crear-proyecto`, `limpiar-proyecto`, `estado-pedir-proyecto`, `resultado-pedir-proyecto`, `proyecto-creado-codigo` | `POST /api/proyectos` |
| Proyectos y Tareas | `/?espacio=proyectos`, `/?espacio=tareas` | `nav-proyectos`, `espacio-proyectos`, `nav-tareas`, `espacio-tareas` | Pendiente de integración por Squad 7 (`HU-04`, `HU-05`) |

## Backends alcanzados

### Backend Squad 9 · Producto

- **Base URL configurada en `config.json`**: `https://productos-psa.onrender.com`
- **Contrato de referencia**: `docs/arquitectura/api-modulo.md` del repositorio `2026-2c-tpg-squad-9`.
- **Operaciones integradas**: `HU-10` (alta de producto y consulta de catálogo), `HU-11` (alta de versión vigente), `HU-18` (publicar una idea) y `HU-19` (listar, buscar, ordenar y votar ideas).

### Backend Squad 7 · Implementaciones

- **Base URL configurada en `config.json`**: `https://two026-2c-tpg-squad-7.onrender.com/`
- **Operaciones conectadas en UI**: consulta de empleados (`GET /api/empleados`) y alta de proyecto (`POST /api/proyectos`).
- **Pendiente de completar por Squad 7**: incorporación de sus pasos en `tests/e2e/recorrido-mvp.spec.js` e integración de `HU-04` (imputación de horas) y `HU-05` (resumen de horas y costos).

Las consultas de `/api/health` se muestran en el popover **Consultar estado** como soporte operativo y no reemplazan las pruebas de negocio.

## Estados de la experiencia

| Estado | Comportamiento implementado |
| --- | --- |
| Carga | Indicador no invasivo en el botón de acción o atenuación suave de la tabla; caché de sesión en catálogo, portal de ideas y diagnóstico |
| Vacío | Mensajes claros cuando no hay resultados o módulos en preparación (*Proyectos*, *Tareas*) |
| Validación | Banners dinámicos que enumeran todos los campos obligatorios faltantes (`Elegí ... y completá ...`) |
| Éxito | Confirmación inmediata con datos devueltos por el backend (tarjetas de resumen, conteo de votos, recarga de tabla) |
| Error | Mensaje comprensible con el detalle devuelto por el backend, permitiendo reintentar sin perder el estado |
| Degradación | El semáforo del header (verde / amarillo / rojo) y el popover de diagnóstico informan si un backend está caído sin bloquear el resto de la interfaz |
