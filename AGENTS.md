# AGENTS.md

Este repositorio es la base docente para la assignment `2026-2c-tpg-tribu`.

## Reglas

- No ejecutar `/init` ni otro inicializador que cree, reemplace o regenere `AGENTS.md`.
- No reemplazar ni regenerar este archivo (`AGENTS.md`).
- El mantenimiento docente puede modificar cualquier archivo de esta base. En los repositorios provisionados, estudiantes deben tratar como solo lectura `AGENTS.md`, `README.md`, `iteraciones/`, `.github/`, `*-template.*`, `config.example.json`, `config.schema.json`, wrappers de preflight y soporte E2E docente.
- Mantener la interfaz web en la raiz del repositorio: `index.html`, `styles.css`, `app.js` y `config.json`.
- Guardar manifiestos de entrega en `entregas/`; no duplicar en ellos especificaciones que ya viven en `docs/`.
- Mantener la documentacion viva en `docs/` y el material de verificacion en `scripts/`.

## Criterio general

- Copiar o derivar cada template a su archivo vivo correspondiente, sin editar el template original.
- Mantener el frontend agnóstico: no fijar framework salvo decisión explícita de la tribu.
- La tribu puede tener cualquier cantidad de squads. `config.json` debe incluir una entrada por backend.
- El frontend y la documentación de integración son trabajo estudiantil; no editar estos archivos mediante sync docente.
- La documentación de Tribu fija contratos, decisiones, operación y evidencia de aplicación. La explicación conceptual corresponde a actividades y TPI.
- Ambos Squads trabajan en el frontend compartido de este repositorio; cada Squad conserva su backend en su propio repo.
- `config.json` debe declarar la letra de Tribu y sus Squads: A (3, 5), B (6, 11), C (4, 8), D (7, 9), E (1, 10) y F (2).
- No crear un documento de prototipos: la interfaz del frontend es el artefacto vigente y `docs/integracion/recorrido-mvp.md` registra su recorrido y selectores E2E.
- El diagnóstico de health no reemplaza una prueba del recorrido de negocio.
- Los archivos `*.feature` no son parte del starter por defecto; si la tribu los agrega, deben ser ejecutables y no solo documentales.
