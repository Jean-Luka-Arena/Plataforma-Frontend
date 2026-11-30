# Modelo de dominio de la tribu

## Alcance del modelo

Modelar el dominio completo del producto integrado de PSA, abarcando los módulos en alcance para la **Gestión Operativa de Servicios e Implementaciones** (Control de proyectos y tiempos, Gestión de implementaciones y Gestión de clientes) y la **Gestión de Productos** (Catálogo de productos y Portal de ideas).

Este es el modelo canónico de la solución; los modelos de Squad detallan cada módulo y no reemplazan la vista global. Quedan explícitamente fuera de alcance del modelo las épicas de *Gestión de incidentes* (HU-01 a HU-03) y el análisis de *Rentabilidad* (HU-22).

## Fuentes consolidadas

| Squad   | Repositorio | Commit o PR revisado | Fecha | Decisiones o diferencias resueltas |
|---------| --- | --- | --- | --- |
| Squad 9 | `https://github.com/FIUBA-IS1/2026-2c-tpg-squad-9` | `iteracion-03 (PR #5 / a359414)` | 2026-10-23 | Unificación de `Proyecto` e implementación; atributos derivados de horas y costos (`/horasAcumuladas`, `/costoAcumulado`); entidades puente `Cliente` y `Producto`. |
| Squad 9 | `https://github.com/FIUBA-IS1/2026-2c-tpg-squad-9` | `iteracion-06 (f3da277)` | 2026-11-29 | Revisión parcial: se incorporan solo `Usuario` y sus relaciones (`pertenece a`, `vota` y `publica`) para distinguirlo de `Cliente`. |
| Squad 7 | `https://github.com/FIUBA-IS1/2026-2c-tpg-squad-7` | `iteracion-03 (main)` | 2026-10-23 | Eliminación de la clase contenedora `PortalIdeas`; exclusión de entidades de incidentes/SLA del MVP; consolidación de `Cliente` y `Producto` como entidades puente entre módulos. |

## Alcance y conceptos

El modelo se articula alrededor de dos grandes ejes operativos conectados a través de **Cliente** y **Producto**:

### 1. Entidades transversales (Núcleo)
* **Cliente (`codigo {id}`, `razonSocial`, `origenCaptacion [0..1]`):** Representa a las organizaciones clientes de PSA. Reconcilia la vista comercial/marketing (registro del canal de captación en HU-17), la vista de producto (qué versiones utiliza en HU-14/15 y qué ideas propone en HU-18) y la vista de operaciones (quién solicita un proyecto de implementación en HU-06).
* **Producto (`codigo {id}`, `nombre`, `estado`):** Representa cada solución de software del catálogo de PSA (HU-10). Actúa como eje entre las versiones liberadas, los proyectos de implementación (HU-09) y las ideas propuestas por clientes (HU-18).
* **Empleado (`legajo {id}`, `nombre`, `costoHora`):** Recurso interno de PSA habilitado para ser asignado a proyectos (HU-07), responsabilizarse por tareas de implementación (HU-08) e imputar horas trabajadas (HU-04).

### 2. Gestión de Proyectos, Tiempos e Implementaciones
* **Proyecto (`codigo {id}`, `nombre`, `estado`, `tipoImplementacion [0..1]`, `modalidadCobro [0..1]`, `/horasAcumuladas`, `/costoAcumulado`, `fechaInicio`, `fechaFin [0..1]`):** Modela los proyectos operativos y de implementación de productos para un cliente (HU-06, HU-09). Centraliza el control de desvíos mediante el cálculo derivado de horas y costos acumulados (HU-05).
* **ImputacionHoras (`fecha`, `cantidadHoras`, `tipoHora`):** Registro atómico del esfuerzo invertido por un empleado en un proyecto en una fecha determinada (HU-04). Regla de negocio: un empleado solo puede imputar horas en proyectos a los cuales se encuentra previamente asignado (HU-04, HU-07).
* **Tarea (`codigo {id}`, `nombre`, `descripcion`, `estado`, `tiempoEstimado`, `tiempoReal [0..1]`, `fechaInicio`):** Unidad de planificación y seguimiento dentro de un proyecto de implementación, con un empleado responsable asignado y control de desvío entre tiempo estimado y tiempo real (HU-08, HU-23, HU-24).

### 3. Catálogo de Productos y Portal de Ideas
* **Version (`numero {id}`, `fechaRelease [0..1]`, `estado`):** Evolución específica de un producto en el catálogo (HU-11). Permite gestionar su ciclo de vida (vigente/deprecada en HU-12), programar fechas de lanzamiento para coordinar con Marketing (HU-13, HU-16) y llevar trazabilidad de qué clientes la tienen instalada (HU-14, HU-15).
* **Idea (`codigo {id}`, `estado`, `descripcion`, `/votos`, `fechaPublicacion`, `cuatrimestre`, `respuestaFormal [0..1]`):** Pedido de nueva funcionalidad o mejora sobre un producto propuesto por un cliente (HU-18) y votado por usuarios de los clientes (HU-19). Permite filtrar las dos ideas más votadas por cuatrimestre (HU-20) y registrar la decisión formal en el informe cuatrimestral (HU-21, HU-25).
* **Usuario (`codigo {id}`, `nombre`):** Persona física que pertenece a un cliente y usa el portal de ideas. Se distingue de `Cliente`, que es la organización, para registrar quién publica cada idea (RF-01 del Squad 9) y quién la vota (HU-19). Cada usuario puede votar una sola vez cada idea; los votos de distintos usuarios cuentan por separado, aunque pertenezcan al mismo cliente (RN-03 del Squad 9).

## Asociaciones y límites de módulo

| Concepto o relación | Módulo responsable | Squad | Contrato o decisión de integración |
| --- | --- | --- | --- |
| `Cliente` (entidad maestro y `origenCaptacion`) | Gestión de Clientes / CRM | Squad 7 | Expone catálogo de clientes (`codigo`, `razonSocial`) consumido por Proyectos, Catálogo e Ideas. |
| `Producto` y `Version` (`Producto 1 -- 0..* Version`) | Catálogo de Productos | Squad 9 | Fuente única de productos y versiones vigentes; consumido por Implementaciones (`Proyecto -- Producto`) e Ideas (`Idea -- Producto`). |
| `Cliente 0..* -- 0..* Version` (tiene instalada) | Catálogo de Productos | Squad 9 | Asociación administrada por el Gerente de Productos (HU-14, HU-15) vinculando IDs de Cliente y Versión. |
| `Proyecto`, `Tarea` e `ImputacionHoras` | Proyectos e Implementaciones | Squad 7 | Gestiona asignaciones de `Empleado`, planificación de tareas (HU-08) y cálculo de `/horasAcumuladas` y `/costoAcumulado` (HU-04, HU-05). |
| `Proyecto 0..* -- 1 Producto` (implementa) | Proyectos e Implementaciones | Squad 7 | Referencia por `codigo` de Producto para emitir el reporte de implementaciones por producto (HU-09). |
| `Idea`, `Usuario` y votaciones (`Usuario -- Idea`) | Portal de Ideas | Squad 9 | Registra qué cliente propone cada idea (`propone`), qué usuario la publica (`publica`) y los apoyos (`vota`), evitando votos duplicados del mismo usuario, y gestiona el cierre cuatrimestral (HU-18 a HU-21, HU-25). Cada usuario pertenece a un cliente (`pertenece a`). |

## Diagrama

El diagrama conceptual editable vive en `docs/analisis/modelo-dominio.puml`. Representa el modelo completo y mantiene nombres consistentes con los modelos de Squad revisados:

![Modelo de dominio de la tribu](./modelo-dominio.png)

```plantuml
@startuml
' Modelo de dominio conceptual de la Tribu D (Plataforma PSA)
hide circle
class Cliente {
  codigo {id}
  razonSocial
  origenCaptacion [0..1]
}

class Usuario {
  codigo {id}
  nombre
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
Usuario "0..*" -- "1" Cliente : pertenece a >
Cliente "1" -- "0..*" Idea : propone >
Usuario "0..*" -- "0..*" Idea : vota >
Usuario "0..1" -- "0..*" Idea : publica >
Idea "0..*" -- "1" Producto : aplica >
Tarea "0..*" -- "1" Empleado : asignada a >
Tarea "0..*" -- "1" Proyecto : pertenece >
@enduml
```

## Instancias y trazabilidad
A continuación se presentan instancias concretas para validar las relaciones y cardinalidades del modelo a través del recorrido del MVP:

- 1. **Circuito de Catálogo y Clientes**:

- **Clientes:** CLI-01 (razonSocial: "Banco Sur", origenCaptacion: "Evento FinTech") y CLI-02 (razonSocial: "Retail Norte", origenCaptacion: "Referido").

- **Producto y Versiones:** Producto PRD-01 (nombre: "PSA Core ERP", estado: "Activo") tiene las versiones v1.0 (estado: "Deprecada", fechaRelease: 2025-03-10) y v2.0 (estado: "Vigente", fechaRelease: 2026-11-01).

- **Instalaciones:** CLI-01 y CLI-02 tienen instalada la versión v2.0 de PRD-01 (comprueba relación muchos a muchos Cliente 0..* -- 0..* Version).

- 2. **Circuito de Proyectos, Implementaciones y Horas (HU-04 a HU-09, HU-23, HU-24)**:

- **Proyecto:** PRY-101 (nombre: "Implementación ERP Banco Sur", estado: "En Curso") solicitado por CLI-01 (1 Cliente -- 0..* Proyecto) e implementando PRD-01 (0..* Proyecto -- 1 Producto).

- **Asignación y Tareas:** El empleado EMP-50 (nombre: "Ana Gómez", costoHora: 25) está asignado a PRY-101. Dentro de PRY-101 se crea la tarea TAR-01 (nombre: "Migración de datos", tiempoEstimado: 40h, tiempoReal: 45h, estado: "Finalizada") asignada a EMP-50.

- **Imputación y Costos:** EMP-50 registra dos instancias de ImputacionHoras en PRY-101 (una de 8h el 2026-10-01 y otra de 6h el 2026-10-02). El proyecto PRY-101 refleja /horasAcumuladas = 14h y /costoAcumulado = 350 (14h * 25).

- 3. **Circuito de Portal de Ideas**:

- **Usuarios:** USR-01 (nombre: "Laura Pérez") pertenece a CLI-01; USR-02 (nombre: "Diego Ruiz") y USR-03 (nombre: "Sofía Medina") pertenecen a CLI-02 (0..* Usuario -- 1 Cliente).

- **Publicación:** CLI-01 propone la idea IDEA-09 (descripcion: "Exportación contable automática", cuatrimestre: "2026-Q3", estado: "Evaluada", respuestaFormal: "Aprobada para Q1 2027") que aplica a PRD-01. La publica USR-01, que pertenece a CLI-01.

- **Votación:** USR-02 y USR-03 votan a favor de IDEA-09 (0..* Usuario -- 0..* Idea). Aunque ambos pertenecen a CLI-02, son dos votos, por lo que el atributo derivado /votos es 2. Un segundo voto de USR-02 sobre la misma idea se rechaza. Con sus votos, la idea puede entrar en el informe cuatrimestral de ideas evaluadas.

- **Referencias de trazabilidad:** Las decisiones de este modelo se vinculan con docs/vision/vision-tribu.md, docs/integracion/recorrido-mvp.md y los contratos definidos en docs/arquitectura/api-integracion.md.

## Decisiones y pendientes

- **Exclusión de PortalIdeas como clase de dominio (Resuelto):** Se decidió no incluir la clase contenedora PortalIdeas en el modelo conceptual ya que representa el canal/interfaz de software y no una entidad de negocio con estado propio; la responsabilidad recae directamente sobre Idea y sus relaciones con Cliente, Usuario y Producto.

- **Distinción entre Cliente y Usuario:** La idea la propone el cliente, como organización, mientras que la publican y votan personas. Todo usuario pertenece a un cliente, porque el portal es exclusivo para clientes y sus usuarios (RN-08 del Squad 9). La relación `publica` es opcional (`0..1`) porque, según el modelo del Squad 9, una idea originada en una tarea de implementación no la publica un usuario de un cliente; ese origen no se representa en este modelo. Restricción que el diagrama no expresa: cuando una idea tiene un usuario que la publica, ese usuario debe pertenecer al cliente que la propone.

- **Resolución del Informe Cuatrimestral (Resuelto):** Para cubrir las HU-20, HU-21 y HU-25 sin sobre-complejizar el modelo con entidades de reporte, se incorporaron los atributos cuatrimestre, estado y respuestaFormal [0..1] directamente sobre la entidad Idea.

- **Exclusiones por alcance (Resuelto):** Se omitieron las entidades de Gestión de Incidentes (HU-01 a HU-03) y Rentabilidad por Producto (HU-22) por encontrarse fuera del alcance acordado.

- **Pendiente de validación:** Confirmar si la tarifa para calcular /costoAcumulado en Proyecto depende exclusivamente de Empleado.costoHora o si varía según el atributo ImputacionHoras.tipoHora (por ejemplo, horas extra vs. horas normales).
