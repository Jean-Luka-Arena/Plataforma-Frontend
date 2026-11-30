# API de integración de la Tribu D

## 1. Alcance del API

Este documento define el contrato de integración entre el frontend compartido de la Plataforma PSA y los backends de los Squads 7 y 9.

La integración utiliza HTTP/REST y JSON. En el entorno publicado, el frontend y los backends usan HTTPS, y ambos backends permiten por CORS las solicitudes desde el origen del frontend.

Los contratos de este documento se contrastaron el 29/11/2026 con la especificación OpenAPI publicada por cada backend y con las llamadas que realiza el frontend.

## 2. Squads participantes

| Squad | Módulo | Responsabilidad |
|---|---|---|
| Squad 7 | Gestión Operativa de Proyectos e Implementaciones | Proyectos, asignaciones, imputación de horas, tareas de implementación y reportes por producto. |
| Squad 9 | Productos | Catálogo de productos, versiones, clientes por versión y portal de ideas. |

Los backends permanecen en sus respectivos repositorios. El frontend de la Tribu D es la interfaz compartida del producto.

## 3. Endpoints de infraestructura

| Método | Ruta | Propósito | Estado (29/11/2026) |
|---|---|---|---|
| GET | `/api/health` | Consultar la disponibilidad de un backend. | Ambos backends responden `200` con `status` igual a `ok`. |
| GET | `/docs` | Consultar la documentación interactiva del backend. | En ambos backends redirige a `/swagger-ui.html`. |
| GET | `/v3/api-docs` | Obtener la especificación OpenAPI. | Publicada por ambos backends. |
| GET | `/config.json` | Obtener la configuración del frontend servido desde la raíz. | El frontend publicado entrega la misma configuración que `config.json` de este repositorio. |

La ruta de configuración se solicita normalmente como `/config.json` desde la raíz del frontend.

El endpoint de salud se utiliza exclusivamente para diagnóstico. Una respuesta satisfactoria de salud no demuestra que las operaciones de negocio funcionen.

## 4. Recorrido de negocio del MVP

El primer corte demostrable de la Plataforma PSA comprende las historias HU-04, HU-05, HU-10, HU-11, HU-18 y HU-19, según `docs/vision/vision-tribu.md` y `docs/requisitos/historias-usuario.md`.

Las operaciones previstas son:

1. Un empleado asignado imputa las horas trabajadas en un proyecto (HU-04, Squad 7).
2. El Gerente de Operaciones consulta el resumen de horas y costos de un proyecto (HU-05, Squad 7).
3. El Gerente de Productos registra un producto en el catálogo (HU-10, Squad 9).
4. El Gerente de Productos registra una versión asociada al producto (HU-11, Squad 9).
5. Un cliente publica una idea de funcionalidad (HU-18, Squad 9).
6. Un usuario de un cliente vota una idea publicada (HU-19, Squad 9).

Estas operaciones representan las capacidades priorizadas, no una secuencia técnica obligatoria ni una única transacción. El frontend deberá ofrecer una experiencia integrada y mostrar los resultados o errores de forma comprensible.

### Contratos de negocio

| Historia | Operación | Squad responsable | Método y ruta | Datos de la solicitud | Datos de la respuesta |
|---|---|---|---|---|---|
| HU-04 | Imputar horas en un proyecto | Squad 7 | `PATCH /api/proyectos/{codigoProyecto}/tareas/{codigoTarea}` | Cuerpo con `tiempoReal`; el frontend también envía `estado` | Tarea actualizada, con `tiempoReal` |
| HU-05 | Consultar horas y costos de un proyecto | Squad 7 | `GET /api/proyectos/{codigo}` | Código del proyecto en la ruta | Proyecto con `horasEstimadas`, `horasAcumuladas`, `costoAcumulado` y `tareas` |
| HU-10 | Registrar un producto | Squad 9 | `POST /api/productos` | Cuerpo con `nombre` y `descripcion` | `201` con el producto creado |
| HU-11 | Registrar una versión de producto | Squad 9 | `POST /api/productos/{codigo}/versiones` | Cuerpo con `numero`, `nombre`, `descripcion` y `fechaRelease` (opcional) | `201` con la versión creada |
| HU-18 | Publicar una idea | Squad 9 | `POST /api/ideas` | Encabezado `X-Usuario-Codigo`; cuerpo con `productoCodigo`, `titulo` y `descripcion` (opcional) | `201` con la idea publicada |
| HU-19 | Votar una idea publicada | Squad 9 | `POST /api/ideas/{codigo}/votos` | Encabezado `X-Usuario-Codigo`; sin cuerpo | `201` con la idea y sus votos actualizados |

La API del Squad 7 no expone una ruta separada para imputaciones: las horas se registran en el `tiempoReal` de cada tarea.

Los códigos de respuesta, las validaciones y los errores del Squad 9 se detallan en `docs/arquitectura/api-modulo.md` de su repositorio. La especificación OpenAPI es la referencia de las rutas y los modelos del Squad 7.

### Otras operaciones que consume el frontend

| Squad | Método y ruta | Uso |
|---|---|---|
| Squad 7 | `GET /api/empleados` | Consultar empleados y su costo por hora. |
| Squad 7 | `GET /api/proyectos` y `POST /api/proyectos` | Consultar y registrar proyectos. |
| Squad 7 | `PATCH /api/proyectos/{codigo}` y `DELETE /api/proyectos/{codigo}` | Modificar un proyecto o darlo de baja. |
| Squad 7 | `GET` y `POST /api/proyectos/{codigoProyecto}/tareas` | Consultar y crear tareas. |
| Squad 7 | `PATCH` y `DELETE /api/proyectos/{codigoProyecto}/tareas/{codigoTarea}` | Modificar una tarea o darla de baja. |
| Squad 9 | `GET /api/productos` y `GET /api/productos/{codigo}/versiones` | Consultar el catálogo y las versiones. |
| Squad 9 | `GET /api/productos/{codigo}/versiones/{numero}/clientes` | Consultar los clientes de una versión. |
| Squad 9 | `POST /api/clientes-versiones` | Vincular un cliente con una versión al registrar un proyecto. |
| Squad 9 | `GET /api/ideas` | Consultar las ideas del portal. |
| Squad 9 | `GET /api/usuarios/actual` | Identificar al usuario activo y su cliente. |

La consulta del reporte de implementaciones por producto (HU-09) no forma parte de las seis historias priorizadas para este primer corte.

## 5. Configuración del frontend

El archivo `config.json` debe respetar el esquema `config.schema.json` y contener:

- `schemaVersion`: versión del esquema de configuración.
- `tribu`: identificador de la tribu, en este caso `D`.
- `frontendUrl`: URL real del frontend publicado.
- `backends`: lista de backends participantes.
- Para cada backend: identificador, número de squad, módulo, URL base y ruta de salud.
- Cuando estén disponibles, las rutas de documentación y OpenAPI.

Las URLs definitivas deben corresponder a despliegues reales y accesibles. No se deben utilizar dominios de ejemplo como si fueran servicios publicados.

## 6. HTTP, CORS y errores

- En el entorno publicado, los servicios deben ser accesibles mediante HTTPS.
- Cada backend debe permitir explícitamente el origen del frontend de la tribu cuando la arquitectura de despliegue lo requiera.
- Las solicitudes y respuestas deben ajustarse al contrato documentado por el backend.
- Si un servicio no está disponible, el frontend debe informar del problema sin dejar de mostrar el resto de la interfaz.
- Los errores de validación y de negocio deben mostrarse de manera comprensible.
- Las respuestas satisfactorias de las operaciones de negocio deben comprobarse en el recorrido E2E.
- Los errores de CORS, las URLs incorrectas y las respuestas HTTP no satisfactorias deben detectarse durante las verificaciones de integración.

## 7. Trazabilidad y verificación

Para cada backend se debe registrar:

| Dato | Squad 7 | Squad 9 |
|---|---|---|
| URL pública | `https://two026-2c-tpg-squad-7.onrender.com` | `https://productos-psa.onrender.com` |
| Repositorio | `https://github.com/FIUBA-IS1/2026-2c-tpg-squad-7` | `https://github.com/FIUBA-IS1/2026-2c-tpg-squad-9` |
| Ruta de salud comprobada | `/api/health` (29/11/2026) | `/api/health` (29/11/2026) |
| Especificación OpenAPI comprobada | `/v3/api-docs` (29/11/2026) | `/v3/api-docs` (29/11/2026) |
| Operaciones de negocio utilizadas | Empleados, proyectos, tareas e imputación de horas | Catálogo, versiones, clientes por versión, usuario activo y portal de ideas |
| Origen del frontend permitido por CORS | `https://psa-web.onrender.com` (29/11/2026) | `https://psa-web.onrender.com` (29/11/2026) |

El CORS se comprobó en las consultas de health y en solicitudes preflight (`OPTIONS`) de operaciones de escritura. Las pruebas E2E del recorrido se ejecutaron contra el frontend publicado el 28/11/2026; los resultados están en `entregas/integracion-02.md`.

La prueba estructural del frontend y la prueba funcional del recorrido son verificaciones diferentes.

La prueba estructural comprueba la interfaz y su navegación. La aceptación funcional exige ejecutar las operaciones de negocio correspondientes y comprobar que el recorrido integrado alcanza los backends participantes.

## 8. Mantenimiento del contrato

Cuando cambie una operación que consume el frontend, o después de un despliegue:

1. Contrastar las rutas y los modelos con la especificación OpenAPI del backend y actualizar este documento.
2. Si cambia una URL, actualizar `config.json`; si cambia el dominio del frontend, actualizar también el CORS de ambos backends.
3. Ejecutar el smoke test y las pruebas E2E indicadas en `docs/operacion/guia-tribu.md`.
