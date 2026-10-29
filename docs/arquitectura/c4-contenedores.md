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
- Las tecnologías concretas de los backends y las URLs definitivas deben confirmarse con cada squad.
- El diagrama representa la arquitectura lógica prevista; no implica que las conexiones con los backends estén implementadas.

## Pendientes de integración

- Confirmar las URLs públicas de los backends.
- Validar los contratos HTTP/JSON con los Squads 7 y 9.
- Verificar los requisitos de CORS cuando se despliegue el frontend.
- Comprobar el recorrido integrado mediante las pruebas E2E.
