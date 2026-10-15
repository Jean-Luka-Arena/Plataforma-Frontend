# Integración 02 - MVP desplegado y demo

## Objetivo

Llevar la tribu a un MVP integrado y desplegado, con frontend web público, backends accesibles y smoke de demo listo.

## Entrega asociada

- esta iteración prepara la entrega final de la tribu.

## Entregables esperados

- `tests/e2e/recorrido-mvp.spec.js`
- `config.json`
- `entregas/integracion-02.md`

## Criterio de cierre

- La letra de Tribu y los Squads de `config.json` coinciden con el nombre del repositorio y la asignación oficial.
- el frontend y los backends asignados están desplegados en URLs públicas;
- el frontend conecta con todos los servicios sin problemas de CORS;
- `npm run test:e2e:mvp` recorre la interfaz desplegada y alcanza todos los backends configurados;
- el smoke de health pasa como diagnóstico de infraestructura;
- la demo muestra un recorrido real del MVP integrado, no solamente healthchecks, con una narrativa clara.
