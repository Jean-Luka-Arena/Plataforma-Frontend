# Recorrido integrado del MVP

## Objetivo

Documentar el recorrido de negocio previsto para la Plataforma PSA, integrando el catálogo de productos del Squad 9 con el reporte de implementaciones por producto del Squad 7.

El recorrido definitivo debe comprobarse mediante pruebas E2E contra las operaciones reales de ambos backends.

## Recorrido principal

| Paso | Acción de negocio | Ruta o pantalla | Control y `data-testid` | Estado esperado | Backend / Squad | Prueba E2E |
|---|---|---|---|---|---|---|
| 1 | Acceder a la experiencia integrada | Inicio | `iniciar-recorrido` | Se abre la sección Recorrido | Frontend de Tribu D | Verificar navegación al recorrido |
| 2 | Explorar la capacidad disponible | Recorrido | `accion-explorar` | Se presenta la capacidad que se va a utilizar | Frontend de Tribu D | Verificar la interacción y el contenido |
| 3 | Registrar un producto | Recorrido | Interfaz de negocio pendiente de implementar | El backend confirma el registro del producto | Squad 9 | Pendiente de implementar y verificar |
| 4 | Registrar una versión del producto | Recorrido | Interfaz de negocio pendiente de implementar | El backend confirma el registro de la versión asociada al producto | Squad 9 | Pendiente de implementar y verificar |
| 5 | Consultar las implementaciones por producto | Recorrido | Interfaz de negocio pendiente de implementar | Se muestra el reporte obtenido del backend | Squad 7 | Pendiente de implementar y verificar |
| 6 | Mostrar el resultado o un error comprensible | Recorrido | `resultado-recorrido` | Se informa el resultado de la operación o el motivo del fallo | Frontend de Tribu D y backend correspondiente | Verificar éxito y manejo de errores |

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
| Resultado | `resultado-recorrido` | Mostrar el resultado o un mensaje |

La existencia de estos controles no implica que las operaciones de negocio estén implementadas. Los controles para registrar productos, registrar versiones y consultar el reporte deberán definirse al implementar la interfaz integrada.

## Backends alcanzados

### Squad 9: Productos

Operaciones previstas:

- Registrar un producto.
- Registrar una versión de un producto.

Las rutas HTTP, los formatos JSON, las validaciones y las respuestas deben confirmarse con la implementación real del Squad 9.

### Squad 7: Gestión Operativa de Proyectos e Implementaciones

Operación prevista:

- Consultar el reporte de implementaciones por producto.

La ruta HTTP, los parámetros y el formato de respuesta deben confirmarse con la implementación real del Squad 7.

Las consultas de salud no cuentan como interacciones funcionales de negocio.

## Estados de la experiencia

| Estado | Comportamiento esperado |
|---|---|
| Carga | Informar que la operación está en curso cuando corresponda |
| Vacío | Explicar que todavía no hay resultados disponibles |
| Validación | Indicar qué dato debe corregirse |
| Éxito | Mostrar la confirmación o los datos obtenidos del backend |
| Error | Explicar que la operación no pudo completarse |
| Degradación | Informar si un backend no está disponible sin ocultar el resto de la interfaz |

Estos comportamientos deben comprobarse al implementar las operaciones reales.

## Contratos y supuestos

El contrato general se documenta en `docs/arquitectura/api-integracion.md`.

Antes de implementar el recorrido funcional, se debe confirmar para cada operación:

- Método HTTP y ruta.
- Parámetros y cuerpo de la solicitud.
- Estructura de la respuesta.
- Códigos de estado y errores de validación.
- URL pública del backend.
- Configuración CORS necesaria.
- Revisión o commit de origen del contrato.

No se deben inventar rutas ni considerar que un endpoint de salud demuestra que una operación de negocio funciona.

## Criterio de aceptación

El recorrido se considerará integrado cuando:

1. Se pueda registrar un producto en el Squad 9.
2. Se pueda registrar una versión asociada a ese producto en el Squad 9.
3. Se pueda consultar el reporte de implementaciones por producto en el Squad 7.
4. El frontend presente los resultados de las operaciones y gestione los errores.
5. La prueba E2E verifique las interacciones de negocio con ambos backends.

Hasta que los contratos y las operaciones estén implementados y verificados, estos puntos se consideran pendientes de aceptación.
