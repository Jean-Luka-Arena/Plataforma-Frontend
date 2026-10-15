# Guía operativa de la tribu

## Proceso de trabajo

1. Acordar el alcance del corte y las responsabilidades de cada Squad en el frontend compartido y sus backends.
2. Trabajar en un branch de integración para cada corte.
3. Mantener el frontend y la documentación alineados con los backends reales.
4. Revisar en conjunto las URLs públicas, el estado de los servicios y la evidencia de demo antes de cerrar cada corte.

## Modelo de dominio

- El archivo canónico del modelo de dominio es `docs/analisis/modelo-dominio.puml`.
- `docs/analisis/modelo-dominio.md` se usa para explicar el recorte, los inputs y la trazabilidad.
- El diagrama debe seguir el estilo conceptual de PlantUML: solo conceptos del negocio, relaciones y cardinalidades.
- Si se exporta una imagen, usarla como apoyo visual, no como fuente de verdad.

## Configuracion

Usar `config.example.json` como referencia de estructura. `config.schema.json` valida `schemaVersion`, la tribu, la URL del frontend y una lista de uno o más backends. Cada entrada identifica el Squad, su módulo, URL base y endpoint de health. Health informa disponibilidad; no sustituye el recorrido de negocio. En desarrollo local, `scripts/dev-integration.sh` usa los IDs y Squads declarados para enrutar los servicios.

## Desarrollo local

- Levantar solo el frontend con `scripts/dev-server.sh`.
- Levantar el entorno integrado local con `scripts/dev-integration.sh` cuando se quiera ver el front y los backends asignados en un mismo origen.
- Instalar las dependencias E2E con `npm ci`.
- Probar la experiencia integrada contra el entorno desplegado con `npm run test:e2e:mvp`.

## Verificaciones

- Ejecutar `npm run test:e2e:estructura` para validar navegación y controles declarados.
- Ejecutar `npm run test:e2e:mvp` para recorrer la experiencia desde el frontend y alcanzar los backends asignados.
- Usar los healthchecks y CORS como diagnóstico; no reemplazan la prueba de negocio.
- Validar CORS para cada backend configurado, no una cantidad fija de servicios.

## Despliegue

- El frontend y los backends deben estar expuestos por HTTPS.
- El proveedor puede ser cualquiera que tenga capa gratuita útil y permita servir el MVP.
- El equipo debe documentar en la tribu la URL pública de cada servicio y cualquier límite de la capa gratuita.

## Demo

- Ejecutar el smoke antes de presentar.
- Mostrar el recorrido principal completo del MVP.
- Tener una respuesta preparada si un servicio gratuito tarda en despertar.

## Problemas frecuentes

- La configuración apunta a URLs viejas.
- El backend no permite el origin del frontend.
- El endpoint de salud responde, pero no responde JSON útil.
- La demo se rompe porque el frontend no fue desplegado con el mismo origin que la config.
