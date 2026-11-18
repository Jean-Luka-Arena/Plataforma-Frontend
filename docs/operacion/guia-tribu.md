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

El recorrido de negocio previsto debe conectar las responsabilidades de ambos squads:

1. El usuario consulta el catálogo de productos del Squad 9.
2. El usuario crea o selecciona un producto y su versión, según las funcionalidades disponibles.
3. El usuario accede a las funcionalidades de gestión operativa del Squad 7.
4. El usuario consulta la información de implementación asociada al producto, si el contrato de integración lo permite.

Los pasos que dependan de funcionalidades o endpoints todavía no implementados deben considerarse pendientes de validación. El recorrido detallado se mantiene en `docs/integracion/recorrido-mvp.md`.

## 7. Pendientes

Antes de considerar completa la integración, se debe:

- Confirmar las URLs públicas de los backends de ambos squads.
- Validar los contratos HTTP/JSON con los equipos responsables.
- Confirmar la configuración de CORS.
- Actualizar `config.json` con los datos reales acordados.
- Ejecutar las pruebas E2E correspondientes al recorrido de negocio.
- Registrar los resultados y los problemas encontrados.

## 8. Documentación relacionada

- `docs/vision/vision-tribu.md`: visión del producto.
- `docs/analisis/modelo-dominio.md`: modelo de dominio.
- `docs/arquitectura/api-integracion.md`: contratos de integración.
- `docs/arquitectura/c4-contenedores.md`: arquitectura de contenedores.
- `docs/integracion/recorrido-mvp.md`: recorrido del MVP.
