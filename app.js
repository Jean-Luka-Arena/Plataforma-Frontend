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

// =============================================================================
// Squad 9 · Productos: portal de ideas (HU-18, HU-19) y catálogo (HU-10, HU-11).
// Contrato: docs/arquitectura/api-modulo.md del repositorio 2026-2c-tpg-squad-9.
// =============================================================================

const SQUAD_PRODUCTOS = 9;
const IDEAS_POR_PAGINA = 10;
const TIMEOUT_PRODUCTOS_MS = 20000; // Render (plan gratis) puede tardar en despertar el servicio

// Identificación provisoria (D-03 del Squad 9): los usuarios que carga el perfil demo del backend.
const USUARIOS_DEMO = [
  { codigo: 1, etiqueta: "Marina Costa · Industrias Delta" },
  { codigo: 2, etiqueta: "Julián Ortega · Comercial Rioplatense" }
];

async function apiProductos(path, { method = "GET", body, usuario } = {}) {
  const url = await getBackendUrl(SQUAD_PRODUCTOS, path);
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (usuario) headers["X-Usuario-Codigo"] = String(usuario);
  let response;
  try {
    response = await fetch(url, {
      method,
      mode: "cors",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_PRODUCTOS_MS)
    });
  } catch {
    throw new Error("No se pudo conectar con el backend del Squad 9");
  }
  const datos = await response.json().catch(() => null);
  if (!response.ok) throw new Error(datos?.mensaje || `HTTP ${response.status}`);
  return datos;
}

function mostrarEstadoProductos(elemento, mensaje, tipo = "ok") {
  elemento.className = { ok: "service__state", cargando: "loading", error: "service__state--error" }[tipo];
  elemento.textContent = mensaje;
}

function cargarUsuariosDemo(select) {
  select.innerHTML = USUARIOS_DEMO
    .map((usuario) => `<option value="${usuario.codigo}">${escapeHtml(usuario.etiqueta)}</option>`)
    .join("");
}

function opcionesProductos(productos, textoVacio, elegido = "") {
  return `<option value="">${escapeHtml(textoVacio)}</option>` + productos
    .map((p) => `<option value="${escapeHtml(p.codigo)}"${String(p.codigo) === String(elegido) ? " selected" : ""}>${escapeHtml(p.nombre)}</option>`)
    .join("");
}

// ---------- Espacio 01: Portal de ideas (HU-19, votar) ----------

function iniciarPortalIdeas() {
  const formulario = document.getElementById("form-buscar-ideas");
  const usuario = document.getElementById("ideas-usuario");
  const producto = document.getElementById("ideas-producto");
  const texto = document.getElementById("ideas-texto");
  const estado = document.getElementById("estado-ideas");
  const tabla = document.getElementById("tabla-ideas");
  const cuerpo = document.getElementById("ideas-body");
  const anterior = document.getElementById("ideas-anterior");
  const siguiente = document.getElementById("ideas-siguiente");
  let pagina = 0;

  cargarUsuariosDemo(usuario);
  apiProductos("api/productos")
    .then((productos) => { producto.innerHTML = opcionesProductos(productos, "Todos los productos"); })
    .catch(() => { /* el listado funciona igual sin el filtro por producto */ });

  async function listar() {
    mostrarEstadoProductos(estado, "Consultando ideas…", "cargando");
    const parametros = new URLSearchParams({ pagina: String(pagina), tamanio: String(IDEAS_POR_PAGINA) });
    if (texto.value.trim()) parametros.set("q", texto.value.trim());
    if (producto.value) parametros.set("productoCodigo", producto.value);
    try {
      const resultado = await apiProductos(`api/ideas?${parametros}`, { usuario: usuario.value });
      cuerpo.innerHTML = resultado.contenido.map((idea) => `<tr data-testid="fila-idea">
          <td><strong data-testid="votos-idea">${escapeHtml(idea.votos)}</strong></td>
          <td><strong>${escapeHtml(idea.titulo)}</strong>${idea.descripcion ? `<br><small>${escapeHtml(idea.descripcion)}</small>` : ""}</td>
          <td>${escapeHtml(idea.producto.nombre)}</td>
          <td>${escapeHtml(idea.cuatrimestre)}</td>
          <td>${idea.votadaPorMi
            ? '<button class="button button--outline" type="button" disabled data-testid="idea-votada">✓ Votado</button>'
            : `<button class="button button--dark" type="button" data-idea="${escapeHtml(idea.codigo)}" data-testid="votar-idea">Votar idea</button>`}</td>
        </tr>`).join("");
      tabla.hidden = resultado.contenido.length === 0;
      const paginas = Math.max(1, Math.ceil(resultado.total / resultado.tamanio));
      anterior.hidden = pagina === 0;
      siguiente.hidden = pagina >= paginas - 1;
      mostrarEstadoProductos(estado, resultado.total === 0
        ? "No hay ideas que cumplan la búsqueda."
        : `${resultado.total} idea${resultado.total === 1 ? "" : "s"} · página ${pagina + 1} de ${paginas}.`);
    } catch (error) {
      cuerpo.innerHTML = "";
      tabla.hidden = true;
      mostrarEstadoProductos(estado, `No se pudieron cargar las ideas: ${error.message}`, "error");
    }
  }

  async function votar(boton) {
    boton.disabled = true;
    try {
      const idea = await apiProductos(`api/ideas/${boton.dataset.idea}/votos`, { method: "POST", usuario: usuario.value });
      await listar();
      mostrarEstadoProductos(estado, `Voto registrado: "${idea.titulo}" tiene ${idea.votos} voto${idea.votos === 1 ? "" : "s"}.`);
    } catch (error) {
      boton.disabled = false;
      mostrarEstadoProductos(estado, `No se pudo votar: ${error.message}`, "error");
    }
  }

  formulario.addEventListener("submit", (evento) => { evento.preventDefault(); pagina = 0; listar(); });
  usuario.addEventListener("change", () => { pagina = 0; listar(); });
  anterior.addEventListener("click", () => { pagina -= 1; listar(); });
  siguiente.addEventListener("click", () => { pagina += 1; listar(); });
  cuerpo.addEventListener("click", (evento) => {
    const boton = evento.target.closest('[data-testid="votar-idea"]');
    if (boton) votar(boton);
  });
  listar();
}

// ---------- Espacio 02: Idea (HU-18, publicar) ----------

function iniciarPublicarIdea() {
  const formulario = document.getElementById("form-publicar-idea");
  const usuario = document.getElementById("idea-usuario");
  const cliente = document.getElementById("idea-cliente");
  const producto = document.getElementById("idea-producto");
  const titulo = document.getElementById("idea-titulo");
  const descripcion = document.getElementById("idea-descripcion");
  const boton = document.getElementById("publicar-idea");
  const estado = document.getElementById("estado-idea");

  cargarUsuariosDemo(usuario);

  async function mostrarCliente() {
    cliente.value = "Consultando…";
    try {
      const actual = await apiProductos("api/usuarios/actual", { usuario: usuario.value });
      cliente.value = actual.cliente.razonSocial;
    } catch (error) {
      cliente.value = "";
      mostrarEstadoProductos(estado, `No se pudo identificar al usuario: ${error.message}`, "error");
    }
  }

  usuario.addEventListener("change", mostrarCliente);
  mostrarCliente();
  apiProductos("api/productos")
    .then((productos) => { producto.innerHTML = opcionesProductos(productos, "Elegí un producto"); })
    .catch((error) => mostrarEstadoProductos(estado, `No se pudo cargar el catálogo: ${error.message}`, "error"));

  // Las validaciones las hace el backend (RN-04 y producto obligatorio); acá se muestran sus mensajes.
  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    boton.disabled = true;
    mostrarEstadoProductos(estado, "Publicando la idea…", "cargando");
    try {
      const idea = await apiProductos("api/ideas", {
        method: "POST",
        usuario: usuario.value,
        body: {
          productoCodigo: producto.value ? Number(producto.value) : null,
          titulo: titulo.value,
          descripcion: descripcion.value
        }
      });
      titulo.value = "";
      descripcion.value = "";
      mostrarEstadoProductos(estado,
        `Idea "${idea.titulo}" publicada en ${idea.producto.nombre} (${idea.cuatrimestre}), estado ${idea.estado}, ${idea.votos} votos.`);
    } catch (error) {
      mostrarEstadoProductos(estado, `Publicación rechazada: ${error.message}`, "error");
    } finally {
      boton.disabled = false;
    }
  });
}

// ---------- Espacio 07: Catálogo (HU-10 alta de producto, HU-11 alta de versión) ----------

function iniciarCatalogo() {
  const estado = document.getElementById("estado-catalogo");
  const tabla = document.getElementById("tabla-catalogo");
  const cuerpo = document.getElementById("catalogo-body");
  const formProducto = document.getElementById("form-alta-producto");
  const nombreProducto = document.getElementById("producto-nombre");
  const descripcionProducto = document.getElementById("producto-descripcion");
  const botonProducto = document.getElementById("crear-producto");
  const estadoProducto = document.getElementById("estado-alta-producto");
  const formVersion = document.getElementById("form-alta-version");
  const productoVersion = document.getElementById("version-producto");
  const numeroVersion = document.getElementById("version-numero");
  const nombreVersion = document.getElementById("version-nombre");
  const fechaVersion = document.getElementById("version-fecha");
  const descripcionVersion = document.getElementById("version-descripcion");
  const botonVersion = document.getElementById("registrar-version");
  const estadoVersion = document.getElementById("estado-alta-version");

  async function listar() {
    mostrarEstadoProductos(estado, "Consultando el catálogo…", "cargando");
    try {
      const productos = await apiProductos("api/productos");
      cuerpo.innerHTML = productos.map((p) => {
        const vigentes = p.versiones.filter((v) => v.estado === "vigente").map((v) => v.numero);
        return `<tr data-testid="fila-producto">
            <td>${escapeHtml(p.codigo)}</td>
            <td><strong>${escapeHtml(p.nombre)}</strong></td>
            <td>${escapeHtml(p.descripcion)}</td>
            <td>${vigentes.length ? escapeHtml(vigentes.join(", ")) : "Sin versiones"}</td>
          </tr>`;
      }).join("");
      tabla.hidden = productos.length === 0;
      productoVersion.innerHTML = opcionesProductos(productos, "Elegí un producto", productoVersion.value);
      mostrarEstadoProductos(estado, productos.length
        ? `${productos.length} producto${productos.length === 1 ? "" : "s"} en el catálogo.`
        : "Todavía no hay productos en el catálogo.");
    } catch (error) {
      cuerpo.innerHTML = "";
      tabla.hidden = true;
      mostrarEstadoProductos(estado, `No se pudo cargar el catálogo: ${error.message}`, "error");
    }
  }

  formProducto.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    botonProducto.disabled = true;
    mostrarEstadoProductos(estadoProducto, "Registrando el producto…", "cargando");
    try {
      const creado = await apiProductos("api/productos", {
        method: "POST",
        body: { nombre: nombreProducto.value, descripcion: descripcionProducto.value }
      });
      formProducto.reset();
      mostrarEstadoProductos(estadoProducto, `Producto "${creado.nombre}" registrado con código ${creado.codigo}, ${creado.estado} y sin versiones.`);
      await listar();
    } catch (error) {
      mostrarEstadoProductos(estadoProducto, `Alta de producto rechazada: ${error.message}`, "error");
    } finally {
      botonProducto.disabled = false;
    }
  });

  formVersion.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!productoVersion.value) {
      mostrarEstadoProductos(estadoVersion, "Elegí el producto de la versión.", "error");
      return;
    }
    botonVersion.disabled = true;
    mostrarEstadoProductos(estadoVersion, "Registrando la versión…", "cargando");
    try {
      const version = await apiProductos(`api/productos/${productoVersion.value}/versiones`, {
        method: "POST",
        body: {
          numero: numeroVersion.value,
          nombre: nombreVersion.value,
          descripcion: descripcionVersion.value,
          fechaRelease: fechaVersion.value || null
        }
      });
      numeroVersion.value = "";
      nombreVersion.value = "";
      descripcionVersion.value = "";
      fechaVersion.value = "";
      mostrarEstadoProductos(estadoVersion, `Versión ${version.numero} registrada, ${version.estado}.`);
      await listar();
    } catch (error) {
      mostrarEstadoProductos(estadoVersion, `Alta de versión rechazada: ${error.message}`, "error");
    } finally {
      botonVersion.disabled = false;
    }
  });

  listar();
}

document.addEventListener("DOMContentLoaded", () => {
  const espacio = document.documentElement.dataset.espacio;
  if (espacio === "portal-ideas") iniciarPortalIdeas();
  if (espacio === "idea") iniciarPublicarIdea();
  if (espacio === "catalogo") iniciarCatalogo();
});
