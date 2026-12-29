// Mesa de Ayuda. La URL va acá porque config.json admite solo los Squads de la Tribu D.
const MESA_AYUDA_URL = "https://mesa-ayuda-backend-9l39.onrender.com/";

async function apiMesa(path, { method = "GET", body } = {}) {
  const headers = { Accept: "application/json" };
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    headers["X-Usuario-Codigo"] = String(getActiveUserCode());
  }
  let response;
  try {
    response = await fetch(new URL(path, MESA_AYUDA_URL), {
      method, headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(70000)
    });
  } catch {
    throw new Error("No se pudo conectar con Mesa de Ayuda");
  }
  const datos = await response.json().catch(() => null);
  if (!response.ok) throw new Error(datos?.error || `HTTP ${response.status}`);
  return datos;
}

const TONO_SLA = { CUMPLIDO: "badge--ok", EN_PLAZO: "badge--neutral", POR_VENCER: "badge--warn", INCUMPLIDO: "badge--err" };
const fechaMesa = (valor) => valor ? new Date(valor).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "—";
const textoMesa = (valor) => String(valor || "").replaceAll("_", " ");
const slaMesa = (estado, vence) => `<span class="badge ${TONO_SLA[estado]}">${textoMesa(estado)}</span><br><small>${fechaMesa(vence)}</small>`;

async function clientesDeVersion(producto, version) {
  const lista = await apiProductos(`api/productos/${encodeURIComponent(producto)}/versiones/${encodeURIComponent(version)}/clientes`);
  return (Array.isArray(lista) ? lista : []).map((c) => {
    const codigo = c.codigo ?? c.clienteCodigo ?? c.id;
    return { codigo, nombre: c.razonSocial ?? c.nombre ?? String(codigo) };
  });
}

const opcionesMesa = (items, vacio) => `<option value="">${vacio}</option>` +
  items.map(([valor, texto]) => `<option value="${escapeHtml(valor)}">${escapeHtml(texto)}</option>`).join("");

function iniciarAltaIncidente() {
  const el = (id) => document.getElementById(id);
  const form = el("form-incidente");
  const estado = el("estado-alta-incidente");
  let productos = [];

  apiProductos("api/productos").then((lista) => {
    productos = lista;
    el("incidente-producto").innerHTML = opcionesMesa(lista.map((p) => [p.codigo, p.nombre]), "Elegí un producto");
  }).catch((error) => setBannerState(estado, error.message, "error"));

  el("incidente-producto").addEventListener("change", (e) => {
    const producto = productos.find((p) => String(p.codigo) === e.target.value);
    el("incidente-version").innerHTML = opcionesMesa((producto?.versiones || []).map((v) => [v.numero, v.numero]), "Elegí una versión");
    el("incidente-cliente").innerHTML = opcionesMesa([], "Elegí primero la versión");
  });

  el("incidente-version").addEventListener("change", async (e) => {
    const select = el("incidente-cliente");
    select.innerHTML = opcionesMesa([], "Cargando clientes…");
    try {
      const clientes = await clientesDeVersion(el("incidente-producto").value, e.target.value);
      select.innerHTML = opcionesMesa(clientes.map((c) => [c.codigo, c.nombre]),
        clientes.length ? "Elegí un cliente" : "Ningún cliente usa esta versión");
    } catch (error) {
      setBannerState(estado, error.message, "error");
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(form));
    if (Object.values(datos).some((v) => !String(v).trim())) {
      setBannerState(estado, "Completá todos los campos.", "error");
      return;
    }
    const boton = form.querySelector("button");
    boton.disabled = true;
    setBannerState(estado, "Registrando…", "loading");
    try {
      const creado = await apiMesa("api/incidentes", { method: "POST", body: { ...datos, clienteCodigo: Number(datos.clienteCodigo) } });
      form.reset();
      setBannerState(estado, "", "ok");
      estado.innerHTML = `Incidente #${creado.codigo} registrado. <a class="text-button" href="?espacio=incidentes&incidente=${creado.codigo}">Ver detalle →</a>`;
    } catch (error) {
      setBannerState(estado, error.message, "error");
    } finally {
      boton.disabled = false;
    }
  });
}

function iniciarIncidentes() {
  const el = (id) => document.getElementById(id);
  const estado = el("estado-incidentes");
  const detalle = el("detalle-incidente");
  const nombres = new Map();
  let lista = [];
  let actual = null;

  const producto = (i) => `${escapeHtml(nombres.get(String(i.productoCodigo)) || i.productoCodigo)} · ${escapeHtml(i.versionNumero)}`;

  function pintarCola() {
    el("incidentes-body").innerHTML = lista.map((i) => `<tr>
      <td>${i.codigo}</td><td><strong>${escapeHtml(i.titulo)}</strong><br><small>${producto(i)}</small></td>
      <td>${i.severidad}</td><td>${textoMesa(i.estado)}</td><td>${escapeHtml(i.empleadoLegajo || "Sin asignar")}</td>
      <td>${slaMesa(i.slaRespuesta, i.venceRespuesta)}</td><td>${slaMesa(i.slaResolucion, i.venceResolucion)}</td>
      <td><button type="button" class="button button--outline button--sm" data-ver="${i.codigo}">Ver</button></td></tr>`).join("");
    el("tabla-incidentes").hidden = lista.length === 0;
  }

  async function cargarCola() {
    setBannerState(estado, "Cargando incidentes… la primera vez puede tardar un minuto.", "loading");
    const filtros = new URLSearchParams();
    for (const [clave, id] of [["estado", "filtro-estado"], ["severidad", "filtro-severidad"]]) {
      if (el(id).value) filtros.set(clave, el(id).value);
    }
    try {
      lista = await apiMesa(`api/incidentes?${filtros}`);
      pintarCola();
      setBannerState(estado, "No hay incidentes para mostrar.", "info", { hidden: lista.length > 0 });
    } catch (error) {
      setBannerState(estado, error.message, "error");
    }
  }

  async function abrir(codigo) {
    try {
      const [i, historial] = await Promise.all([apiMesa(`api/incidentes/${codigo}`), apiMesa(`api/incidentes/${codigo}/historial`)]);
      actual = i;
      el("detalle-titulo").textContent = `#${i.codigo} · ${i.titulo}`;
      el("detalle-datos").innerHTML = `${producto(i)} · Cliente <span id="detalle-cliente">${i.clienteCodigo}</span> · ${i.severidad} · <strong>${textoMesa(i.estado)}</strong> · Responsable: ${escapeHtml(i.empleadoLegajo || "sin asignar")}`;
      el("detalle-descripcion").textContent = i.descripcion;
      el("detalle-historial").innerHTML = historial.map((h) =>
        `<li>${fechaMesa(h.fecha)} · ${textoMesa(h.tipo)}${h.detalle ? `: ${escapeHtml(h.detalle)}` : ""}</li>`).join("");
      const abierto = i.estado !== "CERRADO";
      el("form-responsable").hidden = !abierto;
      el("form-respuesta").hidden = !abierto || Boolean(i.fechaPrimeraRespuesta);
      const cambios = { ABIERTO: [["EN_CURSO", "Poner en curso"]], EN_CURSO: [["RESUELTO", "Resolver"]],
        RESUELTO: [["CERRADO", "Cerrar"], ["EN_CURSO", "Reabrir"]], CERRADO: [] };
      el("detalle-acciones").innerHTML = cambios[i.estado].map(([valor, texto]) =>
        `<button type="button" class="button button--primary button--sm" data-estado="${valor}">${texto}</button>`).join(" ");
      detalle.hidden = false;
      detalle.scrollIntoView({ behavior: "smooth" });
      clientesDeVersion(i.productoCodigo, i.versionNumero).then((clientes) => {
        const cliente = clientes.find((c) => Number(c.codigo) === i.clienteCodigo);
        if (cliente && actual === i) el("detalle-cliente").textContent = cliente.nombre;
      }).catch(() => {});
    } catch (error) {
      setBannerState(estado, error.message, "error");
    }
  }

  async function accion(ruta, method, body) {
    const aviso = el("estado-detalle");
    setBannerState(aviso, "Guardando…", "loading");
    try {
      await apiMesa(`api/incidentes/${actual.codigo}/${ruta}`, { method, body });
      setBannerState(aviso, "", "ok", { hidden: true });
      await abrir(actual.codigo);
      cargarCola();
    } catch (error) {
      setBannerState(aviso, error.message, "error");
    }
  }

  el("incidentes-body").addEventListener("click", (e) => {
    const codigo = e.target.closest("[data-ver]")?.dataset.ver;
    if (codigo) abrir(codigo);
  });
  el("detalle-acciones").addEventListener("click", (e) => {
    const nuevo = e.target.closest("[data-estado]")?.dataset.estado;
    if (nuevo) accion("estado", "PUT", { estado: nuevo });
  });
  el("form-responsable").addEventListener("submit", (e) => {
    e.preventDefault();
    const legajo = el("responsable").value;
    if (legajo) accion("responsable", "PUT", { empleadoLegajo: legajo });
  });
  el("form-respuesta").addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = el("respuesta").value.trim();
    if (!texto) return;
    accion("primera-respuesta", "POST", { detalle: texto });
    el("respuesta").value = "";
  });
  el("filtro-estado").addEventListener("change", cargarCola);
  el("filtro-severidad").addEventListener("change", cargarCola);

  apiProductos("api/productos").then((productos) => {
    productos.forEach((p) => nombres.set(String(p.codigo), p.nombre));
    pintarCola();
  }).catch(() => {});
  getEmpleados().then((empleados) => {
    el("responsable").innerHTML = opcionesMesa(empleados.map((e) => [e.legajo, `${e.nombre} (${e.legajo})`]), "Elegí un responsable");
  }).catch(() => {
    el("responsable").innerHTML = opcionesMesa([], "No se pudieron cargar los empleados");
  });

  cargarCola();
  const inicial = new URLSearchParams(location.search).get("incidente");
  if (inicial) abrir(inicial);
}

document.addEventListener("DOMContentLoaded", () => {
  const espacio = document.documentElement.dataset.espacio;
  if (espacio === "incidentes") iniciarIncidentes();
  if (espacio === "alta-incidente") iniciarAltaIncidente();
});
