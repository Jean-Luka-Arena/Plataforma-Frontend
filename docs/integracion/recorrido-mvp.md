# Recorrido integrado del MVP

## Objetivo

Documentar el recorrido de negocio integrado de la **Plataforma PSA (Tribu D)**, combinando las capacidades priorizadas de **Producto (Squad 9)** e **Implementaciones (Squad 7)** en una experiencia web compartida con estética orientada a producción.

El primer corte demostrable comprende las historias `HU-10`, `HU-11`, `HU-18` y `HU-19` (Squad 9) junto con `HU-04` y `HU-05` (Squad 7), según `docs/vision/vision-tribu.md` y `docs/requisitos/historias-usuario.md`.

## Recorrido principal

| Paso | Acción de negocio | Ruta | Selector | Estado | Squad | Test |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Acceder a la portada y navegar por los módulos | `/` | `nav-catalogo` | Navegación y accesos rápidos visibles | Frontend Tribu D | `tests/e2e/estructura-front.spec.js` |
| 2 | Consultar el catálogo de productos y sus versiones vigentes (`HU-10`, `HU-11`) | `/?espacio=catalogo` | `tabla-catalogo` | Listado cargado desde `GET /api/productos` con filtros, ordenamiento y paginación | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 3 | Dar de alta un producto y una versión vigente (`HU-10`, `HU-11`) | `/?espacio=alta-catalogo` | `crear-producto`, `registrar-version` | Alta validada contra `POST /api/productos` y `POST /api/productos/{codigo}/versiones` (versiones inmutables en estado vigente) | Squad 9 (Producto) | Disponible en UI |
| 4 | Consultar, filtrar, ordenar y votar ideas en el Portal de ideas (`HU-19`) | `/?espacio=portal-ideas` | `tabla-ideas`, `votar-idea` | Listado paginado desde `GET /api/ideas` y voto con `POST /api/ideas/{codigo}/votos` usando la cuenta activa del header | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 5 | Publicar una nueva idea asociada al cliente de la cuenta activa (`HU-18`) | `/?espacio=publicar-idea` | `publicar-idea`, `user-switcher-btn` | Identificación con `GET /api/usuarios/actual` y publicación con `POST /api/ideas` | Squad 9 (Producto) | `tests/e2e/recorrido-mvp.spec.js` |
| 6 | Consultar empleados disponibles (`Squad 7`) | `/?espacio=empleados` | `tabla-empleados` | Carga automática desde `GET /api/empleados` con ordenamiento, búsqueda y paginación | Squad 7 (Implementaciones) | `tests/e2e/empleados.spec.js` |
| 7 | Registrar un proyecto de implementación (`Squad 7`) | `/?espacio=pedir-proyecto` | `crear-proyecto`, `trigger-proyecto-cliente` | Vincular cliente-versión con `POST /api/clientes-versiones` y alta contra `POST /api/proyectos`; el combobox muestra todos los clientes disponibles | Squad 7 + Squad 9 | `tests/e2e/pedir-proyecto.spec.js` |
| 8 | Consultar proyectos, gestionar tareas e imputar horas (`HU-04`, `HU-05`) | `/?espacio=proyectos`, `/?espacio=tareas`, `/?espacio=alta-tarea` | `tabla-proyectos`, `tabla-tareas`, `crear-tarea` | Consulta y alta separadas contra `/api/proyectos` y `/api/proyectos/{codigo}/tareas` | Squad 7 (Implementaciones) | `tests/e2e/proyectos.spec.js`, `tests/e2e/tareas.spec.js` |

## Trazabilidad con el frontend

### Navegación y estructura general

| Control | `data-testid` | Función |
| --- | --- | --- |
| Navegación a Inicio | `nav-inicio` | Ir a la portada |
| Navegación a Cómo funciona | `nav-recorrido` | Ir a la sección de flujo y búsqueda rápida |
| Navegación a Soluciones | `nav-soluciones` | Ir a la sección de soluciones integradas |
| Selector de usuario activo | `user-switcher-btn`, `user-popover`, `user-option-1`, `user-option-2` | Cambiar la cuenta cliente activa desde el header |
| Cambio de tema | `theme-toggle` | Alternar entre modo claro y modo oscuro |
| Acceso desde Inicio | `iniciar-recorrido` | Ir al bloque Cómo funciona |
| Exploración de soluciones | `accion-explorar` | Desplazarse a Soluciones integradas |
| Consulta rápida | `campo-accion`, `accion-continuar`, `resultado-recorrido` | Probar una consulta rápida hacia el Portal de ideas |
| Estado del sistema (footer) | `nav-diagnostico`, `pantalla-diagnostico`, `actualizar-diagnostico`, `cerrar-diagnostico` | Abrir la pantalla discreta de monitoreo de `/api/health` |

### Vistas de Squad 9 · Producto

| Vista | Ruta | Controles (`data-testid`) | Endpoints consumidos |
| --- | --- | --- | --- |
| Portal de ideas | `/?espacio=portal-ideas` | `nav-portal-ideas`, `select-producto-ideas`, `select-orden-ideas`, `toggle-direccion-ideas`, `input-buscar-ideas`, `tabla-ideas`, `ideas-body`, `votar-idea`, `idea-votada`, `ideas-anterior`, `ideas-siguiente` | `GET /api/productos`, `GET /api/ideas`, `POST /api/ideas/{codigo}/votos` |
| Publicar una idea | `/?espacio=publicar-idea` | `nav-idea`, `idea-cliente`, `select-producto-idea`, `input-idea-titulo`, `input-idea-descripcion`, `publicar-idea`, `estado-idea` | `GET /api/usuarios/actual`, `GET /api/productos`, `POST /api/ideas` |
| Catálogo de productos y versiones | `/?espacio=catalogo` | `nav-catalogo`, `select-versiones-catalogo`, `select-orden-catalogo`, `toggle-direccion-catalogo`, `input-buscar-catalogo`, `tabla-catalogo`, `catalogo-body`, `catalogo-anterior`, `catalogo-siguiente` | `GET /api/productos` |
| Dar de alta productos y versiones | `/?espacio=alta-catalogo` | `nav-alta-catalogo`, `input-producto-nombre`, `input-producto-descripcion`, `crear-producto`, `estado-alta-producto`, `select-producto-version`, `input-version-numero`, `input-version-nombre`, `input-version-fecha`, `input-version-descripcion`, `registrar-version`, `estado-alta-version` | `GET /api/productos`, `POST /api/productos`, `POST /api/productos/{codigo}/versiones` |

### Vistas de Squad 7 · Implementaciones

| Vista | Ruta | Controles (`data-testid`) | Endpoints consumidos |
| --- | --- | --- | --- |
| Empleados | `/?espacio=empleados` | `nav-empleados`, `select-orden-empleados`, `toggle-direccion-empleados`, `input-buscar-empleados`, `tabla-empleados`, `empleados-body`, `estado-empleados`, `empleados-anterior`, `empleados-siguiente` | `GET /api/empleados` |
| Pedir proyecto | `/?espacio=pedir-proyecto` | `nav-pedir-proyecto`, `input-proyecto-nombre`, `input-proyecto-producto`, `input-proyecto-version`, `trigger-proyecto-cliente`, `buscar-proyecto-cliente`, `lista-proyecto-cliente`, `input-proyecto-cliente`, `select-proyecto-tipo`, `input-proyecto-fecha-inicio`, `input-proyecto-fecha-fin`, `input-proyecto-modalidad`, `crear-proyecto`, `limpiar-proyecto`, `estado-pedir-proyecto`, `resultado-pedir-proyecto`, `proyecto-creado-codigo` | `GET /api/productos`, `GET /api/productos/{codigo}/versiones`, `GET /api/usuarios/actual`, `GET /api/productos/{codigo}/versiones/{numero}/clientes`, `POST /api/clientes-versiones`, `POST /api/proyectos` |
| Proyectos | `/?espacio=proyectos` | `nav-proyectos`, `select-estado-proyectos`, `select-orden-proyectos`, `toggle-direccion-proyectos`, `input-buscar-proyectos`, `estado-proyectos`, `editor-fechas-proyecto`, `input-editar-proyecto-inicio`, `input-editar-proyecto-fin`, `guardar-fechas-proyecto`, `cerrar-fechas-proyecto`, `tabla-proyectos`, `proyectos-body`, `proyectos-anterior`, `proyectos-siguiente` | `GET /api/proyectos`, `GET /api/productos/{codigo}/versiones/{numero}/clientes`, `PATCH /api/proyectos/{codigo}`, `DELETE /api/proyectos/{codigo}` |
| Tareas (consulta) | `/?espacio=tareas` | `nav-tareas`, `ir-crear-tarea`, `select-proyecto-tareas`, `select-estado-tareas`, `select-orden-tareas`, `toggle-direccion-tareas`, `input-buscar-tareas`, `estado-tareas`, `editor-tarea`, `select-editar-tarea-responsable`, `select-editar-tarea-estado`, `input-editar-tarea-estimado`, `input-editar-tarea-real`, `input-editar-tarea-descripcion`, `guardar-edicion-tarea`, `cerrar-edicion-tarea`, `tabla-tareas`, `tareas-body`, `tareas-anterior`, `tareas-siguiente` | `GET /api/proyectos`, `GET /api/proyectos/{codigo}`, `GET /api/proyectos/{codigo}/tareas`, `GET /api/empleados`, `PATCH /api/proyectos/{codigo}/tareas/{codigoTarea}`, `DELETE /api/proyectos/{codigo}/tareas/{codigoTarea}` |
| Crear tarea (alta) | `/?espacio=alta-tarea` | `nav-alta-tarea`, `select-proyecto-alta-tarea`, `input-tarea-nombre`, `select-tarea-responsable`, `input-tarea-fecha-inicio`, `input-tarea-tiempo-estimado`, `tarea-costo-estimado`, `input-tarea-descripcion`, `crear-tarea`, `estado-alta-tarea` | `GET /api/proyectos`, `GET /api/empleados`, `POST /api/proyectos/{codigo}/tareas` |

## Backends alcanzados

### Backend Squad 9 · Producto

- **Base URL configurada en `config.json`**: `https://productos-psa.onrender.com`
- **Contrato de referencia**: `docs/arquitectura/api-modulo.md` del repositorio `2026-2c-tpg-squad-9`.
- **Operaciones integradas**: `HU-10` (alta de producto y consulta de catálogo), `HU-11` (alta de versión vigente inmutable), `HU-18` (publicar una idea), `HU-19` (listar, buscar, ordenar y votar ideas) y vinculación de clientes con versiones (`POST /api/clientes-versiones`) para el alta de proyectos.

### Backend Squad 7 · Implementaciones

- **Base URL configurada en `config.json`**: `https://two026-2c-tpg-squad-7.onrender.com/`
- **Operaciones conectadas en UI**: consulta automática de empleados (`GET /api/empleados`), alta, edición de estado/fechas, baja y seguimiento de proyectos (`/api/proyectos`), y alta, consulta, edición, imputación de horas y baja de tareas (`/api/proyectos/{codigo}/tareas`).
- **Cobertura E2E**: consulta de empleados en `tests/e2e/recorrido-mvp.spec.js` y `tests/e2e/empleados.spec.js`; alta, consulta y cambio de estado en `tests/e2e/pedir-proyecto.spec.js`, `tests/e2e/proyectos.spec.js` y `tests/e2e/tareas.spec.js`.

Las consultas de `/api/health` se muestran en la pantalla discreta **Estado del sistema** (accesible desde el footer) como soporte operativo y no reemplazan las pruebas de negocio.

## Estados de la experiencia

| Estado | Comportamiento implementado |
| --- | --- |
| Carga | Indicador no invasivo tras 400ms y caché de sesión en catálogo, portal de ideas, proyectos y empleados |
| Vacío | Mensajes claros cuando no hay registros cargados o cuando una búsqueda no arroja coincidencias |
| Validación | Banners dinámicos que enumeran todos los campos obligatorios faltantes (`Elegí ... y completá ...`) |
| Éxito | Confirmación inmediata con datos devueltos por el backend (tarjetas de resumen, conteo de votos, recarga de tabla) |
| Error | Mensaje comprensible con el detalle devuelto por el backend, permitiendo reintentar sin perder el estado |
| Operación | Monitoreo en tiempo real en la pantalla discreta **Estado del sistema** desde el footer sin exponer diagnósticos técnicos en el header |
