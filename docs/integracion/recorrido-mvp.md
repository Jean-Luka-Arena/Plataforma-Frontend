# Recorrido integrado del MVP

## Objetivo

Documentar el recorrido de negocio previsto para la Plataforma PSA, integrando las capacidades priorizadas de Gestión Operativa de Proyectos e Implementaciones del Squad 7 y Productos del Squad 9.

El primer corte demostrable comprende las historias HU-04, HU-05, HU-10, HU-11, HU-18 y HU-19, según `docs/vision/vision-tribu.md` y `docs/requisitos/historias-usuario.md`.

Las operaciones de negocio y sus contratos deberán verificarse con las implementaciones reales de ambos backends. La documentación de este recorrido no implica que esas operaciones ya estén disponibles en el frontend.

## Recorrido principal

| Paso | Acción de negocio | Historia | Backend / Squad | Estado |
|---|---|---|---|---|
| 1 | Acceder a la experiencia integrada y seleccionar el circuito de negocio | Transversal | Frontend de Tribu D | Navegación estructural disponible |
| 2 | Registrar las horas trabajadas por un empleado en un proyecto al que está asignado | HU-04 | Squad 7 | Operación y contrato pendientes de verificar |
| 3 | Consultar el resumen de horas y costos de un proyecto | HU-05 | Squad 7 | Operación y contrato pendientes de verificar |
| 4 | Registrar un producto en el catálogo | HU-10 | Squad 9 | Operación y contrato pendientes de verificar |
| 5 | Registrar una versión asociada a un producto | HU-11 | Squad 9 | Operación y contrato pendientes de verificar |
| 6 | Publicar una idea de funcionalidad | HU-18 | Squad 9 | Operación y contrato pendientes de verificar |
| 7 | Votar una idea publicada por otro cliente | HU-19 | Squad 9 | Operación y contrato pendientes de verificar |
| 8 | Mostrar la confirmación, los datos obtenidos o un error comprensible | Transversal | Frontend de Tribu D y backend correspondiente | Pendiente de implementación y verificación funcional |

Los pasos enumeran las capacidades priorizadas que deben contemplarse en el primer corte. No implican que todas las operaciones deban ejecutarse como una única transacción ni que exista una secuencia técnica ya acordada entre ellas.

## Trazabilidad con el frontend

Los siguientes controles existen actualmente en `index.html`:

| Control | `data-testid` | Función actual |
|---|---|---|
| Navegación a Inicio | `nav-inicio` | Acceder a Inicio |
| Navegación a Recorrido | `nav-recorrido` | Abrir el recorrido |
| Navegación a Diagnóstico | `nav-diagnostico` | Abrir el diagnóstico |
| Acceso desde Inicio | `iniciar-recorrido` | Acceder al recorrido |
| Exploración de capacidad | `accion-explorar` | Iniciar la exploración de la capacidad |
| Campo de entrada | `campo-accion` | Introducir un dato |
| Continuar | `accion-continuar` | Intentar continuar el recorrido |
| Resultado | `resultado-recorrido` | Mostrar un resultado o un mensaje |

La existencia de estos controles no implica que las operaciones de negocio estén implementadas. Los controles específicos para imputar horas, consultar horas y costos, registrar productos y versiones, publicar ideas y votar ideas deberán definirse al implementar la interfaz integrada.

Los `data-testid` adicionales deberán documentarse y comprobarse mediante pruebas E2E cuando se implemente cada interacción.

## Backends alcanzados

### Squad 7: Gestión Operativa de Proyectos e Implementaciones

Operaciones previstas:

- **HU-04:** imputar las horas trabajadas en un proyecto al que el empleado está asignado.
- **HU-05:** consultar el resumen de horas y costos de un proyecto.

Los métodos HTTP, las rutas, los parámetros, los formatos JSON, las validaciones y las respuestas deben confirmarse con la implementación real del Squad 7.

### Squad 9: Productos

Operaciones previstas:

- **HU-10:** registrar un producto.
- **HU-11:** registrar una versión asociada a un producto.
- **HU-18:** publicar una idea de funcionalidad.
- **HU-19:** votar una idea publicada por otro cliente.

Los métodos HTTP, las rutas, los parámetros, los formatos JSON, las validaciones y las respuestas deben confirmarse con la implementación real del Squad 9.

Las consultas de salud de los servicios no cuentan como interacciones funcionales de negocio.

## Estados de la experiencia

| Estado | Comportamiento esperado |
|---|---|
| Carga | Informar que la operación está en curso cuando corresponda |
| Vacío | Explicar que todavía no hay resultados disponibles |
| Validación | Indicar qué dato debe corregirse |
| Éxito | Mostrar la confirmación o los datos obtenidos del backend |
| Error | Explicar que la operación no pudo completarse |
| Degradación | Informar si un backend no está disponible sin ocultar el resto de la interfaz |

Estos comportamientos deberán comprobarse al implementar las operaciones reales.

## Contratos y supuestos

El contrato general se documenta en `docs/arquitectura/api-integracion.md`.

Antes de implementar cada operación, se debe confirmar:

- Método HTTP y ruta.
- Parámetros y cuerpo de la solicitud.
- Estructura de la respuesta.
- Códigos de estado y errores de validación.
- URL pública del backend.
- Configuración CORS necesaria.
- Repositorio y revisión de origen del contrato.

No se deben inventar rutas ni considerar que un endpoint de salud demuestra que una operación de negocio funciona.

## Criterios de aceptación

El recorrido del primer corte se considerará funcionalmente integrado cuando:

1. Se pueda imputar horas en un proyecto conforme a HU-04.
2. Se pueda consultar el resumen de horas y costos conforme a HU-05.
3. Se pueda registrar un producto conforme a HU-10.
4. Se pueda registrar una versión asociada al producto conforme a HU-11.
5. Se pueda publicar una idea conforme a HU-18.
6. Se pueda votar una idea publicada por otro cliente conforme a HU-19.
7. El frontend presente los resultados y gestione los errores de forma comprensible.
8. Las pruebas E2E comprueben las operaciones de negocio con los backends participantes.

Hasta que los contratos y las operaciones estén implementados y verificados, estos puntos se consideran pendientes de aceptación.

La consulta del reporte de implementaciones por producto (HU-09) no forma parte de las seis historias priorizadas para este primer corte. Su inclusión deberá responder a una decisión explícita de priorización posterior.
