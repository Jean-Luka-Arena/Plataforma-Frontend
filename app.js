const CONFIG_URL = "./config.json";
const HEALTH_INTERVAL_MS = 30000;
const EMPLEADOS_PATH = "api/empleados";
const PROYECTOS_PATH = "api/proyectos";
const SQUAD_OPERACIONES = 7;

let cachedConfig = null;
let healthInFlight = null;

async function getConfig() {
  if (!cachedConfig) {
    const response = await fetch(CONFIG_URL, { cache: "no-store" });
    if (!response.ok) throw new Error("No se pudo cargar config.json");
    cachedConfig = await response.json();
  }
  return cachedConfig;
}

async function getBackendUrl(squad, path) {
  const config = await getConfig();
  const backend = config.backends.find((item) => item.squad === squad);
  if (!backend) throw new Error(`No hay un backend configurado para el Squad ${squad}`);
  const baseUrl = backend.baseUrl.endsWith("/") ? backend.baseUrl : `${backend.baseUrl}/`;
  return new URL(path.replace(/^\/+/, ""), baseUrl);
}

function renderHeaderStatus(container, items) {
  container.innerHTML = items.map(({ label, state, tone, detail }) =>
    `<span class="status-chip status-chip--${tone}" title="${escapeHtml(detail)}"><small>${escapeHtml(label)}</small><strong>${escapeHtml(state)}</strong></span>`
  ).join("");
}

function renderHeaderLoading(container) {
  if (!cachedConfig) return;
  renderHeaderStatus(container, cachedConfig.backends.map((backend) => ({
    label: `Squad ${backend.squad}`,
    state: "Consultando…",
    tone: "pending",
    detail: `Consultando healthcheck de ${backend.id}`
  })));
}

function renderHeaderChecks(container, checks) {
  renderHeaderStatus(container, checks.map(({ backend, ok, detail }) => ({
    label: `Squad ${backend.squad}`,
    state: ok ? "Disponible" : "Revisar",
    tone: ok ? "ok" : "error",
    detail: `${backend.id}: ${detail}`
  })));
}

function renderHeaderError(container, error) {
  if (!cachedConfig) {
    container.innerHTML = "";
    return;
  }
  renderHeaderStatus(container, cachedConfig.backends.map((backend) => ({
    label: `Squad ${backend.squad}`,
    state: "Revisar",
    tone: "error",
    detail: `${backend.id}: ${error.message}`
  })));
}

async function checkBackends() {
  if (!healthInFlight) {
    healthInFlight = (async () => {
      const config = await getConfig();
      return Promise.all(config.backends.map(async (backend) => {
        try {
          const url = new URL(backend.healthPath || "/api/health", backend.baseUrl);
          const response = await fetch(url, { mode: "cors", signal: AbortSignal.timeout(5000) });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const body = await response.json();
          return { backend, ok: true, detail: body.status || "Disponible" };
        } catch (error) {
          return { backend, ok: false, detail: error.message || "No disponible" };
        }
      }));
    })().finally(() => {
      healthInFlight = null;
    });
  }
  return healthInFlight;
}

async function getEmpleados() {
  const url = await getBackendUrl(SQUAD_OPERACIONES, EMPLEADOS_PATH);
  const response = await fetch(url, { mode: "cors", signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const empleados = await response.json();
  if (!Array.isArray(empleados)) throw new Error("La respuesta del Squad 7 no es una lista de empleados");
  return empleados;
}

function renderEmpleados(empleados, body, tabla, estado) {
  if (empleados.length === 0) {
    body.innerHTML = "";
    tabla.hidden = true;
    estado.className = "";
    estado.textContent = "No hay empleados disponibles.";
    return;
  }
  body.innerHTML = empleados.map((empleado) => `<tr>
      <td>${escapeHtml(empleado.legajo)}</td>
      <td>${escapeHtml(empleado.nombre)}</td>
      <td>${escapeHtml(empleado.costoHora ?? "—")}</td>
    </tr>`).join("");
  tabla.hidden = false;
  estado.className = "";
  estado.textContent = `${empleados.length} empleado${empleados.length === 1 ? "" : "s"} cargado${empleados.length === 1 ? "" : "s"}.`;
}

function validarAltaProyecto(formData) {
  const nombre = String(formData.get("nombre") || "").trim();
  const clienteCodigo = String(formData.get("clienteCodigo") || "").trim();
  const productoCodigo = String(formData.get("productoCodigo") || "").trim();
  const versionNumero = String(formData.get("versionNumero") || "").trim();
  const tipoImplementacion = String(formData.get("tipoImplementacion") || "").trim();
  const modalidadCobro = String(formData.get("modalidadCobro") || "").trim();
  const fechaInicio = String(formData.get("fechaInicio") || "").trim();
  const fechaFin = String(formData.get("fechaFin") || "").trim();

  if (!nombre) return { valido: false, mensaje: "Completá el nombre del proyecto." };
  if (!clienteCodigo) return { valido: false, mensaje: "Completá el código de cliente." };
  if (!productoCodigo) return { valido: false, mensaje: "Completá el código de producto." };
  if (!versionNumero) return { valido: false, mensaje: "Completá la versión del producto." };
  if (!fechaInicio) return { valido: false, mensaje: "Completá la fecha de inicio." };
  if (fechaFin && fechaFin < fechaInicio) {
    return { valido: false, mensaje: "La fecha de fin aproximada no puede ser anterior a la fecha de inicio." };
  }

  return {
    valido: true,
    payload: {
      nombre,
      clienteCodigo,
      productoCodigo,
      versionNumero,
      tipoImplementacion: tipoImplementacion || null,
      modalidadCobro: modalidadCobro || null,
      fechaInicio,
      fechaFin: fechaFin || null
    }
  };
}

async function crearProyecto(payload) {
  const url = await getBackendUrl(SQUAD_OPERACIONES, PROYECTOS_PATH);
  const response = await fetch(url, {
    method: "POST",
    mode: "cors",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  });

  if (!response.ok) {
    let detalle = `HTTP ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody?.mensaje) detalle = `${detalle} — ${errorBody.mensaje}`;
    } catch {
      // Ignorar si la respuesta de error no tiene cuerpo JSON
    }
    throw new Error(detalle);
  }

  const proyecto = await response.json();
  if (!proyecto || typeof proyecto !== "object" || !proyecto.codigo) {
    throw new Error("La respuesta del Squad 7 no contiene el proyecto creado");
  }
  return proyecto;
}

function renderProyectoCreado(proyecto, contenedor, estado) {
  contenedor.innerHTML = `
    <div class="project-summary__header">
      <div class="project-summary__title">
        <span class="project-summary__code" data-testid="proyecto-creado-codigo">${escapeHtml(proyecto.codigo)}</span>
        <strong>${escapeHtml(proyecto.nombre)}</strong>
      </div>
      <span class="project-summary__badge">${escapeHtml(proyecto.estado || "nuevo")}</span>
    </div>
    <dl class="project-summary__grid">
      <div><dt>Cliente</dt><dd>${escapeHtml(proyecto.clienteCodigo)}</dd></div>
      <div><dt>Producto / Versión</dt><dd>${escapeHtml(proyecto.productoCodigo)} · v${escapeHtml(proyecto.versionNumero)}</dd></div>
      <div><dt>Tipo</dt><dd>${escapeHtml(proyecto.tipoImplementacion || "—")}</dd></div>
      <div><dt>Modalidad de cobro</dt><dd>${escapeHtml(proyecto.modalidadCobro || "—")}</dd></div>
      <div><dt>Fecha de inicio</dt><dd>${escapeHtml(proyecto.fechaInicio)}</dd></div>
      <div><dt>Fecha de fin</dt><dd>${escapeHtml(proyecto.fechaFin || "—")}</dd></div>
    </dl>
  `;
  contenedor.hidden = false;
  estado.className = "service__state";
  estado.textContent = `Proyecto ${proyecto.codigo} registrado correctamente.`;
}

document.addEventListener("DOMContentLoaded", () => {
  const footer = document.getElementById("tribe-footer");
  const services = document.getElementById("backends");
  const updated = document.getElementById("last-updated");
  const refresh = document.getElementById("refresh-button");
  const headerStatus = document.getElementById("backend-status");

  document.querySelector('[data-testid="accion-explorar"]')?.addEventListener("click", () => {
    document.querySelector("#recorrido h2")?.scrollIntoView({ behavior: "smooth" });
  });
  document.querySelectorAll(".topbar nav a").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".topbar nav a").forEach((item) => item.removeAttribute("aria-current"));
      link.setAttribute("aria-current", "page");
    });
  });

  const sidebar = document.querySelector(".sidebar");
  const resizer = document.querySelector(".sidebar__resizer");
  const MIN_SIDEBAR_WIDTH = 140;
  const MAX_SIDEBAR_WIDTH = 380;

  function setSidebarWidth(width) {
    const next = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
    document.documentElement.style.setProperty("--sidebar-width", `${next}px`);
    resizer?.setAttribute("aria-valuenow", next);
  }

  resizer?.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add("is-dragging");
    document.body.classList.add("is-resizing");
    const startX = event.clientX;
    const startWidth = sidebar.getBoundingClientRect().width;
    const onMove = (moveEvent) => setSidebarWidth(startWidth + moveEvent.clientX - startX);
    const onEnd = () => {
      resizer.removeEventListener("pointermove", onMove);
      resizer.removeEventListener("pointerup", onEnd);
      resizer.removeEventListener("pointercancel", onEnd);
      resizer.classList.remove("is-dragging");
      document.body.classList.remove("is-resizing");
    };
    resizer.addEventListener("pointermove", onMove);
    resizer.addEventListener("pointerup", onEnd);
    resizer.addEventListener("pointercancel", onEnd);
  });

  resizer?.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
    if (!step) return;
    event.preventDefault();
    setSidebarWidth(sidebar.getBoundingClientRect().width + step);
  });

  async function loadHealth() {
    refresh.disabled = true;
    services.innerHTML = '<p class="loading">Consultando servicios…</p>';
    renderHeaderLoading(headerStatus);
    try {
      const config = await getConfig();
      const checks = await checkBackends();
      footer.textContent = `${config.backends.length} servicio${config.backends.length === 1 ? "" : "s"} configurado${config.backends.length === 1 ? "" : "s"}`;
      services.innerHTML = checks.map(({ backend, ok, detail }) => `<article class="service"><div><strong>${escapeHtml(backend.module)}</strong><div>${escapeHtml(backend.id)} · Squad ${backend.squad}</div></div><span class="service__state ${ok ? "" : "service__state--error"}">${ok ? "Disponible" : "Revisar"}: ${escapeHtml(detail)}</span></article>`).join("");
      renderHeaderChecks(headerStatus, checks);
      updated.textContent = `Última consulta: ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
    } catch (error) {
      services.innerHTML = `<p class="service__state--error">${escapeHtml(error.message)}</p>`;
      renderHeaderError(headerStatus, error);
    } finally {
      refresh.disabled = false;
    }
  }

  async function pollHealth() {
    renderHeaderLoading(headerStatus);
    try {
      renderHeaderChecks(headerStatus, await checkBackends());
    } catch (error) {
      renderHeaderError(headerStatus, error);
    }
  }

  async function loadHeaderStatus() {
    try {
      const config = await getConfig();
      renderHeaderStatus(headerStatus, config.backends.map((backend) => ({
        label: `Squad ${backend.squad}`,
        state: "Sin consultar",
        tone: "pending",
        detail: `${backend.id}: usá Actualizar estado para consultar el healthcheck`
      })));
    } catch {
      headerStatus.innerHTML = "";
    }
  }

  refresh?.addEventListener("click", loadHealth);
  services.innerHTML = '<p class="loading">Usá “Actualizar estado” cuando necesites diagnosticar los servicios.</p>';

  const cargarEmpleados = document.getElementById("cargar-empleados");
  const estadoEmpleados = document.getElementById("estado-empleados");
  const tablaEmpleados = document.getElementById("tabla-empleados");
  const empleadosBody = document.getElementById("empleados-body");

  cargarEmpleados?.addEventListener("click", async () => {
    cargarEmpleados.disabled = true;
    estadoEmpleados.className = "loading";
    estadoEmpleados.textContent = "Consultando empleados…";
    try {
      renderEmpleados(await getEmpleados(), empleadosBody, tablaEmpleados, estadoEmpleados);
    } catch (error) {
      empleadosBody.innerHTML = "";
      tablaEmpleados.hidden = true;
      estadoEmpleados.className = "service__state--error";
      estadoEmpleados.textContent = `No se pudieron cargar los empleados: ${error.message}`;
    } finally {
      cargarEmpleados.disabled = false;
    }
  });

  const formPedirProyecto = document.getElementById("form-pedir-proyecto");
  const botonCrearProyecto = document.getElementById("crear-proyecto");
  const botonLimpiarProyecto = document.getElementById("limpiar-proyecto");
  const estadoPedirProyecto = document.getElementById("estado-pedir-proyecto");
  const resultadoPedirProyecto = document.getElementById("resultado-pedir-proyecto");

  formPedirProyecto?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const validacion = validarAltaProyecto(new FormData(formPedirProyecto));
    if (!validacion.valido) {
      resultadoPedirProyecto.hidden = true;
      estadoPedirProyecto.className = "service__state--error";
      estadoPedirProyecto.textContent = validacion.mensaje;
      return;
    }

    botonCrearProyecto.disabled = true;
    botonLimpiarProyecto.disabled = true;
    estadoPedirProyecto.className = "loading";
    estadoPedirProyecto.textContent = "Registrando proyecto…";
    try {
      const proyecto = await crearProyecto(validacion.payload);
      renderProyectoCreado(proyecto, resultadoPedirProyecto, estadoPedirProyecto);
      formPedirProyecto.reset();
    } catch (error) {
      resultadoPedirProyecto.innerHTML = "";
      resultadoPedirProyecto.hidden = true;
      estadoPedirProyecto.className = "service__state--error";
      estadoPedirProyecto.textContent = `No se pudo registrar el proyecto: ${error.message}`;
    } finally {
      botonCrearProyecto.disabled = false;
      botonLimpiarProyecto.disabled = false;
    }
  });

  botonLimpiarProyecto?.addEventListener("click", () => {
    formPedirProyecto?.reset();
    resultadoPedirProyecto.innerHTML = "";
    resultadoPedirProyecto.hidden = true;
    estadoPedirProyecto.className = "loading";
    estadoPedirProyecto.textContent = "Completá los campos obligatorios (*) para registrar el proyecto en el Squad 7.";
  });

  loadHeaderStatus();
  setInterval(pollHealth, HEALTH_INTERVAL_MS);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
