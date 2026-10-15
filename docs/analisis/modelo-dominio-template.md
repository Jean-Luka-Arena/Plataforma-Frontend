# Modelo de dominio de la tribu

## Alcance del modelo

Modelar el dominio completo del producto integrado. Este es el modelo canónico de la solución; los modelos de Squad detallan cada módulo y no reemplazan la vista global.

## Fuentes consolidadas

| Squad | Repositorio | Commit o PR revisado | Fecha | Decisiones o diferencias resueltas |
| --- | --- | --- | --- | --- |
| NN | URL del repositorio | SHA o PR | AAAA-MM-DD | Vocabulario y límites reconciliados |

## Alcance y conceptos

Describir conceptos, atributos, asociaciones y reglas que atraviesan el producto completo. Incorporar también conceptos locales relevantes para comprender relaciones entre módulos; referenciar el detalle del Squad cuando corresponda.

## Asociaciones y límites de módulo

| Concepto o relación | Módulo responsable | Squad | Contrato o decisión de integración |
| --- | --- | --- | --- |
| Nombre del concepto | Nombre del módulo | NN | API, evento o acuerdo |

## Diagrama

El diagrama conceptual editable vive en `docs/analisis/modelo-dominio.puml`. Debe representar el modelo completo y mantener nombres consistentes con los modelos de Squad revisados.

## Instancias y trazabilidad

Incluir instancias concretas que permitan comprobar relaciones y cardinalidades relevantes. Vincular decisiones del modelo con `docs/vision/vision-tribu.md`, `docs/integracion/recorrido-mvp.md`, `docs/arquitectura/api-integracion.md` y las revisiones fuente de Squad.

## Decisiones y pendientes

Registrar discrepancias entre módulos, resolución adoptada y dudas que siguen abiertas.
