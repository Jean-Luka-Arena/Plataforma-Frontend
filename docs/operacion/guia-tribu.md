# Guía operativa de la Tribu D

## 1. Objetivo

Esta guía describe cómo trabajar con el frontend compartido, los módulos de los Squads 7 y 9 y los documentos de integración de la Plataforma PSA — Gestión Operativa y de Productos.

El objetivo es facilitar el trabajo coordinado entre ambos squads y mantener una experiencia integrada para las personas usuarias.

## 2. Responsabilidades de los squads

### Squad 7: Gestión Operativa

Es responsable de las funcionalidades relacionadas con:

- Gestión de proyectos.
- Asignaciones e imputación de horas.
- Tareas de implementación.
- Informes de implementación por producto.

### Squad 9: Productos

Es responsable de las funcionalidades relacionadas con:

- Catálogo de productos.
- Versiones de productos.
- Clientes asociados a las versiones.
- Portal de ideas.

## 3. Organización del frontend compartido

El frontend compartido se encuentra en la raíz del repositorio de la Tribu D.

Los archivos principales son:

- `index.html`: estructura de la interfaz.
- `styles.css`: estilos visuales.
- `app.js`: comportamiento de la interfaz.
- `config.json`: configuración de la tribu y de los backends.

Los cambios en la interfaz deben respetar las responsabilidades de ambos squads y mantener coherencia con la visión del producto.

## 4. Contrato de integración

Los squads deben acordar y documentar los contratos HTTP/JSON antes de conectar las funcionalidades del frontend con los backends.

Para cada endpoint de negocio se debe registrar:

- Método HTTP y ruta.
- Parámetros y cuerpo de la solicitud.
- Respuesta esperada y códigos HTTP.
- Errores posibles.
- Requisitos de autenticación y CORS, cuando correspondan.

No deben inventarse rutas, respuestas ni URLs. Si un contrato todavía no está confirmado, debe identificarse como pendiente en `docs/arquitectura/api-integracion.md`.

## 5. Verificación del frontend

Después de modificar la interfaz, ejecutar la prueba estructural:

```bash
npm run test:e2e:estructura
```

Esta prueba verifica la estructura y los controles previstos en el frontend. No demuestra por sí sola que los backends estén conectados ni que el recorrido de negocio funcione de extremo a extremo.

## 6. Recorrido de integración

El recorrido de negocio conecta las responsabilidades de ambos squads:

1. El usuario consulta el catálogo de productos y el portal de ideas del Squad 9.
2. El usuario consulta los empleados en el módulo del Squad 7.
3. El usuario registra un proyecto de implementación en el Squad 7, vinculando un cliente con una versión de producto del Squad 9.
4. El usuario consulta los proyectos, gestiona sus tareas e imputa horas en el Squad 7.

El recorrido detallado se mantiene en `docs/integracion/recorrido-mvp.md`.

## 7. Estado y mantenimiento de la integración

Las URLs públicas están configuradas en `config.json`:

- Frontend: `https://psa-web.onrender.com`.
- Backend del Squad 7: `https://two026-2c-tpg-squad-7.onrender.com`.
- Backend del Squad 9: `https://productos-psa.onrender.com`.

Ambos backends permiten por CORS el origen del frontend publicado (comprobado el 29/11/2026). Las pruebas E2E del recorrido se ejecutaron contra ese frontend el 28/11/2026; los resultados están en `entregas/integracion-02.md`.

Después de cada despliegue del frontend o de un backend, ejecutar desde la raíz del repositorio:

```bash
python3 scripts/smoke_mvp.py
TRIBU_FRONTEND_URL=https://psa-web.onrender.com npm run test:e2e:mvp
TRIBU_FRONTEND_URL=https://psa-web.onrender.com npm run test:e2e:squad7
```

El smoke comprueba la disponibilidad y el CORS de las consultas de health, pero no prueba el recorrido de negocio. Las pruebas E2E crean y modifican datos reales.

Si cambia el dominio del frontend, hay que actualizar `config.json` y el CORS de ambos backends.

## 8. Documentación relacionada

- `docs/vision/vision-tribu.md`: visión del producto.
- `docs/analisis/modelo-dominio.md`: modelo de dominio.
- `docs/arquitectura/api-integracion.md`: contratos de integración.
- `docs/arquitectura/c4-contenedores.md`: arquitectura de contenedores.
- `docs/integracion/recorrido-mvp.md`: recorrido del MVP.
