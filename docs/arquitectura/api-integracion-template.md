# API de integración de la tribu

## Alcance del API

Definir el contrato mínimo entre el frontend de la tribu y todos los backends de los squads asignados. El contrato debe ser simple, estable y fácil de verificar en despliegue.

## Endpoints

| Método | Path | Descripción | Estado |
| --- | --- | --- | --- |
| GET | `/api/health` | Endpoint de salud de cada backend | Obligatorio |
| GET | `/docs` | Interfaz Swagger UI de cada backend | Recomendado |
| GET | `/v3/api-docs` | Especificación OpenAPI JSON de cada backend | Recomendado |
| GET | `config.json` | Configuración del frontend | Obligatorio |

## Contratos principales

| Recurso | Request | Response | Validaciones |
| --- | --- | --- | --- |
| Salud del backend | `GET /api/health` | JSON con estado y datos útiles | Debe responder por HTTPS y permitir CORS para el frontend |
| Flujo de negocio | Endpoint definido por el MVP | Request/response documentados | Debe ser utilizado por el recorrido funcional integrado |
| Documentación del backend | `GET /docs` y `GET /v3/api-docs` | Interfaz y especificación del contrato | Debe coincidir con la implementación real del squad |
| Configuración del frontend | `config.json` | JSON con `frontendUrl` y `backends[]` | Debe ser válido y alinearse con el deploy real |

El endpoint de health es diagnóstico de disponibilidad. La aceptación funcional exige que el recorrido de negocio use las APIs relevantes y quede probado desde el frontend.

## Errores y validaciones

- Si un backend no responde, el frontend muestra estado degradado pero sigue vivo.
- Si CORS no permite el origin del frontend, el smoke de demo debe fallar.
- Si la configuración no coincide con las URLs públicas, hay que corregirla antes de la demo.

## Integracion y CORS

- Cada backend debe permitir el origin del frontend de la tribu.
- El contrato debe identificar el squad responsable y su revisión o commit de origen.
- La allowlist debe ser explícita y verificable.
- Si el proveedor usa headers o caché agresivos, el equipo debe documentarlo en `docs/operacion/guia-tribu-template.md`.

## Dudas abiertas

- No considerar `GET /api/health` suficiente para el recorrido de demo.
