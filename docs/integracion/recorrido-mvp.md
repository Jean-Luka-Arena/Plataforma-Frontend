# Recorrido integrado del MVP

Completar este contrato para el producto de la Tribu. Cada fila debe corresponder a un paso comprobable en `tests/e2e/recorrido-mvp.spec.js`.

| Paso | Acción de negocio | Ruta o pantalla | Control y `data-testid` | Estado esperado | Backend / Squad | Prueba E2E |
| --- | --- | --- | --- | --- | --- | --- |

## Recorrido principal

Completar una fila por cada paso de negocio del producto integrado.

## Trazabilidad con el frontend

Mantener los `data-testid` de la tabla sincronizados con la aplicación y la prueba Playwright. Cada selector debe identificar un control único y corresponder a un paso del recorrido.

## Backends alcanzados

Enumerar los backends que deben recibir solicitudes de negocio durante el recorrido. Las consultas de health son diagnósticas y no cuentan como interacción funcional.

## Estados de la experiencia

Completar los estados de carga, vacío, validación, éxito, error y degradación relevantes para el recorrido.

## Contratos y supuestos

Referenciar los contratos de API vivos. Registrar decisiones que afecten la integración, no repetir la especificación de cada módulo.
