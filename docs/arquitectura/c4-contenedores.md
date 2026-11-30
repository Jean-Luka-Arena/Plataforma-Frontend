# C4 - Contenedores

## Propósito

Describir cómo se distribuye la Plataforma PSA — Gestión Operativa y de Productos entre el frontend compartido de la Tribu D y los backends de los Squads 7 y 9.

## Contenedores

| Contenedor | Responsabilidad | Tecnología |
|---|---|---|
| Frontend de la Tribu D | Presentar una experiencia integrada para los módulos de gestión operativa, implementaciones y productos. | HTML, CSS y JavaScript |
| Configuración del frontend | Declarar la identidad de la tribu y las URLs y rutas de los backends participantes. | JSON |
| Backend del Squad 7 | Gestionar proyectos, asignaciones, imputación de horas, tareas de implementación e informes por producto. | Servicio HTTP/REST; tecnología concreta pendiente de confirmar |
| Backend del Squad 9 | Gestionar el catálogo de productos, versiones, clientes por versión y portal de ideas. | Servicio HTTP/REST; tecnología concreta pendiente de confirmar |

## Diagrama

```mermaid
flowchart TB
    Usuario[Usuario de la plataforma]

    subgraph TribuD["Plataforma PSA - Tribu D"]
        Frontend["Frontend compartido<br/>HTML, CSS y JavaScript"]
        Config["Configuración<br/>config.json"]
    end

    subgraph Squad7["Backend Squad 7"]
        Operaciones["Proyectos, asignaciones,<br/>horas e implementaciones"]
    end

    subgraph Squad9["Backend Squad 9"]
        Productos["Productos, versiones,<br/>clientes e ideas"]
    end

    Usuario --> Frontend
    Frontend --> Config
    Config --> Operaciones
    Config --> Productos

```

## Decisiones de arquitectura

- El frontend compartido presenta una experiencia integrada para los módulos de ambos squads.
- El archivo `config.json` centraliza la configuración de la tribu y las direcciones de los backends.
- El Squad 7 es responsable de la gestión operativa de proyectos e implementaciones.
- El Squad 9 es responsable del catálogo de productos, sus versiones, los clientes y el portal de ideas.
- Las tecnologías concretas de los backends deben confirmarse con cada squad.
- El diagrama representa la arquitectura lógica; las conexiones del frontend con ambos backends están implementadas.

## Estado de la integración

| Contenedor | URL pública |
|---|---|
| Frontend de la Tribu D | `https://psa-web.onrender.com` |
| Backend del Squad 7 | `https://two026-2c-tpg-squad-7.onrender.com` |
| Backend del Squad 9 | `https://productos-psa.onrender.com` |

- Las URLs se configuran en `config.json`.
- Ambos backends permiten por CORS el origen del frontend publicado. El 29/11/2026 se comprobó en las consultas de health (`python3 scripts/smoke_mvp.py`) y en solicitudes preflight (`OPTIONS`) de operaciones de escritura de ambos backends.
- Ambos backends publican su especificación OpenAPI en `/v3/api-docs`.
- Las pruebas E2E del recorrido se ejecutaron contra el frontend publicado el 28/11/2026; los resultados están en `entregas/integracion-02.md`.
- Si cambia el dominio del frontend, hay que actualizar `config.json` y el CORS de ambos backends.
