# Integración 01 - Visión, dominio y contrato

## Entrega y alcance

Esta entrega consolida la visión integrada de la Plataforma PSA — Gestión Operativa y de Productos de la Tribu D, las responsabilidades de los Squads 7 y 9, el modelo de dominio y los primeros acuerdos de integración.

El frontend compartido constituye la interfaz inicial de la tribu. La integración real con los backends todavía depende de confirmar las URLs públicas, los contratos HTTP/JSON y la configuración necesaria para las conexiones.

## Artefactos consolidados

- [Visión de la tribu](../docs/vision/vision-tribu.md).
- [Modelo de dominio](../docs/analisis/modelo-dominio.md).
- [Diagrama del modelo de dominio](../docs/analisis/modelo-dominio.puml).
- [Arquitectura de contenedores C4](../docs/arquitectura/c4-contenedores.md).
- [Contrato de API e integración](../docs/arquitectura/api-integracion.md).
- [Recorrido del MVP](../docs/integracion/recorrido-mvp.md).
- [Guía operativa de la tribu](../docs/operacion/guia-tribu.md).
- Frontend inicial: `index.html`, `styles.css`, `app.js` y `config.json`.

## Cambios principales

Se documentaron las responsabilidades de los dos módulos:

- **Squad 7:** gestión operativa de proyectos, asignaciones, imputación de horas, tareas de implementación e informes por producto.
- **Squad 9:** catálogo de productos, versiones, clientes asociados a versiones y portal de ideas.

Se incorporó la descripción de la arquitectura lógica mediante un diagrama de contenedores y se agregó una guía operativa para coordinar el trabajo entre los squads.

La reconciliación definitiva de los modelos y contratos debe validarse con los equipos responsables. No se consideran confirmadas las rutas de negocio ni las conexiones que todavía no fueron verificadas.

## Decisiones tomadas

- Mantener un frontend compartido para presentar una experiencia integrada.
- Centralizar la configuración de la tribu y de los backends en `config.json`.
- Mantener separadas las responsabilidades de los Squads 7 y 9.
- Documentar como pendientes las URLs y los contratos que todavía no fueron confirmados.
- Utilizar las pruebas E2E para comprobar la estructura de la interfaz y, posteriormente, el recorrido integrado de negocio.

## Riesgos y pendientes

- Confirmar las URLs públicas de los backends de ambos squads.
- Validar los contratos HTTP/JSON, incluidos los parámetros, las respuestas y los errores.
- Confirmar los requisitos de CORS.
- Revisar que `config.json` declare la Tribu D y los Squads 7 y 9 con los datos acordados.
- Verificar que el recorrido del MVP corresponda con las historias priorizadas y las funcionalidades realmente disponibles.
- Ejecutar y validar la prueba E2E del recorrido de negocio cuando los servicios estén disponibles.

## Próximos pasos

1. Coordinar con ambos squads la confirmación de los contratos y las URLs.
2. Completar la configuración del frontend con los datos reales acordados.
3. Repetir la prueba `npm run test:e2e:estructura` cuando haya cambios relevantes en la interfaz y registrar el resultado.
4. Revisar el checkpoint inicial del 26/10 y registrar las diferencias relevantes.
5. Preparar el despliegue del frontend y los backends.
6. Ejecutar `npm run test:e2e:mvp` cuando el entorno y los servicios estén disponibles, y registrar los resultados.

## Verificaciones

- **Prueba estructural:** ejecutada el 29/10/2026 mediante `npm run test:e2e:estructura`. Resultado: `1 passed (2.0s)`.
- **Checkpoint inicial del 26/10:** pendiente de revisar y documentar.
- **Integración real con los backends:** pendiente de validación.
- **Recorrido E2E de negocio:** pendiente de validación con los servicios disponibles.
