# C4 - Contenedores

Usar Mermaid en línea con sintaxis `C4Container`.

## Propósito

Describir cómo se reparte la solución de la tribu entre el frontend y los backends de los squads asignados.

## Contenedores

| Contenedor | Responsabilidad | Tecnología |
| --- | --- | --- |
| Frontend de Tribu | Experiencia integrada del producto | A definir por la Tribu |
| Backend del módulo | Capacidad de negocio asignada | A definir por el Squad |

## Diagrama

```mermaid
C4Container
    title Contenedores de la tribu
    Person(usuario, "Usuario")
    System_Boundary(tribu_boundary, "Tribu") {
        Container(frontend, "Frontend web", "HTML/CSS/JS o framework equivalente", "Integra la experiencia de la tribu")
        ContainerDb(static_config, "Config local", "JSON", "URLs y parámetros de integración")
    }
    System_Boundary(squads_boundary, "Squads asignados") {
        Container(backend_a, "Backend de cada módulo", "Servicio HTTP", "Expone capacidades del dominio")
    }

    Rel(usuario, frontend, "Usa")
    Rel(frontend, backend_a, "Consulta")
    Rel(frontend, static_config, "Lee")
```

## Decisiones relevantes

- El frontend queda libre de framework mientras el MVP no pida otra cosa.
- Cada backend publica un endpoint de salud estable y expone el contrato que necesita la tribu.
- La integración se hace por HTTP/REST y no por acceso directo a internos de los squads.
- Cada módulo se representa como un contenedor; la cantidad depende de los Squads asignados.
- Los contratos y el recorrido están en `docs/arquitectura/api-integracion.md` y `docs/integracion/recorrido-mvp.md`.
