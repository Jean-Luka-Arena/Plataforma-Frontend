# API de integración de la Tribu D

## 1. Alcance del API

Este documento define el contrato de integración entre el frontend compartido de la Plataforma PSA y los backends de los Squads 7 y 9.

La integración utiliza HTTP/REST y JSON. En el entorno publicado, el frontend y los backends deberán utilizar HTTPS y estar configurados para permitir las solicitudes necesarias desde el origen del frontend.

Los contratos de negocio se completarán y verificarán contra las implementaciones reales de cada squad antes de considerar terminada la integración funcional.

## 2. Squads participantes

| Squad | Módulo | Responsabilidad |
|---|---|---|
| Squad 7 | Gestión Operativa de Proyectos e Implementaciones | Proyectos, asignaciones, imputación de horas, tareas de implementación y reportes por producto. |
| Squad 9 | Productos | Catálogo de productos, versiones, clientes por versión y portal de ideas. |

Los backends permanecen en sus respectivos repositorios. El frontend de la Tribu D es la interfaz compartida del producto.

## 3. Endpoints de infraestructura

| Método | Ruta | Propósito | Estado |
|---|---|---|---|
| GET | `/api/health` | Consultar la disponibilidad de un backend. | Ruta definida en la plantilla de integración; verificar en cada implementación. |
| GET | `/docs` | Consultar la documentación interactiva del backend. | Recomendado; verificar disponibilidad real. |
| GET | `/v3/api-docs` | Obtener la especificación OpenAPI. | Recomendado; verificar disponibilidad real. |
| GET | `/config.json` | Obtener la configuración del frontend servido desde la raíz. | Obligatorio para la configuración de la aplicación. |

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

### Contratos de negocio pendientes de confirmar

| Historia | Operación | Squad responsable | Método y ruta | Estado |
|---|---|---|---|---|
| HU-04 | Imputar horas en un proyecto | Squad 7 | Pendiente de verificar | No confirmado |
| HU-05 | Consultar horas y costos de un proyecto | Squad 7 | Pendiente de verificar | No confirmado |
| HU-10 | Registrar un producto | Squad 9 | Pendiente de verificar | No confirmado |
| HU-11 | Registrar una versión de producto | Squad 9 | Pendiente de verificar | No confirmado |
| HU-18 | Publicar una idea | Squad 9 | Pendiente de verificar | No confirmado |
| HU-19 | Votar una idea publicada | Squad 9 | Pendiente de verificar | No confirmado |

No se deben reemplazar estos datos pendientes por rutas supuestas. Antes de implementar cada operación, se deben consultar las especificaciones OpenAPI, la documentación o los responsables de cada backend.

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
| URL pública | Pendiente de confirmar | Pendiente de confirmar |
| Repositorio y revisión de origen | Pendiente de verificar | Pendiente de verificar |
| Ruta de salud comprobada | Pendiente de verificar | Pendiente de verificar |
| Especificación OpenAPI comprobada | Pendiente de verificar | Pendiente de verificar |
| Operaciones de negocio utilizadas | Reporte de implementaciones por producto | Alta de producto y versión |
| Origen del frontend permitido por CORS | Pendiente de verificar | Pendiente de verificar |

La prueba estructural del frontend y la prueba funcional del recorrido son verificaciones diferentes.

La prueba estructural comprueba la interfaz y su navegación. La aceptación funcional exige ejecutar las operaciones de negocio correspondientes y comprobar que el recorrido integrado alcanza los backends participantes.

## 8. Pendientes para cerrar el contrato

1. Obtener las rutas y los modelos de request/response reales de las operaciones del Squad 7.
2. Obtener las rutas y los modelos de request/response reales de las operaciones del Squad 9.
3. Confirmar las URLs públicas y la configuración CORS de ambos servicios.
4. Verificar las rutas de salud y la disponibilidad de OpenAPI.
5. Actualizar `config.json` con la Tribu D y los servicios reales.
6. Implementar el recorrido funcional en el frontend.
7. Ejecutar y verificar las pruebas E2E estructurales y funcionales.

