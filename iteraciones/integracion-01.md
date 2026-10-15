# Integración 01 — Visión, modelo global y frontend integrado

## Objetivo

Cerrar el recorte del producto completo con su modelo global, contratos entre módulos y el frontend compartido. El checkpoint inicial del 26/10 revisa navegación y estructura visual de esta misma aplicación; no es una entrega ni una interfaz descartable.

## Entrega asociada

- esta iteración prepara la primera entrega formal de la tribu.

## Entregables esperados

- `docs/vision/vision-tribu.md`
- `docs/analisis/modelo-dominio.md`
- `docs/analisis/modelo-dominio.puml`
- `docs/arquitectura/api-integracion.md`
- `docs/arquitectura/c4-contenedores.md`
- `docs/integracion/recorrido-mvp.md`
- `docs/operacion/guia-tribu.md`
- frontend con rutas, controles y `data-testid` del recorrido
- `tests/e2e/estructura-front.spec.js`
- `entregas/integracion-01.md`

## Criterio de cierre

- la visión presenta un MVP integrado y no dos productos aislados;
- el modelo de dominio sigue siendo conceptual y se expresa en PlantUML;
- el contrato de integración deja claro cómo se consumen los backends asignados;
- el modelo global registra las revisiones fuente de cada Squad y resuelve discrepancias;
- el frontend concuerda con la visión y el recorrido MVP;
- la estructura visual inicial pasa `npm run test:e2e:estructura`; no se exigen APIs reales todavía.
