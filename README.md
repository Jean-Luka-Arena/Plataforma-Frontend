# Plataforma PSA — Frontend Integrado (Tribu D)

![Status](https://img.shields.io/badge/Estado-En%20desarrollo-blue)
![Deploy](https://img.shields.io/badge/Deploy-Render-46E3B7?logo=render&logoColor=white)

Interfaz web unificada desarrollada como parte de un trabajo práctico de **Ingeniería de Software**. El objetivo del proyecto fue que dos *squads* distintos construyeran de forma independiente el backend de su módulo de dominio, para luego integrar y consumir ambos servicios desde un único frontend compartido. Después continué el proyecto por mi cuenta y le sumé un tercer módulo, **Mesa de Ayuda**.

## Demo en vivo

Podés probar la aplicación desplegada acá:

* **Frontend (Static Site):** [https://psa-web-vula.onrender.com](https://psa-web-vula.onrender.com)

> **Nota sobre el tiempo de carga inicial:** Los backends están alojados en el plan gratuito de Render, por lo que entran en reposo tras 15 minutos sin tráfico. Si la primera consulta tarda entre 50 y 60 segundos en responder, es simplemente el servicio "despertando".

---

## El problema y cómo lo soluciona este proyecto

### ¿De dónde surge el problema?
En organizaciones de software como PSA, las áreas de **Productos** e **Implementaciones** suelen trabajar de forma fragmentada: las ideas de nuevas funcionalidades, los catálogos de versiones y la ejecución operativa de los proyectos terminan dispersos en distintas herramientas o planillas sin trazabilidad. Esto dificulta saber qué productos y versiones existen, qué piden los usuarios y cómo se vincula eso con los proyectos, tareas y empleados que llevan adelante las implementaciones.

### ¿Cómo lo soluciona la Plataforma PSA?
Este proyecto propone un **ecosistema modular y desacoplado** que centraliza la operación en una sola interfaz web, manteniendo la independencia de cada dominio:

* **Catálogo y evolución de productos centralizados (Squad 9):** Permite dar de alta productos y sus versiones, además de ofrecer un *Portal de Ideas* donde se pueden buscar, votar y publicar sugerencias de funcionalidades para priorizar con criterio.
* **Gestión operativa estructurada (Squad 7):** Ordena el ciclo de vida de los proyectos de implementación, sus tareas y la asignación de empleados, asegurando integridad en los datos.
* **Soporte a clientes (Mesa de Ayuda):** Registra incidentes sobre un producto, versión y cliente, los prioriza por severidad y SLA y conserva su historial.
* **Experiencia unificada para el usuario:** Al consumir los tres backends desde un mismo frontend, se elimina la fricción de saltar entre sistemas aislados y se deja la puerta abierta a sumar nuevos módulos sin reescribir lo que ya funciona.

---

## Arquitectura y módulos

El sistema sigue una arquitectura desacoplada donde el frontend estático consume tres APIs REST independientes. Las de Productos e Implementaciones se configuran en `config.json` y la de Mesa de Ayuda, en `mesa-ayuda.js`.

| Módulo | Squad | Responsabilidad | Backend en Render | Health Check |
| :--- | :--- | :--- | :--- | :--- |
| **Productos** | **Squad 9** *(integrado por mí)* | Catálogo de productos, versiones y portal de ideas. | `https://productos-backend-u4gs.onrender.com` | `/api/health` |
| **Gestión Operativa de Proyectos e Implementaciones** | **Squad 7** | Gestión de proyectos, tareas, empleados y ciclo de vida de implementaciones. | `https://implementaciones-backend.onrender.com` | `/api/health` |
| **Mesa de Ayuda** ([repositorio](https://github.com/Jean-Luka-Arena/Mesa-ayuda-Backend)) | Proyecto personal | Incidentes, SLA, asignación e historial. | `https://mesa-ayuda-backend-9l39.onrender.com` | `/api/health` |

---

## Stack tecnológico

* **Frontend:** HTML5, CSS3, JavaScript (Vanilla), servido como sitio estático.
* **Backends:** Java 21, Spring Boot, Gradle, PostgreSQL y migraciones con Flyway.
* **Infraestructura (Free Tier):**
  * **Base de datos:** Neon (PostgreSQL serverless).
  * **Hosting (Backends y Frontend):** Render.
* **Pruebas:** Playwright (tests E2E en el repositorio del frontend).

---

## Estructura principal del proyecto

```text
├── index.html          # Estructura principal de la aplicación
├── app.js              # Lógica de interfaz y consumo de APIs
├── styles.css          # Estilos de la plataforma
├── mesa-ayuda.js       # Pantallas y API de Mesa de Ayuda
├── config.json         # URLs de Productos e Implementaciones
├── config.example.json # Plantilla de configuración
├── assets/             # Logos y favicon
└── tests/e2e/          # Pruebas end-to-end con Playwright
```