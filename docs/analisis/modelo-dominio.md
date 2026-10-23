# Modelo de dominio de la tribu

## Alcance del modelo

Modelar el dominio completo del producto integrado de PSA, abarcando los módulos en alcance para la **Gestión Operativa de Servicios e Implementaciones** (Control de proyectos y tiempos, Gestión de implementaciones y Gestión de clientes) y la **Gestión de Productos** (Catálogo de productos y Portal de ideas).

Este es el modelo canónico de la solución; los modelos de Squad detallan cada módulo y no reemplazan la vista global. Quedan explícitamente fuera de alcance del modelo las épicas de *Gestión de incidentes* (HU-01 a HU-03) y el análisis de *Rentabilidad* (HU-22).

## Fuentes consolidadas

| Squad     | Repositorio | Commit o PR revisado | Fecha | Decisiones o diferencias resueltas |
|-----------| --- | --- | --- | --- |
| [Squad 7] | `[URL del repo]` | `[SHA / PR]` | 2026-10-23 | Unificación de `Proyecto` e implementación; atributos derivados de horas y costos (`/horasAcumuladas`, `/costoAcumulado`). |
| [Squad 9] | `[URL del repo]` | `[SHA / PR]` | 2026-10-23 | Eliminación de la clase contenedora `PortalIdeas`; consolidación de `Cliente` y `Producto` como entidades puente entre módulos. |

## Alcance y conceptos

El modelo se articula alrededor de dos grandes ejes operativos conectados a través de **Cliente** y **Producto**:

### 1. Entidades transversales (Núcleo)
* **Cliente (`codigo {id}`, `razonSocial`, `origenCaptacion [0..1]`):** Representa a las organizaciones clientes de PSA. Reconcilia la vista comercial/marketing (registro del canal de captación en HU-17), la vista de producto (qué versiones utiliza en HU-14/15 y qué ideas propone o vota en HU-18/19) y la vista de operaciones (quién solicita un proyecto de implementación en HU-06).
* **Producto (`codigo {id}`, `nombre`, `estado`):** Representa cada solución de software del catálogo de PSA (HU-10). Actúa como eje entre las versiones liberadas, los proyectos de implementación (HU-09) y las ideas propuestas por clientes (HU-18).
* **Empleado (`legajo {id}`, `nombre`, `costoHora`):** Recurso interno de PSA habilitado para ser asignado a proyectos (HU-07), responsabilizarse por tareas de implementación (HU-08) e imputar horas trabajadas (HU-04).

### 2. Gestión de Proyectos, Tiempos e Implementaciones
* **Proyecto (`codigo {id}`, `nombre`, `estado`, `tipoImplementacion [0..1]`, `modalidadCobro [0..1]`, `/horasAcumuladas`, `/costoAcumulado`, `fechaInicio`, `fechaFin [0..1]`):** Modela los proyectos operativos y de implementación de productos para un cliente (HU-06, HU-09). Centraliza el control de desvíos mediante el cálculo derivado de horas y costos acumulados (HU-05).
* **ImputacionHoras (`fecha`, `cantidadHoras`, `tipoHora`):** Registro atómico del esfuerzo invertido por un empleado en un proyecto en una fecha determinada (HU-04). Regla de negocio: un empleado solo puede imputar horas en proyectos a los cuales se encuentra previamente asignado (HU-04, HU-07).
* **Tarea (`codigo {id}`, `nombre`, `descripcion`, `estado`, `tiempoEstimado`, `tiempoReal [0..1]`, `fechaInicio`):** Unidad de planificación y seguimiento dentro de un proyecto de implementación, con un empleado responsable asignado y control de desvío entre tiempo estimado y tiempo real (HU-08, HU-23, HU-24).

### 3. Catálogo de Productos y Portal de Ideas
* **Version (`numero {id}`, `fechaRelease [0..1]`, `estado`):** Evolución específica de un producto en el catálogo (HU-11). Permite gestionar su ciclo de vida (vigente/deprecada en HU-12), programar fechas de lanzamiento para coordinar con Marketing (HU-13, HU-16) y llevar trazabilidad de qué clientes la tienen instalada (HU-14, HU-15).
* **Idea (`codigo {id}`, `estado`, `descripcion`, `/votos`, `fechaPublicacion`, `cuatrimestre`, `respuestaFormal [0..1]`):** Pedido de nueva funcionalidad o mejora sobre un producto propuesto por un cliente (HU-18) y votado por la comunidad de clientes (HU-19). Permite filtrar las dos ideas más votadas por cuatrimestre (HU-20) y registrar la decisión formal en el informe cuatrimestral (HU-21, HU-25).

## Asociaciones y límites de módulo

| Concepto o relación | Módulo responsable | Squad | Contrato o decisión de integración |
| --- | --- | --- | --- |
| `Cliente` (entidad maestro y `origenCaptacion`) | Gestión de Clientes / CRM | `[Squad NN]` | Expone catálogo de clientes (`codigo`, `razonSocial`) consumido por Proyectos, Catálogo e Ideas. |
| `Producto` y `Version` (`Producto 1 -- 0..* Version`) | Catálogo de Productos | `[Squad NN]` | Fuente única de productos y versiones vigentes; consumido por Implementaciones (`Proyecto -- Producto`) e Ideas (`Idea -- Producto`). |
| `Cliente 0..* -- 0..* Version` (tiene instalada) | Catálogo de Productos | `[Squad NN]` | Asociación administrada por Product Manager (HU-14, HU-15) vinculando IDs de Cliente y Versión. |
| `Proyecto`, `Tarea` e `ImputacionHoras` | Proyectos e Implementaciones | `[Squad NN]` | Gestiona asignaciones de `Empleado`, planificación de tareas (HU-08) y cálculo de `/horasAcumuladas` y `/costoAcumulado` (HU-04, HU-05). |
| `Proyecto 0..* -- 1 Producto` (implementa) | Proyectos e Implementaciones | `[Squad NN]` | Referencia por `codigo` de Producto para emitir el reporte de implementaciones por producto (HU-09). |
| `Idea` y votaciones (`Cliente -- Idea`) | Portal de Ideas | `[Squad NN]` | Registra autoría (`propone`), apoyos (`vota`) evitando votos duplicados del mismo cliente y gestiona el cierre cuatrimestral (HU-18 a HU-21, HU-25). |

## Diagrama

El diagrama conceptual editable vive en `docs/analisis/modelo-dominio.puml`. Representa el modelo completo y mantiene nombres consistentes con los modelos de Squad revisados:

```plantuml
@startuml
' Modelo de dominio conceptual de Gestion Operativa de Servicios e Implementaciones
hide circle
class Cliente {
  codigo {id}
  razonSocial
  origenCaptacion [0..1]
}

class Empleado {
  legajo {id}
  nombre
  costoHora
}

class Proyecto {
  codigo {id}
  nombre
  estado
  tipoImplementacion [0..1]
  modalidadCobro [0..1]
  /horasAcumuladas
  /costoAcumulado
  fechaInicio
  fechaFin [0..1]
}

class ImputacionHoras {
  fecha
  cantidadHoras
  tipoHora
}
class Producto {
  codigo {id}
  nombre
  estado
}
class Version {
  numero {id}
  fechaRelease [0..1]
  estado
}

class Idea {
  codigo {id}
  estado
  descripcion
  /votos
  fechaPublicacion
  cuatrimestre
  respuestaFormal [0..1]
}

class Tarea {
  codigo {id}
  nombre
  descripcion
  estado
  tiempoEstimado
  tiempoReal [0..1]
  fechaInicio
}

Proyecto "0..*" -- "1" Producto : implementa >
Empleado "0..*" -- "0..*" Proyecto : esta asignado a >
Empleado "1" -- "0..*" ImputacionHoras : registra >
Proyecto "1" -- "0..*" ImputacionHoras : recibe >
Producto "1" -- "0..*" Version : tiene >
Cliente "0..*" -- "0..*" Version : tiene instalada >
Cliente "1" -- "0..*" Proyecto : solicita >
Cliente "0..*" -- "0..*" Idea : vota >
Cliente "1" -- "0..*" Idea : propone >
Idea "0..*" -- "1" Producto : aplica >
Tarea "0..*" -- "1" Empleado : asignada a >
Tarea "0..*" -- "1" Proyecto : pertenece >
```

@enduml