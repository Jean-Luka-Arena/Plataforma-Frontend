# Historias de usuario — Tribu D

Backlog unificado de la **Tribu D** (Plataforma PSA — Gestión Operativa y de Productos), producto de la integración de capacidades entre el **Squad 7** (Control de proyectos, horas e implementaciones) y el **Squad 9** (Catálogo de productos, versiones y portal de ideas).

---

## 1. Backlog en alcance del MVP (21 Historias)

El MVP consensuado para la plataforma integrada abarca exactamente 21 historias de usuario distribuidas entre ambos squads:

| ID | Historia | Evidencia principal | Épica | Squad |
| :---: | --- | --- | --- | :---: |
| **HU-04** | Como empleado asignado a un proyecto, quiero imputar las horas que trabajé en ese proyecto, para registrar el esfuerzo invertido. | RF-06, RN-03, RN-04, RNF-01, Minuta Finanzas 2026-09-24; Minuta Implementaciones 2026-09-24 | Control de proyectos y tiempos | 7 |
| **HU-05** | Como Gerente de Operaciones, quiero consultar el resumen de horas y costos de un proyecto, para detectar desvíos operativos. | RF-07, RNF-03, RNF-04, Minuta Operaciones 2026-09-17; Minuta Finanzas 2026-09-24 | Control de proyectos y tiempos | 7 |
| **HU-06** | Como Gerente de Operaciones, quiero registrar un proyecto de implementación, para contar con un proyecto al cual asignar empleados y cargar tareas. | RF-11, Minuta Operaciones 2026-09-17; Minuta Implementaciones 2026-09-24 | Control de proyectos y tiempos | 7 |
| **HU-07** | Como Gerente de Operaciones, quiero asignar un empleado a un proyecto, para habilitarlo a imputar horas en él. | RF-13, Minuta Finanzas 2026-09-24; Minuta Implementaciones 2026-09-24 | Control de proyectos y tiempos | 7 |
| **HU-08** | Como Gerente de Implementaciones, quiero dar de alta una tarea en una implementación con su responsable y su tiempo estimado, para planificar el esfuerzo de la implementación. | RF-14, Minuta Product Owner 2026-10-15 | Gestión de implementaciones | 7 |
| **HU-09** | Como Gerente de Implementaciones, quiero consultar un reporte de implementaciones por producto, para tomar decisiones. | RF-16, Minuta Product Owner 2026-10-15 | Gestión de implementaciones | 7 |
| **HU-10** | Como Gerente de Productos, quiero dar de alta un producto en el catálogo, para tener un registro único de lo que PSA ofrece. | RF-05, HD-02, Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-11** | Como Gerente de Productos, quiero dar de alta una versión de un producto, para reflejar su evolución en el catálogo. | RF-06, RN-02, HD-02, Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-12** | Como Gerente de Productos, quiero deprecar una versión de un producto, para que el catálogo refleje cuáles siguen vigentes. | RF-07, RN-02, HD-02, Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-13** | Como Gerente de Productos, quiero programar la fecha de lanzamiento de una versión, para coordinar los lanzamientos con el área de Marketing. | RF-09, Minuta Productos 2026-09-24; Minuta Marketing 2026-09-24 | Catálogo de productos | 9 |
| **HU-14** | Como Gerente de Productos, quiero asociar un cliente a la versión de un producto que usa, para saber quién tiene cada versión. | RF-08, HD-03, Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-15** | Como Gerente de Productos, quiero consultar qué clientes tienen cada versión de un producto, para tomar decisiones sin pedirle el dato a otra área. | RF-09, HD-03, Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-16** | Como Gerente de Marketing, quiero consultar las versiones de un producto con su fecha de release programada, para planificar mis actividades de difusión. | RF-12, Minuta Marketing 2026-09-24; Minuta Productos 2026-09-24 | Catálogo de productos | 9 |
| **HU-17** | Como Gerente de Marketing, quiero registrar el canal de captación por el que llegó cada cliente al darlo de alta, para conocer por qué canales llegan los clientes a PSA. | RF-10, Minuta Marketing 2026-09-24 | Gestión de clientes | 7 |
| **HU-18** | Como Cliente, quiero publicar una idea de funcionalidad en el portal, para que PSA conozca lo que necesito. | RF-01, HD-01, Minuta Productos 2026-09-24 | Portal de ideas | 9 |
| **HU-19** | Como Usuario de un Cliente, quiero votar una idea publicada en el portal, para respaldar los pedidos que también me sirven a mí. | RF-02, RN-03, HD-01, Minuta Productos 2026-09-24; Minuta Productos 2026-10-22 | Portal de ideas | 9 |
| **HU-20** | Como Gerente de Productos, quiero consultar las dos ideas con más votos de cada cuatrimestre, para priorizar con datos objetivos. | RF-03, RN-01, HD-01, Minuta Productos 2026-09-24 | Portal de ideas | 9 |
| **HU-21** | Como Gerente de Productos, quiero elaborar el informe cuatrimestral de ideas con la respuesta formal a cada idea evaluada, para dejar registrada la decisión sobre cada pedido. | RF-04, RN-01, HD-01, Minuta Productos 2026-09-24 | Portal de ideas | 9 |
| **HU-23** | Como Gerente de Implementaciones, quiero modificar una tarea de una implementación (responsable, tiempo estimado o tiempo real), para mantener actualizado el estimado vs real. | RF-14, Minuta Product Owner 2026-10-15 | Gestión de implementaciones | 7 |
| **HU-24** | Como Gerente de Implementaciones, quiero dar de baja una tarea de una implementación, para que el plan refleje solo el trabajo vigente. | RF-14, Minuta Product Owner 2026-10-15 | Gestión de implementaciones | 7 |
| **HU-25** | Como Gerente de Productos, quiero presentar el informe cuatrimestral de ideas ya elaborado, para que cada pedido evaluado reciba su respuesta formal. | RF-04, RN-01, HD-01, Minuta Productos 2026-09-24 | Portal de ideas | 9 |

---

## 2. Historias priorizadas (Primer corte demostrable del MVP)

Se seleccionaron **6 historias clave** (3 por eje funcional) para conformar el primer corte demostrable con escenarios BDD (Gherkin) ejecutables en ambos backends:

| ID | Squad | Motivo de prioridad | Feature esperado |
| :---: | :---: | --- | --- |
| **HU-04** | Squad 7 | Necesidad crítica de registrar y unificar las horas cargadas por empleado y proyecto para costos y facturación. | `src/test/resources/features/HU-04.feature` (Squad 7) |
| **HU-05** | Squad 7 | Resuelve la falta de previsibilidad y permite detectar desvíos de costos acumulados sin intermediación informal. | `src/test/resources/features/HU-05.feature` (Squad 7) |
| **HU-10** | Squad 9 | Punto de entrada del catálogo; sin productos registrados no hay versiones ni proyectos de implementación vinculables. | `src/test/resources/features/HU-05.feature` (Squad 9, donde es la HU-05) |
| **HU-11** | Squad 9 | Completa el circuito base del catálogo y habilita la trazabilidad del ciclo de vida y deprecación de versiones (RN-02). | `src/test/resources/features/HU-06.feature` (Squad 9, donde es la HU-06) |
| **HU-18** | Squad 9 | Punto de entrada del portal de ideas; permite canalizar pedidos formales de clientes sobre productos del catálogo. | `src/test/resources/features/HU-01.feature` (Squad 9, donde es la HU-01) |
| **HU-19** | Squad 9 | Completa el circuito del portal y fundamenta la priorización comunitaria mediante votos únicos por usuario (RN-03). | `src/test/resources/features/HU-02.feature` (Squad 9, donde es la HU-02) |

El Squad 9 numera las historias según su propio backlog. Por eso las HU-10, HU-11, HU-18 y HU-19 de la tribu corresponden, respectivamente, a las HU-05, HU-06, HU-01 y HU-02 del Squad 9, y los archivos `.feature` llevan la numeración del Squad.

---

## 3. Historias excluidas del MVP (Trazabilidad y justificación)

Para preservar la trazabilidad numérica con los repositorios origen de cada Squad y explicar la ausencia de las numeraciones intermedias, se documentan las historias que quedaron fuera del alcance acordado:

| ID | Historia original | Motivo de exclusión del MVP de Tribu | Resolución |
| :---: | --- | --- | --- |
| **HU-01** | *Registrar incidente (Help Desk)* | Pertenece al módulo Mesa de Ayuda. El MVP conjunto prioriza el flujo transaccional de Proyectos e Implementaciones articulado con el Catálogo de Productos. | Excluida del MVP. No se modela en el MDD ni se implementa en esta iteración. |
| **HU-02** | *Priorizar incidentes según severidad y SLA* | Módulo Mesa de Ayuda. Fuera del recorte operativo de la integración. | Excluida del MVP. |
| **HU-03** | *Consultar historial de un incidente* | Módulo Mesa de Ayuda. Fuera del recorte operativo de la integración. | Excluida del MVP. |
| **HU-22** | *Ver rentabilidad por producto* | Depende de la integración con ingresos de sistemas contables y modelos de atribución aún no definidos en la organización (D-05). | Excluida del MVP. Se posterga para una fase posterior. |

---

## 4. Criterios de calidad

- **Alineación INVEST y QUS:** Todas las historias describen necesidad y valor de negocio sin referenciar elementos técnicos de interfaz de usuario.
- **Correspondencia 1:1:** Cada historia priorizada cuenta con su archivo de especificación de comportamiento `.feature` redactado en español (`# language: es`).
- **Trazabilidad cruzada:** Todas las historias se encuentran perfectamente mapeadas en `docs/vision/vision-tribu.md` y en las entidades y relaciones del `docs/analisis/modelo-dominio.md`.

