# Visión de la tribu

## Nombre de la tribu

**Plataforma PSA — Gestión Operativa y de Productos.** Producto integrado de Praxis Systems Argentina (PSA) que unifica, en una única experiencia, el control de proyectos e implementaciones, el catálogo de productos y el portal de ideas. Esa identidad es la que aparece en el frontend, la documentación y la demo.

## Problema u oportunidad

PSA gestiona hoy sus pilares operativos con canales e informes informales y con herramientas heterogéneas, y esos silos de información impiden una visión consolidada. Esto se manifiesta en tres problemas:

- **Horas y costos dispersos.** No existe una fuente única de las horas cargadas por proyecto, lo que dificulta la liquidación, los costos y la facturación, y produce sobreestimaciones optimistas y falta de previsibilidad en las fechas.
- **Sin registro único de qué ofrece PSA.** No hay una vista consolidada de productos, versiones, fechas de release y clientes por versión; el Gerente de Productos depende de otras áreas para obtener ese dato y los cambios de fecha de release afectan la coordinación con Marketing.
- **Pedidos de funcionalidades sin un lugar visible.** Los clientes no tienen una instancia donde los usuarios de los clientes respalden un pedido con su voto, por lo que los pedidos no son comparables y el Gerente de Productos prioriza sin datos objetivos.

La oportunidad es resolver estos problemas en un único producto, que además permite aplicar la estrategia *Eat Your Own Dog Food*: validar la plataforma dentro de PSA y luego comercializarla. Por eso el modelo de producto no asume a PSA como única empresa dueña de los productos.

Participan dos módulos, cada uno a cargo de un squad. **Gestión Operativa de Proyectos e Implementaciones (Squad 7)** aporta proyectos, horas e implementaciones. **Productos (Squad 9)** aporta el catálogo de productos y versiones, los clientes por versión y el portal de ideas. Ambos comparten la visión del producto, el frontend y los datos de referencia de productos y clientes.

## Resumen ejecutivo

El MVP de la Plataforma PSA permite a las áreas operativas y de Productos de PSA, y a sus clientes, imputar horas por empleado en proyectos a los que están asignados y consultar horas y costos acumulados, planificar las tareas de cada implementación, mantener un catálogo único de productos, versiones y clientes por versión, y publicar y votar ideas de funcionalidad para priorizar con datos objetivos. Lo usan empleados, Gerencia de Operaciones, Gerencia de Implementaciones, Gerencia de Productos, Gerencia de Marketing y Clientes.

Los dos backends forman parte del mismo producto porque comparten el dominio: una implementación se hace sobre un producto del catálogo para un cliente, y las decisiones de Operaciones, Productos y Marketing dependen de los mismos datos. El recorte de la versión inicial es un backlog de 21 historias de usuario, de las cuales se priorizan seis para el primer corte demostrable: horas y costos de proyectos (HU-04 y HU-05), alta de productos y versiones (HU-10 y HU-11) y el circuito mínimo del portal de ideas (HU-18 y HU-19).

## Alcance del MVP

**Entra en el MVP integrado:**

- **Proyectos y horas:** registrar proyectos de implementación, asignar empleados, imputar horas solo en proyectos a los que el empleado está asignado y consultar el resumen de horas y costos, con acceso restringido a perfiles gerenciales (HU-04 a HU-07).
- **Implementaciones:** dar de alta, modificar y dar de baja tareas con responsable, tiempo estimado y tiempo real, y consultar un reporte de implementaciones por producto (HU-08, HU-09, HU-23, HU-24).
- **Catálogo de productos:** dar de alta productos y versiones, deprecar versiones conservando su historial, programar fechas de lanzamiento y consultar versiones y fechas de release (HU-10 a HU-13, HU-16).
- **Clientes por versión:** asociar clientes a las versiones que usan, consultar qué clientes tiene cada versión y registrar el canal de captación de cada cliente (HU-14, HU-15, HU-17).
- **Portal de ideas:** publicar ideas, votarlas, consultar las dos ideas con más votos de cada cuatrimestre, elaborar el informe cuatrimestral y presentarlo (HU-18 a HU-21, HU-25).
- **Transversal:** API documentada en ambos backends, que prepara su uso futuro por agentes de inteligencia artificial.

**Primer corte con escenarios Gherkin:** HU-04, HU-05, HU-10, HU-11, HU-18 y HU-19.

**Queda afuera del MVP:**

- Gestión de incidentes de Mesa de Ayuda (registro, priorización, historial y alertas de SLA).
- Rentabilidad por producto y su dashboard, porque depende de ingresos que están en Finanzas y de una atribución de ingresos que no está definida.
- Notificaciones automáticas a Marketing por cambios de fecha de release; en el MVP Marketing consulta las fechas programadas.
- Implementación de agentes de inteligencia artificial.
- Visualización de la distribución del personal y exportación de proyectos a Microsoft Project.
- Módulos contables, facturación electrónica y liquidación de sueldos, que se mantienen en sistemas externos.
- Métricas de éxito de producto, etapas previas del ciclo de vida de una idea, gestión de roadmaps y requerimientos, y discontinuación completa de un producto.

**Decisiones que quedan para una iteración posterior:**

- Integración con los sistemas de facturación e ingresos y egresos existentes.
- Soporte multiempresa de productos más allá del modelo genérico.
- Historias fuera del primer corte (HU-06 a HU-09, HU-12 a HU-17, HU-20, HU-21, HU-23 a HU-25), cuyos escenarios se escriben cuando se prioricen.

## Integracion con los squads

| Squad   | Módulo                                            | Capacidad del producto                                                                                                                                               | Contrato expuesto                                                                                                                                                                                        |
|---------|---------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Squad 7 | Gestión Operativa de Proyectos e Implementaciones | Proyectos, asignación e imputación de horas; consulta de horas y costos; tareas de implementación y reporte por producto (HU-04 a HU-09, HU-23, HU-24).              | API documentada del backend, accesible desde una URL pública, consumida por el frontend compartido.                                                                                                      |
| Squad 9 | Productos                                         | Catálogo de productos y versiones, fechas de release, clientes por versión, registro de clientes y portal de ideas con informe cuatrimestral (HU-10 a HU-21, HU-25). | API documentada del backend, accesible desde una URL pública, consumida por el frontend compartido. Expone los productos y versiones que el reporte de implementaciones por producto necesita consultar. |

## Criterios de exito

- La tribu puede mostrar una única experiencia de usuario.
- Todos los backends responden desde URLs públicas.
- Al menos un recorrido de negocio integrado usa los módulos participantes: el Gerente de Productos da de alta un producto y una versión, y el Gerente de Operaciones registra un proyecto de implementación sobre esa versión (HU-10, HU-11 y HU-06).
- El frontend consume las APIs sin problemas de CORS.
- La demo se puede reproducir con un smoke test simple.
- Las horas trabajadas se registran solo en proyectos activos a los que el empleado está asignado y se pueden consultar consolidadas con sus costos (HU-04 y HU-05).
- Productos y Marketing comparten una visión unificada del catálogo, las versiones y las fechas de release, y el Gerente de Productos consulta los clientes de cada versión sin pedir el dato a otra área.
- Un Cliente publica una idea y un usuario de un cliente la vota, y el sistema rechaza el voto duplicado del mismo usuario sobre la misma idea (HU-18 y HU-19).
- Los escenarios Gherkin de las seis historias priorizadas se ejecutan con Cucumber JVM.

El frontend compartido de este repositorio es la única interfaz del producto. Ambos Squads colaboran sobre él y conservan sus backends en sus repositorios.

## Dudas y definiciones resueltas

- **Límites de módulo (Resuelto):** Squad 9 es dueño del Catálogo de productos, versiones y Portal de ideas. Squad 7 es dueño del Control de proyectos, imputación de horas e Implementaciones.
- **Identidad de Squads (Resuelto):** La Tribu D está conformada por el Squad 7 y el Squad 9.
- **Sistemas externos:** Revisar si el MVP necesita integrarse con algún sistema externo adicional, además de los sistemas de facturación e ingresos y egresos ya identificados.
- **Soporte multiempresa:** Definir si el soporte multiempresa de productos debe resolverse en fases posteriores al MVP.
- **Portal de ideas:** Confirmar si los usuarios de cualquier cliente pueden publicar y votar ideas sin validación previa, y definir cómo se desempata entre ideas con los mismos votos.
- **Tiempo real de tareas:** Definir si el tiempo real de una tarea de implementación sale de las horas imputadas.
