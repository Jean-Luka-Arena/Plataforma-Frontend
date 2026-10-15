# FIUBA IS1 2026 2C - TPG Tribu

Este repositorio es el espacio de trabajo de una tribu compuesta por los squads que indique la planilla del curso. Los squads mantienen sus propios backends; este repo concentra el frontend web, el recorrido funcional integrado y la documentación del MVP.

## Entregables de tribu

- Visión integrada y MVP.
- Modelo de dominio.
- MVP integrado y funcionando en un ambiente similar a producción.
- Demo MVP.

## Estructura

- `AGENTS.md`: reglas fijas de trabajo dentro del repositorio.
- `iteraciones/`: objetivos y criterios de cada corte de integración.
- `entregas/`: manifiestos formales de cada entrega.
- `docs/vision/`: visión integrada de la tribu.
- `docs/analisis/`: modelo de dominio y contexto conceptual.
- `docs/arquitectura/`: contenedores e integración entre el frontend y los backends asignados.
- Cada backend puede exponer Swagger UI en `/docs` y el spec en `/v3/api-docs` (`/swagger-ui.html` queda como alias de compatibilidad).
- `docs/integracion/recorrido-mvp.md`: contrato del recorrido integrado y trazabilidad con el frontend.
- `docs/operacion/`: procedimientos de configuración, verificación, despliegue y demo.
- `docs/analisis/modelo-dominio-template.md` y `docs/analisis/modelo-dominio-template.puml`: guía narrativa y scaffold PlantUML del modelo de dominio.
- Frontend único compartido: aplicación raíz y archivos de configuración.
- `tests/e2e/`: pruebas Playwright de estructura y recorrido del MVP.
- `scripts/`: preflights, servidor local y herramientas de diagnóstico.
- `.github/workflows/`: validaciones automáticas del repo.

## Como se trabaja

1. Acordar el MVP completo y el aporte de cada Squad.
2. Construir en este repositorio el único frontend del producto; los backends quedan en los repositorios Squad.
3. Derivar los templates a archivos vivos y completar `docs/integracion/recorrido-mvp.md`.
4. Configurar `config.json` según `config.schema.json` con una entrada por backend asignado.
   `config.example.json` ilustra el caso de Tribu F con un único backend; reemplazá la asignación y las URLs antes de publicar.
5. Ejecutar los preflights y las pruebas Playwright del corte.

## Desarrollo local

- `bash scripts/dev-server.sh`: levanta el frontend solo, sin proxys ni dependencias externas.
- `bash scripts/dev-integration.sh`: levanta el frontend y publica los backends asignados bajo un mismo origin para probar Swagger UI y `Try it out` sin pelear con CORS.
- `npm run test:e2e:estructura`: valida navegación, rutas y controles del frontend.
- `npm run test:e2e:mvp`: valida el recorrido de negocio contra el entorno desplegado.
- `bash scripts/smoke-mvp.sh`: diagnostica disponibilidad de frontend y backends; no reemplaza el E2E.

## Verificacion rapida

- `bash scripts/preflight-integracion-01.sh`
- `bash scripts/preflight-integracion-02.sh`
- `npm ci` antes de ejecutar preflights locales que corren Playwright.

## Idea tecnica

El frontend es el producto compartido de la Tribu. La tecnología queda a decisión del equipo; se mantienen los comandos y selectores de Playwright del repositorio. El panel de health es auxiliar y no constituye el MVP.
