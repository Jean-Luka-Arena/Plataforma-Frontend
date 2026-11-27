# Integración 02 - MVP desplegado y demo

## Entrega y alcance

Esta entrega consolida el MVP integrado de la Plataforma PSA — Gestión Operativa y de Productos de la Tribu D: un único frontend compartido que conecta los módulos de los Squads 7 y 9 con los backends declarados en `config.json`.

La URL pública del frontend desplegado es: [PENDIENTE: completar con la URL real del deploy].

El alcance de la demo comprende crear un proyecto, consultar y cambiar el estado de proyectos, crear, listar y actualizar tareas, filtrar empleados y ver el portal de ideas.

## Artefactos consolidados

- Frontend de la tribu: [index.html](../index.html), [styles.css](../styles.css), [app.js](../app.js) y [config.json](../config.json).
- Recurso visual usado por la interfaz: [assets/logo_psa_compact.svg](../assets/logo_psa_compact.svg).
- [Recorrido integrado del MVP](../docs/integracion/recorrido-mvp.md).
- Prueba E2E del recorrido: [tests/e2e/recorrido-mvp.spec.js](../tests/e2e/recorrido-mvp.spec.js), con [playwright.config.js](../playwright.config.js) para apuntarla al frontend desplegado mediante `TRIBU_FRONTEND_URL`.
- Pruebas E2E complementarias de las acciones de la demo: [estructura-front.spec.js](../tests/e2e/estructura-front.spec.js), [empleados.spec.js](../tests/e2e/empleados.spec.js), [pedir-proyecto.spec.js](../tests/e2e/pedir-proyecto.spec.js), [proyectos.spec.js](../tests/e2e/proyectos.spec.js) y [tareas.spec.js](../tests/e2e/tareas.spec.js), ejecutables con `npm run test:e2e:squad7`.
- Evidencia de despliegue: [config.json](../config.json) declara `frontendUrl` y las URLs públicas de los backends; [PENDIENTE: registrar la salida de `npm run test:e2e:mvp` y `npm run test:e2e:squad7` o una captura del frontend publicado].

## Cambios principales

- Resumir los ajustes necesarios para que la tribu funcione de punta a punta.

## Decisiones tomadas

- Registrar decisiones sobre deploy, CORS, config y experiencia de demo.

## Evidencia de despliegue o ejecucion demostrable

- Registrar URLs públicas y resultado de `npm run test:e2e:mvp`.

## Riesgos y pendientes

- Dejar explícito lo que todavía podría romper la demo en producción.

## Proximos pasos

- Cerrar detalles menores y preparar el guion final de presentación.
