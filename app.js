const CONFIG_URL = "./config.json";
const HEALTH_INTERVAL_MS = 30000;
const HEALTH_CACHE_KEY = "psa_health_cache_v1";
const THEME_STORAGE_KEY = "psa_theme";
const USER_STORAGE_KEY = "psa_active_user";
const LAST_PROJECT_KEY = "psa_last_project";
const EMPLEADOS_PATH = "api/empleados";
const PROYECTOS_PATH = "api/proyectos";
const SQUAD_OPERACIONES = 7;
const TIMEOUT_OPERACIONES_MS = 20000;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const USUARIOS_DEMO = [
  { codigo: 1, nombre: "Marina Costa", empresa: "Industrias Delta", etiqueta: "Marina Costa · Industrias Delta" },
  { codigo: 2, nombre: "Julián Ortega", empresa: "Comercial Rioplatense", etiqueta: "Julián Ortega · Comercial Rioplatense" }
];

function getActiveUserCode() {
  try {
    const saved = Number(localStorage.getItem(USER_STORAGE_KEY));
    if (USUARIOS_DEMO.some((u) => u.codigo === saved)) return saved;
  } catch {
    // Ignorar si localStorage no está disponible
  }
  return USUARIOS_DEMO[0].codigo;
}

function getActiveUser() {
  const code = getActiveUserCode();
  return USUARIOS_DEMO.find((u) => u.codigo === code) || USUARIOS_DEMO[0];
}

function setActiveUserCode(codigo) {
  const num = Number(codigo);
  if (!USUARIOS_DEMO.some((u) => u.codigo === num)) return;
  try {
    localStorage.setItem(USER_STORAGE_KEY, String(num));
  } catch {
    // Ignorar si localStorage no está disponible
  }
  window.dispatchEvent(new CustomEvent("psa:user-change", { detail: { codigo: num } }));
}

const PAGINATION_ICONS = {
  first: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 12 12l6 6"/><path d="M6 6v12"/></svg>',
  prev: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  next: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  last: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 6 6-6 6"/><path d="M18 6v12"/></svg>'
};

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
  if (!backend) throw new Error("No hay un servicio configurado para este módulo");
  const baseUrl = backend.baseUrl.endsWith("/") ? backend.baseUrl : `${backend.baseUrl}/`;
  return new URL(path.replace(/^\/+/, ""), baseUrl);
}

const hideTimers = new WeakMap();

function hideAnimated(element, onHidden) {
  if (!element || element.hidden) return;
  clearTimeout(hideTimers.get(element));
  const useCollapse = element.classList.contains("status-banner");
  element.classList.add(useCollapse ? "is-collapsed" : "is-leaving");
  const timer = setTimeout(() => {
    element.hidden = true;
    element.classList.remove("is-collapsed", "is-leaving");
    hideTimers.delete(element);
    onHidden?.();
  }, useCollapse ? 240 : 160);
  hideTimers.set(element, timer);
}

function setBannerState(element, message, tone = "info", { beforeTable = false, hidden = false } = {}) {
  clearTimeout(hideTimers.get(element));
  hideTimers.delete(element);
  const wasHidden = element.hidden || element.classList.contains("is-collapsed");
  const toneClass = {
    info: "loading",
    loading: "loading",
    ok: "service__state",
    error: "service__state--error"
  }[tone] || "loading";
  element.className = `status-banner${beforeTable ? " status-banner--before-table" : ""} ${toneClass}`;
  element.textContent = message;
  if (hidden) {
    hideAnimated(element);
    return;
  }
  if (wasHidden) {
    element.classList.add("is-collapsed");
    element.hidden = false;
    void element.offsetHeight;
    element.classList.remove("is-collapsed");
  } else {
    element.hidden = false;
  }
}

function buildPageSizeChoices(total, allLabel = "todas") {
  const choices = [];
  for (const tier of PAGE_SIZE_OPTIONS) {
    if (tier < total) {
      choices.push({ value: String(tier), label: String(tier), effective: tier });
    }
  }
  if (total <= 100) {
    const capitalized = allLabel.charAt(0).toUpperCase() + allLabel.slice(1);
    choices.push({ value: "all", label: capitalized, effective: Math.max(1, total) });
  }
  return choices;
}

function createPagination({ name, topEl, bottomEl, initialSize = 10, allLabel = "todas", onChange }) {
  const state = { page: 0, sizeMode: String(initialSize), size: initialSize, total: 0 };

  function syncChoices() {
    const choices = buildPageSizeChoices(state.total, allLabel);
    let active = choices.find((c) => c.value === state.sizeMode);
    if (!active) {
      active = choices[choices.length - 1];
      state.sizeMode = active.value;
    }
    state.size = active.effective;
    return choices;
  }

  function totalPages() {
    return Math.max(1, Math.ceil(state.total / Math.max(1, state.size)));
  }

  function buildMarkup(position, choices) {
    const pages = totalPages();
    const isFirst = state.page <= 0;
    const isLast = state.page >= pages - 1;
    const isBottom = position === "bottom";
    const sizeControl = choices.length === 1 && choices[0].value === "all"
      ? `<span class="pagination-bar__static">Mostrando ${escapeHtml(allLabel)}</span>`
      : `<label class="pagination-bar__size">
          <span>Mostrar</span>
          <select data-page-size aria-label="Cantidad de elementos por página">${choices.map((opt) =>
            `<option value="${opt.value}"${opt.value === state.sizeMode ? " selected" : ""}>${opt.label}</option>`
          ).join("")}</select>
        </label>`;

    return `
      <div class="pagination-bar__left">
        ${sizeControl}
        <span class="pagination-bar__sep" aria-hidden="true">·</span>
        <span class="pagination-bar__count">${state.total} resultado${state.total === 1 ? "" : "s"}</span>
      </div>
      <div class="pagination-bar__controls" role="group" aria-label="Navegación de páginas">
        <button type="button" class="page-btn" data-page-action="first" title="Primera página" aria-label="Primera página"${isFirst ? " disabled" : ""}>${PAGINATION_ICONS.first}</button>
        <button type="button" class="page-btn" data-page-action="prev" title="Página anterior" aria-label="Página anterior"${isBottom ? ` data-testid="${escapeHtml(name)}-anterior"` : ""}${isFirst ? " disabled" : ""}>${PAGINATION_ICONS.prev}</button>
        <span class="pagination-bar__page">Página ${state.page + 1} de ${pages}</span>
        <button type="button" class="page-btn" data-page-action="next" title="Página siguiente" aria-label="Página siguiente"${isBottom ? ` data-testid="${escapeHtml(name)}-siguiente"` : ""}${isLast ? " disabled" : ""}>${PAGINATION_ICONS.next}</button>
        <button type="button" class="page-btn" data-page-action="last" title="Última página" aria-label="Última página"${isLast ? " disabled" : ""}>${PAGINATION_ICONS.last}</button>
      </div>
    `;
  }

  function render() {
    const visible = state.total > 0;
    const choices = visible ? syncChoices() : [];
    state.page = Math.min(state.page, totalPages() - 1);
    if (topEl) {
      topEl.hidden = !visible;
      if (visible) topEl.innerHTML = buildMarkup("top", choices);
    }
    if (bottomEl) {
      bottomEl.hidden = !visible;
      if (visible) bottomEl.innerHTML = buildMarkup("bottom", choices);
    }
  }

  function handleEvent(container) {
    if (!container) return;
    container.addEventListener("change", (event) => {
      const select = event.target.closest("[data-page-size]");
      if (!select) return;
      state.sizeMode = select.value;
      const choices = buildPageSizeChoices(state.total, allLabel);
      const chosen = choices.find((c) => c.value === state.sizeMode) || choices[choices.length - 1];
      state.size = chosen.effective;
      state.page = 0;
      onChange(state);
    });
    container.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-page-action]");
      if (!btn || btn.disabled) return;
      const pages = totalPages();
      const action = btn.dataset.pageAction;
      if (action === "first") state.page = 0;
      else if (action === "prev") state.page = Math.max(0, state.page - 1);
      else if (action === "next") state.page = Math.min(pages - 1, state.page + 1);
      else if (action === "last") state.page = pages - 1;
      onChange(state);
    });
  }

  handleEvent(topEl);
  handleEvent(bottomEl);

  return {
    get page() { return state.page; },
    get size() { return state.sizeMode === "all" ? Math.max(10, state.total || 100) : state.size; },
    setPage(p) { state.page = Math.max(0, p); },
    update(total) {
      state.total = Math.max(0, Number(total) || 0);
      render();
    },
    hide() {
      state.total = 0;
      render();
    }
  };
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
  const response = await fetch(url, { mode: "cors", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const empleados = await response.json();
  if (!Array.isArray(empleados)) throw new Error("La respuesta del servicio no es una lista de empleados");
  return empleados;
}

function actualizarBotonDireccion(boton, dir) {
  if (!boton) return;
  boton.dataset.direction = dir;
  const textEl = boton.querySelector(".dir-toggle__text");
  if (textEl) textEl.textContent = dir === "asc" ? "Ascendente" : "Descendente";
}

function filtrarYOrdenarEmpleados(empleados, { texto = "", criterio = "legajo", direccion = "asc" } = {}) {
  const q = texto.trim().toLowerCase();
  const filtrados = q
    ? empleados.filter((e) =>
      String(e.legajo || "").toLowerCase().includes(q)
      || String(e.nombre || "").toLowerCase().includes(q)
    )
    : [...empleados];

  const factor = direccion === "asc" ? 1 : -1;
  return filtrados.sort((a, b) => {
    let cmp = 0;
    if (criterio === "nombre") {
      cmp = String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" });
    } else if (criterio === "costo") {
      cmp = (Number(a.costoHora) || 0) - (Number(b.costoHora) || 0);
    } else {
      cmp = String(a.legajo || "").localeCompare(String(b.legajo || ""), "es", { numeric: true, sensitivity: "base" });
    }
    return cmp * factor;
  });
}

function renderEmpleados(empleados, body, tabla, estado, paginator, { totalOriginal = empleados.length } = {}) {
  if (totalOriginal === 0) {
    body.innerHTML = "";
    tabla.hidden = true;
    paginator?.hide();
    setBannerState(estado, "No hay empleados disponibles.", "info", { beforeTable: true });
    return;
  }
  if (empleados.length === 0) {
    body.innerHTML = "";
    tabla.hidden = true;
    paginator?.hide();
    setBannerState(estado, "No hay empleados que cumplan la búsqueda.", "info", { beforeTable: true });
    return;
  }
  paginator?.update(empleados.length);
  const page = paginator ? paginator.page : 0;
  const size = paginator ? paginator.size : 10;
  const visibles = empleados.slice(page * size, (page + 1) * size);

  body.innerHTML = visibles.map((empleado) => `<tr>
      <td><span class="badge badge--neutral">${escapeHtml(empleado.legajo)}</span></td>
      <td><strong>${escapeHtml(empleado.nombre)}</strong></td>
      <td class="table-cell--num">$${escapeHtml(empleado.costoHora ?? "—")}</td>
    </tr>`).join("");
  tabla.hidden = false;
  setBannerState(estado, "", "ok", { beforeTable: true, hidden: true });
}

function validarAltaProyecto(formData) {
  const nombre = String(formData.get("nombre") || "").trim();
  const productoCodigo = String(formData.get("productoCodigo") || "").trim();
  const versionNumero = String(formData.get("versionNumero") || "").trim();
  const clienteCodigo = String(formData.get("clienteCodigo") || "").trim();
  const tipoImplementacion = String(formData.get("tipoImplementacion") || "").trim();
  const modalidadCobro = String(formData.get("modalidadCobro") || "").trim();
  const fechaInicio = String(formData.get("fechaInicio") || "").trim();
  const fechaFin = String(formData.get("fechaFin") || "").trim();

  const elegir = [];
  const completar = [];
  if (!productoCodigo) elegir.push("el producto");
  if (!versionNumero) elegir.push("la versión");
  if (!clienteCodigo) elegir.push("el cliente");
  if (!nombre) completar.push({ conArt: "el nombre", sinArt: "nombre" });
  if (!fechaInicio) completar.push({ conArt: "la fecha de inicio", sinArt: "fecha de inicio" });

  if (elegir.length > 0 || completar.length > 0) {
    return {
      valido: false,
      mensaje: formatearFaltantes(completar, elegir, { sufijoCompletar: "del proyecto" })
    };
  }

  if (fechaFin && fechaFin < fechaInicio) {
    return {
      valido: false,
      mensaje: "La fecha de fin aproximada no puede ser anterior a la fecha de inicio."
    };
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
    signal: AbortSignal.timeout(TIMEOUT_OPERACIONES_MS)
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
    throw new Error("La respuesta del servicio no contiene el proyecto creado");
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
      <div><dt>Producto / Versión</dt><dd>${escapeHtml(proyecto.productoCodigo)} · ${/^v/i.test(String(proyecto.versionNumero || "")) ? "" : "v"}${escapeHtml(proyecto.versionNumero)}</dd></div>
      <div><dt>Tipo</dt><dd>${escapeHtml(proyecto.tipoImplementacion || "—")}</dd></div>
      <div><dt>Modalidad de cobro</dt><dd>${escapeHtml(proyecto.modalidadCobro || "—")}</dd></div>
      <div><dt>Fecha de inicio</dt><dd>${escapeHtml(proyecto.fechaInicio)}</dd></div>
      <div><dt>Fecha de fin</dt><dd>${escapeHtml(proyecto.fechaFin || "—")}</dd></div>
    </dl>
  `;
  contenedor.hidden = false;
  setBannerState(estado, `Proyecto ${proyecto.codigo} registrado correctamente.`, "ok");
}

document.addEventListener("DOMContentLoaded", () => {
  const services = document.getElementById("backends");
  const updated = document.getElementById("last-updated");
  const refresh = document.getElementById("refresh-button");
  const diagnosticsScreen = document.getElementById("diagnostico");
  const closeDiagnostics = document.getElementById("close-diagnostics");
  const navDiagnostico = document.querySelector('[data-testid="nav-diagnostico"]');
  const userSwitcherBtn = document.getElementById("user-switcher-btn");
  const userPopover = document.getElementById("user-popover");
  const userPopoverList = document.getElementById("user-popover-list");
  const themeToggle = document.getElementById("theme-toggle");

  // ---------- Modo oscuro con expansión circular desde la burbuja ----------
  function syncThemeButton() {
    if (!themeToggle) return;
    const isDark = document.documentElement.dataset.theme === "dark";
    themeToggle.textContent = isDark ? "☀️" : "🌙";
    themeToggle.setAttribute("aria-checked", String(isDark));
    const label = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("title", label);
  }

  function applyTheme(nextDark) {
    if (nextDark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignorar si localStorage no está disponible
    }
    syncThemeButton();
  }

  syncThemeButton();
  themeToggle?.addEventListener("click", () => {
    const nextDark = document.documentElement.dataset.theme !== "dark";
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduceMotion) {
      applyTheme(nextDark);
      return;
    }

    const rect = themeToggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    document.documentElement.classList.add("is-theme-transitioning");
    const transition = document.startViewTransition(() => applyTheme(nextDark));
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 400,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)"
        }
      );
    }).catch(() => {});
    transition.finished.finally(() => {
      document.documentElement.classList.remove("is-theme-transitioning");
    });
  });

  // ---------- Selector de usuario global en el header ----------
  function isUserPopoverOpen() {
    return Boolean(userPopover?.classList.contains("is-open"));
  }

  function renderUserPopover() {
    if (!userPopoverList) return;
    const active = getActiveUser();
    if (userSwitcherBtn) {
      userSwitcherBtn.title = `Usuario activo: ${active.etiqueta}`;
      userSwitcherBtn.setAttribute("aria-label", `Cambiar usuario activo (${active.nombre})`);
    }
    userPopoverList.innerHTML = USUARIOS_DEMO.map((u) => {
      const selected = u.codigo === active.codigo;
      return `
        <button type="button" class="user-option" role="radio" aria-checked="${selected}" data-user-code="${u.codigo}" data-testid="user-option-${u.codigo}">
          <span class="user-option__info">
            <strong>${escapeHtml(u.nombre)}</strong>
            <span>${escapeHtml(u.empresa)}</span>
          </span>
          ${selected ? '<span class="user-option__check" aria-hidden="true">✓</span>' : ""}
        </button>
      `;
    }).join("");
  }

  function setUserPopoverOpen(open) {
    if (!userPopover) return;
    userPopover.classList.toggle("is-open", open);
    userPopover.setAttribute("aria-hidden", String(!open));
    userSwitcherBtn?.setAttribute("aria-expanded", String(open));
  }

  renderUserPopover();
  userSwitcherBtn?.addEventListener("click", () => {
    setUserPopoverOpen(!isUserPopoverOpen());
  });

  userPopoverList?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-user-code]");
    if (!btn) return;
    setActiveUserCode(Number(btn.dataset.userCode));
    renderUserPopover();
    setUserPopoverOpen(false);
  });

  document.addEventListener("click", (event) => {
    if (!isUserPopoverOpen()) return;
    if (userPopover.contains(event.target) || userSwitcherBtn?.contains(event.target)) return;
    setUserPopoverOpen(false);
  });

  // ---------- Pantalla dedicada de Estado del sistema ----------
  function isDiagnosticsOpen() {
    return Boolean(diagnosticsScreen?.classList.contains("is-open"));
  }

  function setDiagnosticsOpen(open, { cleanHash = false } = {}) {
    if (!diagnosticsScreen) return;
    diagnosticsScreen.classList.toggle("is-open", open);
    diagnosticsScreen.setAttribute("aria-hidden", String(!open));
    navDiagnostico?.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      setUserPopoverOpen(false);
      loadHealth({ silentPanel: false });
    } else if (cleanHash && location.hash === "#diagnostico") {
      history.replaceState(null, "", `${location.pathname}${location.search}`);
    }
  }

  navDiagnostico?.addEventListener("click", () => {
    setDiagnosticsOpen(true);
  });

  closeDiagnostics?.addEventListener("click", () => {
    setDiagnosticsOpen(false, { cleanHash: true });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (isDiagnosticsOpen()) setDiagnosticsOpen(false, { cleanHash: true });
      else if (isUserPopoverOpen()) setUserPopoverOpen(false);
    }
  });

  if (location.hash === "#diagnostico") {
    setDiagnosticsOpen(true);
  }

  // ---------- Navegación Inicio y Recorrido ----------
  document.querySelector('[data-testid="accion-explorar"]')?.addEventListener("click", () => {
    document.querySelector("#soluciones")?.scrollIntoView({ behavior: "smooth" });
  });

  const campoAccion = document.querySelector('[data-testid="campo-accion"]');
  const botonContinuar = document.querySelector('[data-testid="accion-continuar"]');
  const resultadoRecorrido = document.querySelector('[data-testid="resultado-recorrido"]');

  campoAccion?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      botonContinuar?.click();
    }
  });

  botonContinuar?.addEventListener("click", () => {
    const valor = String(campoAccion?.value || "").trim();
    if (!valor) {
      resultadoRecorrido.textContent = "Ingresá un término para probar la consulta rápida.";
      campoAccion?.focus();
      return;
    }
    const urlPortal = `?espacio=portal-ideas&q=${encodeURIComponent(valor)}`;
    resultadoRecorrido.innerHTML = `Consulta lista para <strong>“${escapeHtml(valor)}”</strong> · <a class="text-button" href="${urlPortal}">Abrir en Portal de ideas →</a>`;
  });

  const navIndicator = document.querySelector(".topbar nav .nav-indicator");
  const NAV_FADE_KEY = "psa_nav_fade";
  let scrollSpyLockUntil = 0;

  function updateNavIndicator({ instant = false, fadeIn = false } = {}) {
    if (!navIndicator) return;
    const active = document.querySelector('.topbar nav a[aria-current="page"]');
    if (!active) {
      navIndicator.style.opacity = "0";
      return;
    }
    if (fadeIn) {
      navIndicator.classList.add("is-instant");
      navIndicator.style.width = `${active.offsetWidth}px`;
      navIndicator.style.transform = `translateX(${active.offsetLeft}px) scale(0.92)`;
      navIndicator.style.opacity = "0";
      void navIndicator.offsetWidth;
      navIndicator.classList.remove("is-instant");
      navIndicator.style.transform = `translateX(${active.offsetLeft}px) scale(1)`;
      navIndicator.style.opacity = "1";
      return;
    }
    if (instant) navIndicator.classList.add("is-instant");
    navIndicator.style.width = `${active.offsetWidth}px`;
    navIndicator.style.transform = `translateX(${active.offsetLeft}px)`;
    navIndicator.style.opacity = "1";
    if (instant) {
      void navIndicator.offsetWidth;
      navIndicator.classList.remove("is-instant");
    }
  }

  function setActiveTopbarHash(targetHash, options = {}) {
    let changed = false;
    document.querySelectorAll(".topbar nav a").forEach((link) => {
      const shouldBeCurrent = link.getAttribute("href") === targetHash;
      const isCurrent = link.getAttribute("aria-current") === "page";
      if (shouldBeCurrent !== isCurrent) changed = true;
      if (shouldBeCurrent) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (changed || options.instant || options.fadeIn) {
      updateNavIndicator(options);
    }
  }

  function syncTopbarNav({ instant = false, fadeIn = false } = {}) {
    if (document.documentElement.dataset.espacio) {
      updateNavIndicator({ instant: true });
      return;
    }
    const hash = location.hash;
    if (hash === "#diagnostico") {
      if (instant || fadeIn) {
        setActiveTopbarHash("#inicio", { instant, fadeIn });
      }
      return;
    }
    const targetHash = hash === "#recorrido" || hash === "#soluciones" ? hash : "#inicio";
    setActiveTopbarHash(targetHash, { instant, fadeIn });
  }

  let shouldFadeIn = false;
  try {
    if (sessionStorage.getItem(NAV_FADE_KEY) === "1") {
      sessionStorage.removeItem(NAV_FADE_KEY);
      shouldFadeIn = true;
    }
  } catch {
    // Ignorar si sessionStorage no está disponible
  }

  if (!document.documentElement.dataset.espacio && (location.hash === "#recorrido" || location.hash === "#soluciones")) {
    scrollSpyLockUntil = Date.now() + 900;
  }

  syncTopbarNav({ instant: !shouldFadeIn, fadeIn: shouldFadeIn });
  window.addEventListener("hashchange", () => {
    if (location.hash === "#diagnostico") setDiagnosticsOpen(true);
    else if (isDiagnosticsOpen()) setDiagnosticsOpen(false);
    syncTopbarNav();
  });
  window.addEventListener("resize", () => updateNavIndicator({ instant: true }));

  document.querySelector(".brand")?.addEventListener("click", () => {
    if (document.documentElement.dataset.espacio) {
      try { sessionStorage.setItem(NAV_FADE_KEY, "1"); } catch {}
    } else {
      scrollSpyLockUntil = Date.now() + 650;
      setActiveTopbarHash("#inicio");
    }
  });

  document.querySelectorAll(".topbar nav a").forEach((link) => {
    link.addEventListener("click", () => {
      if (document.documentElement.dataset.espacio) {
        try { sessionStorage.setItem(NAV_FADE_KEY, "1"); } catch {}
        return;
      }
      scrollSpyLockUntil = Date.now() + 650;
      document.querySelectorAll(".topbar nav a").forEach((item) => item.removeAttribute("aria-current"));
      link.setAttribute("aria-current", "page");
      updateNavIndicator();
    });
  });

  if (!document.documentElement.dataset.espacio) {
    const seccionesInicio = [
      { hash: "#inicio", el: document.getElementById("inicio") },
      { hash: "#recorrido", el: document.getElementById("recorrido") },
      { hash: "#soluciones", el: document.getElementById("soluciones") }
    ].filter((item) => item.el);

    let scrollTicking = false;
    function actualizarSeccionPorScroll() {
      scrollTicking = false;
      if (Date.now() < scrollSpyLockUntil) return;
      const alFondo = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (alFondo) {
        setActiveTopbarHash("#soluciones");
        return;
      }
      const lineaReferencia = 180;
      let actual = "#inicio";
      for (const seccion of seccionesInicio) {
        if (seccion.el.getBoundingClientRect().top <= lineaReferencia) {
          actual = seccion.hash;
        }
      }
      setActiveTopbarHash(actual);
    }

    window.addEventListener("scroll", () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(actualizarSeccionPorScroll);
      }
    }, { passive: true });
  }

  // ---------- Healthcheck automático + caché de sesión ----------
  const SERVICIO_DISPLAY = {
    9: { nombre: "Producto", subtitulo: "Catálogo y Portal de ideas", orden: 1 },
    7: { nombre: "Implementaciones", subtitulo: "Proyectos, Tareas y Nómina", orden: 2 }
  };

  function renderDiagnosticsPanel(checks) {
    if (services) {
      const ordenados = [...checks].sort((a, b) => {
        const oa = SERVICIO_DISPLAY[a.backend.squad]?.orden ?? 99;
        const ob = SERVICIO_DISPLAY[b.backend.squad]?.orden ?? 99;
        return oa - ob;
      });
      services.innerHTML = ordenados.map(({ backend, ok }) => {
        const info = SERVICIO_DISPLAY[backend.squad] || { nombre: backend.module, subtitulo: "Servicio operativo" };
        const estadoTexto = ok ? "Disponible" : "No disponible";
        return `
          <article class="service ${ok ? "service--ok" : "service--error"}">
            <span class="status-dot ${ok ? "status-dot--ok" : "status-dot--error"}" aria-hidden="true"></span>
            <div class="service__info">
              <strong>${escapeHtml(info.nombre)}</strong>
              <span class="service__sub">${escapeHtml(info.subtitulo)}</span>
            </div>
            <span class="service__meta">${estadoTexto}</span>
          </article>
        `;
      }).join("");
    }
    if (updated) {
      updated.textContent = `Última consulta: ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
    }
  }

  function readCachedHealth() {
    try {
      const raw = sessionStorage.getItem(HEALTH_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.checks)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function writeCachedHealth(checks) {
    try {
      sessionStorage.setItem(HEALTH_CACHE_KEY, JSON.stringify({
        timestamp: Date.now(),
        checks
      }));
    } catch {
      // Ignorar si sessionStorage no está disponible
    }
  }

  function renderDiagnosticsPending(backends) {
    if (!services || !Array.isArray(backends)) return;
    const ordenados = [...backends].sort((a, b) => {
      const oa = SERVICIO_DISPLAY[a.squad]?.orden ?? 99;
      const ob = SERVICIO_DISPLAY[b.squad]?.orden ?? 99;
      return oa - ob;
    });
    services.innerHTML = ordenados.map((backend) => {
      const info = SERVICIO_DISPLAY[backend.squad] || { nombre: backend.module, subtitulo: "Servicio operativo" };
      return `
        <article class="service service--pending">
          <span class="status-dot status-dot--checking" aria-hidden="true"></span>
          <div class="service__info">
            <strong>${escapeHtml(info.nombre)}</strong>
            <span class="service__sub">${escapeHtml(info.subtitulo)}</span>
          </div>
          <span class="service__meta">Consultando…</span>
        </article>
      `;
    }).join("");
  }

  async function loadHealth({ silentPanel = false } = {}) {
    if (refresh) refresh.disabled = true;
    try {
      const config = await getConfig();
      if (!silentPanel) {
        renderDiagnosticsPending(config.backends);
      }
      const checks = await checkBackends();
      writeCachedHealth(checks);
      renderDiagnosticsPanel(checks);
    } catch (error) {
      if (services) services.innerHTML = `<p class="service__state--error">${escapeHtml(error.message)}</p>`;
    } finally {
      if (refresh) refresh.disabled = false;
    }
  }

  async function initHealth() {
    const cached = readCachedHealth();
    if (cached) {
      renderDiagnosticsPanel(cached.checks);
      loadHealth({ silentPanel: true });
      return;
    }
    try {
      await getConfig();
    } catch {
      return;
    }
    loadHealth({ silentPanel: false });
  }

  refresh?.addEventListener("click", () => loadHealth());

  // ---------- Empleados (carga automática con caché de sesión) ----------
  const estadoEmpleados = document.getElementById("estado-empleados");
  const formBuscarEmpleados = document.getElementById("form-buscar-empleados");
  const ordenEmpleados = document.getElementById("empleados-orden");
  const direccionEmpleados = document.getElementById("empleados-direccion");
  const textoEmpleados = document.getElementById("empleados-texto");
  const tablaEmpleados = document.getElementById("tabla-empleados");
  const empleadosBody = document.getElementById("empleados-body");
  const EMPLEADOS_CACHE_KEY = "psa_empleados_cache_v1";
  let listaEmpleados = [];

  function aplicarVistaEmpleados() {
    const procesados = filtrarYOrdenarEmpleados(listaEmpleados, {
      texto: textoEmpleados?.value || "",
      criterio: ordenEmpleados?.value || "legajo",
      direccion: direccionEmpleados?.dataset.direction || "asc"
    });
    renderEmpleados(procesados, empleadosBody, tablaEmpleados, estadoEmpleados, paginacionEmpleados, {
      totalOriginal: listaEmpleados.length
    });
  }

  const paginacionEmpleados = createPagination({
    name: "empleados",
    topEl: document.getElementById("empleados-paginacion-top"),
    bottomEl: document.getElementById("empleados-paginacion-bottom"),
    initialSize: 10,
    allLabel: "todos",
    onChange: () => aplicarVistaEmpleados()
  });

  formBuscarEmpleados?.addEventListener("submit", (event) => {
    event.preventDefault();
    paginacionEmpleados.setPage(0);
    aplicarVistaEmpleados();
  });

  textoEmpleados?.addEventListener("input", () => {
    paginacionEmpleados.setPage(0);
    aplicarVistaEmpleados();
  });

  ordenEmpleados?.addEventListener("change", () => {
    actualizarBotonDireccion(direccionEmpleados, ordenEmpleados.value === "costo" ? "desc" : "asc");
    paginacionEmpleados.setPage(0);
    aplicarVistaEmpleados();
  });

  direccionEmpleados?.addEventListener("click", () => {
    const next = direccionEmpleados.dataset.direction === "asc" ? "desc" : "asc";
    actualizarBotonDireccion(direccionEmpleados, next);
    aplicarVistaEmpleados();
  });

  async function cargarEmpleadosAuto() {
    let tieneCache = false;
    try {
      const cached = JSON.parse(sessionStorage.getItem(EMPLEADOS_CACHE_KEY) || "null");
      if (Array.isArray(cached) && cached.length > 0) {
        listaEmpleados = cached;
        aplicarVistaEmpleados();
        tieneCache = true;
      }
    } catch {
      // Ignorar errores de caché
    }

    const slowTimer = tieneCache
      ? null
      : setTimeout(() => {
        setBannerState(estadoEmpleados, "Consultando empleados…", "loading", { beforeTable: true });
      }, 400);

    try {
      listaEmpleados = await getEmpleados();
      clearTimeout(slowTimer);
      try { sessionStorage.setItem(EMPLEADOS_CACHE_KEY, JSON.stringify(listaEmpleados)); } catch {}
      paginacionEmpleados.setPage(0);
      aplicarVistaEmpleados();
    } catch (error) {
      clearTimeout(slowTimer);
      if (!tieneCache) {
        listaEmpleados = [];
        empleadosBody.innerHTML = "";
        tablaEmpleados.hidden = true;
        paginacionEmpleados.hide();
      }
      setBannerState(estadoEmpleados, `No se pudieron cargar los empleados: ${error.message}`, "error", { beforeTable: true });
    }
  }

  if (document.documentElement.dataset.espacio === "empleados") {
    cargarEmpleadosAuto();
  }

  // ---------- Pedir proyecto (con combobox buscable de clientes) ----------
  const formPedirProyecto = document.getElementById("form-pedir-proyecto");
  const botonCrearProyecto = document.getElementById("crear-proyecto");
  const botonLimpiarProyecto = document.getElementById("limpiar-proyecto");
  const estadoPedirProyecto = document.getElementById("estado-pedir-proyecto");
  const resultadoPedirProyecto = document.getElementById("resultado-pedir-proyecto");
  const selectProyectoProducto = document.getElementById("proyecto-producto");
  const selectProyectoVersion = document.getElementById("proyecto-version");

  function createSearchableCombobox({ rootId, hiddenId, triggerId, panelId, searchId, listId }) {
    const root = document.getElementById(rootId);
    const hidden = document.getElementById(hiddenId);
    const trigger = document.getElementById(triggerId);
    const valueEl = trigger?.querySelector(".combobox__value");
    const panel = document.getElementById(panelId);
    const search = document.getElementById(searchId);
    const list = document.getElementById(listId);
    let options = [];
    let placeholderText = "Elegí una opción";

    function renderList(query = "") {
      if (!list) return;
      const q = query.trim().toLowerCase();
      const filtered = q
        ? options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
        : options;

      if (filtered.length === 0) {
        list.innerHTML = `<li class="combobox__empty">${options.length === 0 ? "No hay clientes disponibles para esta versión." : "No se encontraron clientes."}</li>`;
        return;
      }

      const currentVal = hidden?.value || "";
      list.innerHTML = filtered.map((o) => `
        <li role="presentation">
          <button type="button" class="combobox__option" role="option" aria-selected="${o.value === currentVal}" data-combo-value="${escapeHtml(o.value)}" data-combo-label="${escapeHtml(o.label)}">
            <span>${escapeHtml(o.label)}</span>
          </button>
        </li>
      `).join("");
    }

    function open() {
      if (!panel || trigger?.disabled) return;
      panel.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      if (search) {
        search.value = "";
        renderList("");
        requestAnimationFrame(() => search.focus());
      }
    }

    function close() {
      if (!panel || panel.hidden) return;
      panel.hidden = true;
      trigger?.setAttribute("aria-expanded", "false");
    }

    function select(val, label) {
      if (hidden) hidden.value = val;
      if (valueEl) {
        valueEl.textContent = val ? label : placeholderText;
        valueEl.classList.toggle("is-placeholder", !val);
      }
      close();
    }

    function setDisabled(disabled, placeholder) {
      placeholderText = placeholder;
      options = [];
      if (hidden) hidden.value = "";
      if (root) root.dataset.disabled = String(disabled);
      if (trigger) trigger.disabled = disabled;
      if (valueEl) {
        valueEl.textContent = placeholder;
        valueEl.classList.add("is-placeholder");
      }
      close();
    }

    function setOptions(items, placeholder) {
      placeholderText = placeholder;
      options = items;
      if (hidden) hidden.value = "";
      if (root) root.dataset.disabled = "false";
      if (trigger) trigger.disabled = false;
      if (valueEl) {
        valueEl.textContent = placeholder;
        valueEl.classList.add("is-placeholder");
      }
      renderList("");
    }

    trigger?.addEventListener("click", () => {
      if (panel?.hidden) open();
      else close();
    });

    search?.addEventListener("input", () => renderList(search.value));
    search?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        trigger?.focus();
      }
    });

    list?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-combo-value]");
      if (!btn) return;
      select(btn.dataset.comboValue, btn.dataset.comboLabel);
    });

    document.addEventListener("click", (event) => {
      if (panel && !panel.hidden && root && !root.contains(event.target)) {
        close();
      }
    });

    return { setDisabled, setOptions, reset: (placeholder) => setDisabled(true, placeholder) };
  }

  const comboProyectoCliente = createSearchableCombobox({
    rootId: "proyecto-cliente-combo",
    hiddenId: "proyecto-cliente",
    triggerId: "proyecto-cliente-trigger",
    panelId: "proyecto-cliente-panel",
    searchId: "proyecto-cliente-search",
    listId: "proyecto-cliente-list"
  });

  let todosLosClientesProyecto = null;

  async function cargarTodosLosClientesProyecto() {
    if (todosLosClientesProyecto) return todosLosClientesProyecto;
    const porCodigo = new Map();
    const registrar = (cliente) => {
      const codigo = String(cliente?.codigo ?? cliente?.clienteCodigo ?? cliente?.id ?? "").trim();
      const razonSocial = String(cliente?.razonSocial ?? cliente?.nombre ?? codigo).trim();
      if (codigo && razonSocial) porCodigo.set(codigo, razonSocial);
    };

    const consultasUsuarios = USUARIOS_DEMO.map((usuario) =>
      apiProductos("api/usuarios/actual", { usuario: usuario.codigo })
        .then((actual) => actual?.cliente || null)
        .catch(() => null)
    );

    let consultasPorVersion = [];
    try {
      const productos = await apiProductos("api/productos");
      consultasPorVersion = (Array.isArray(productos) ? productos : []).flatMap((producto) =>
        (Array.isArray(producto.versiones) ? producto.versiones : []).map((version) =>
          apiProductos(
            `api/productos/${encodeURIComponent(producto.codigo)}/versiones/${encodeURIComponent(version.numero)}/clientes`
          )
            .then((clientes) => (Array.isArray(clientes) ? clientes : []))
            .catch(() => [])
        )
      );
    } catch {}

    const respuestas = await Promise.all([...consultasUsuarios, ...consultasPorVersion]);
    respuestas.forEach((respuesta) => {
      if (Array.isArray(respuesta)) respuesta.forEach(registrar);
      else if (respuesta) registrar(respuesta);
    });

    todosLosClientesProyecto = [...porCodigo.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es", { sensitivity: "base" }));
    return todosLosClientesProyecto;
  }

  async function vincularClienteVersion(payload) {
    const cuerpo = {
      clienteCodigo: Number(payload.clienteCodigo),
      productoCodigo: Number(payload.productoCodigo),
      versionNumero: payload.versionNumero
    };
    try {
      await apiProductos("api/clientes-versiones", { method: "POST", body: cuerpo });
    } catch (error) {
      const mensaje = String(error?.message || "");
      if (!/ya (existe|está|esta|registrad|tiene)|duplicad|conflicto|already exists|409/i.test(mensaje)) throw error;
    }
  }

  async function cargarProductosParaProyecto() {
    if (!selectProyectoProducto) return;
    try {
      const productos = await apiProductos("api/productos");
      selectProyectoProducto.innerHTML = opcionesProductos(productos, "Elegí un producto");
    } catch (error) {
      selectProyectoProducto.innerHTML = '<option value="">No se pudieron cargar productos</option>';
      setBannerState(estadoPedirProyecto, `No se pudieron cargar los productos: ${error.message}`, "error");
    }
  }

  selectProyectoProducto?.addEventListener("change", async () => {
    const prodCod = selectProyectoProducto.value;
    comboProyectoCliente.setDisabled(true, "Elegí primero una versión");

    if (!prodCod) {
      selectProyectoVersion.innerHTML = '<option value="">Elegí primero un producto</option>';
      selectProyectoVersion.disabled = true;
      return;
    }

    selectProyectoVersion.disabled = true;
    selectProyectoVersion.innerHTML = '<option value="">Cargando versiones…</option>';
    try {
      const versiones = await apiProductos(`api/productos/${encodeURIComponent(prodCod)}/versiones`);
      const vigentes = (Array.isArray(versiones) ? versiones : []).filter((v) => !v.estado || v.estado === "vigente");
      selectProyectoVersion.innerHTML = '<option value="">Elegí una versión</option>' + vigentes
        .map((v) => `<option value="${escapeHtml(v.numero)}">${escapeHtml(v.numero)}${v.nombre ? ` · ${escapeHtml(v.nombre)}` : ""}</option>`)
        .join("");
      selectProyectoVersion.disabled = false;
    } catch (error) {
      selectProyectoVersion.innerHTML = '<option value="">Error al cargar versiones</option>';
      setBannerState(estadoPedirProyecto, `No se pudieron cargar las versiones: ${error.message}`, "error");
    }
  });

  selectProyectoVersion?.addEventListener("change", async () => {
    const prodCod = selectProyectoProducto.value;
    const verNum = selectProyectoVersion.value;

    if (!prodCod || !verNum) {
      comboProyectoCliente.setDisabled(true, "Elegí primero una versión");
      return;
    }

    comboProyectoCliente.setDisabled(true, "Cargando clientes…");
    try {
      const clientes = await cargarTodosLosClientesProyecto();
      comboProyectoCliente.setOptions(
        clientes,
        clientes.length > 0 ? "Elegí un cliente" : "Sin clientes disponibles"
      );
    } catch (error) {
      comboProyectoCliente.setDisabled(true, "Sin clientes disponibles");
      setBannerState(estadoPedirProyecto, `No se pudieron cargar los clientes: ${error.message}`, "error");
    }
  });

  if (document.documentElement.dataset.espacio === "pedir-proyecto") {
    cargarProductosParaProyecto();
    cargarTodosLosClientesProyecto().catch(() => {});
  }

  formPedirProyecto?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const validacion = validarAltaProyecto(new FormData(formPedirProyecto));
    if (!validacion.valido) {
      resultadoPedirProyecto.hidden = true;
      setBannerState(estadoPedirProyecto, validacion.mensaje, "error");
      return;
    }

    botonCrearProyecto.disabled = true;
    botonLimpiarProyecto.disabled = true;
    setBannerState(estadoPedirProyecto, "Vinculando cliente y registrando proyecto…", "loading");
    try {
      await vincularClienteVersion(validacion.payload);
      const proyecto = await crearProyecto(validacion.payload);
      renderProyectoCreado(proyecto, resultadoPedirProyecto, estadoPedirProyecto);
      formPedirProyecto.reset();
      if (selectProyectoVersion) {
        selectProyectoVersion.innerHTML = '<option value="">Elegí primero un producto</option>';
        selectProyectoVersion.disabled = true;
      }
      comboProyectoCliente.reset("Elegí primero una versión");
    } catch (error) {
      resultadoPedirProyecto.innerHTML = "";
      resultadoPedirProyecto.hidden = true;
      setBannerState(estadoPedirProyecto, `No se pudo completar el alta: ${error.message}`, "error");
    } finally {
      botonCrearProyecto.disabled = false;
      botonLimpiarProyecto.disabled = false;
    }
  });

  botonLimpiarProyecto?.addEventListener("click", () => {
    formPedirProyecto?.reset();
    if (selectProyectoVersion) {
      selectProyectoVersion.innerHTML = '<option value="">Elegí primero un producto</option>';
      selectProyectoVersion.disabled = true;
    }
    comboProyectoCliente.reset("Elegí primero una versión");
    hideAnimated(resultadoPedirProyecto, () => { resultadoPedirProyecto.innerHTML = ""; });
    setBannerState(estadoPedirProyecto, "", "info", { hidden: true });
  });

  initHealth();
  setInterval(() => loadHealth({ silentPanel: true }), HEALTH_INTERVAL_MS);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

// =============================================================================
// Squad 9 · Productos: portal de ideas (HU-18, HU-19) y catálogo (HU-10, HU-11).
// Contrato: docs/arquitectura/api-modulo.md del repositorio 2026-2c-tpg-squad-9.
// =============================================================================

const SQUAD_PRODUCTOS = 9;
const TIMEOUT_PRODUCTOS_MS = 20000;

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
    throw new Error("No se pudo conectar con el servicio de Producto");
  }
  const datos = await response.json().catch(() => null);
  if (!response.ok) throw new Error(datos?.mensaje || `HTTP ${response.status}`);
  return datos;
}

function unirLista(campos) {
  if (campos.length === 1) return campos[0];
  if (campos.length === 2) return `${campos[0]} y ${campos[1]}`;
  return `${campos.slice(0, -1).join(", ")} y ${campos[campos.length - 1]}`;
}

function formatearGrupo(campos, sufijo = "") {
  if (campos.length === 0) return "";
  const [primero, ...resto] = campos;
  const nombres = [primero.conArt, ...resto.map((c) => c.sinArt)];
  return `${unirLista(nombres)}${sufijo ? ` ${sufijo}` : ""}`;
}

function formatearFaltantes(completar = [], elegir = [], { sufijoCompletar = "" } = {}) {
  const partes = [];
  if (elegir.length > 0) partes.push(`elegí ${unirLista(elegir)}`);
  if (completar.length > 0) {
    const textoCompletar = typeof completar[0] === "string"
      ? `${unirLista(completar)}${sufijoCompletar ? ` ${sufijoCompletar}` : ""}`
      : formatearGrupo(completar, sufijoCompletar);
    partes.push(`completá ${textoCompletar}`);
  }
  if (partes.length === 0) return "";
  const texto = partes.join(" y ");
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`;
}

function mostrarEstadoProductos(elemento, mensaje, tipo = "ok", beforeTable = false, hidden = false) {
  const tone = { ok: "ok", cargando: "loading", error: "error" }[tipo] || "info";
  setBannerState(elemento, mensaje, tone, { beforeTable, hidden });
}

function opcionesProductos(productos, textoVacio, elegido = "") {
  return `<option value="">${escapeHtml(textoVacio)}</option>` + productos
    .map((p) => `<option value="${escapeHtml(p.codigo)}"${String(p.codigo) === String(elegido) ? " selected" : ""}>${escapeHtml(p.nombre)}</option>`)
    .join("");
}

function ordenarIdeas(ideas, criterio, direccion) {
  const factor = direccion === "asc" ? 1 : -1;
  return [...ideas].sort((a, b) => {
    let cmp = 0;
    if (criterio === "votos") {
      cmp = (Number(a.votos) || 0) - (Number(b.votos) || 0);
    } else if (criterio === "votada") {
      cmp = (a.votadaPorMi ? 1 : 0) - (b.votadaPorMi ? 1 : 0);
      if (cmp !== 0) return cmp * factor;
      const votosDiff = (Number(b.votos) || 0) - (Number(a.votos) || 0);
      if (votosDiff !== 0) return votosDiff;
      return (Number(a.codigo) || 0) - (Number(b.codigo) || 0);
    } else if (criterio === "creacion") {
      const fechaA = a.fechaPublicacion || a.fechaCreacion || a.creadaEn || a.createdAt;
      const fechaB = b.fechaPublicacion || b.fechaCreacion || b.creadaEn || b.createdAt;
      if (fechaA && fechaB) cmp = new Date(fechaA).getTime() - new Date(fechaB).getTime();
      else cmp = (Number(a.codigo) || 0) - (Number(b.codigo) || 0);
    } else if (criterio === "titulo") {
      cmp = String(a.titulo || "").localeCompare(String(b.titulo || ""), "es", { sensitivity: "base" });
    } else if (criterio === "producto") {
      cmp = String(a.producto?.nombre || "").localeCompare(String(b.producto?.nombre || ""), "es", { sensitivity: "base" });
    } else if (criterio === "cuatrimestre") {
      cmp = String(a.cuatrimestre || "").localeCompare(String(b.cuatrimestre || ""), "es", { sensitivity: "base" });
    }
    if (cmp === 0) cmp = (Number(a.codigo) || 0) - (Number(b.codigo) || 0);
    return cmp * factor;
  });
}

// ---------- Espacio 01: Portal de ideas (HU-19, votar) ----------

function iniciarPortalIdeas() {
  const formulario = document.getElementById("form-buscar-ideas");
  const producto = document.getElementById("ideas-producto");
  const orden = document.getElementById("ideas-orden");
  const direccion = document.getElementById("ideas-direccion");
  const texto = document.getElementById("ideas-texto");
  const estado = document.getElementById("estado-ideas");
  const tabla = document.getElementById("tabla-ideas");
  const cuerpo = document.getElementById("ideas-body");
  let ultimaPaginaContenido = [];
  let debounceTimer = null;

  const paginacion = createPagination({
    name: "ideas",
    topEl: document.getElementById("ideas-paginacion-top"),
    bottomEl: document.getElementById("ideas-paginacion-bottom"),
    initialSize: 10,
    allLabel: "todas",
    onChange: () => listar({ desdeAccion: true })
  });

  const queryInicial = new URLSearchParams(location.search).get("q");
  if (queryInicial && texto) texto.value = queryInicial;
  apiProductos("api/productos")
    .then((productos) => { producto.innerHTML = opcionesProductos(productos, "Todos"); })
    .catch(() => { /* el listado funciona igual sin el filtro por producto */ });

  function renderizarFilas() {
    const dirActual = direccion?.dataset.direction || "desc";
    const ordenadas = ordenarIdeas(ultimaPaginaContenido, orden?.value || "votos", dirActual);
    cuerpo.innerHTML = ordenadas.map((idea) => `<tr data-testid="fila-idea">
        <td><span class="vote-pill" data-testid="votos-idea">${escapeHtml(idea.votos)}</span></td>
        <td>
          <span class="idea-title">${escapeHtml(idea.titulo)}</span>
          ${idea.descripcion ? `<span class="idea-desc">${escapeHtml(idea.descripcion)}</span>` : ""}
        </td>
        <td><span class="badge badge--teal">${escapeHtml(idea.producto.nombre)}</span></td>
        <td><span class="badge badge--neutral">${escapeHtml(idea.cuatrimestre)}</span></td>
        <td>${idea.votadaPorMi
          ? '<button class="button button--outline button--sm" type="button" disabled data-testid="idea-votada">✓ Votado</button>'
          : `<button class="button button--dark button--sm" type="button" data-idea="${escapeHtml(idea.codigo)}" data-testid="votar-idea">Votar idea</button>`}</td>
      </tr>`).join("");
  }

  const IDEAS_CACHE_PREFIX = "psa_ideas_cache_v1_";

  function cacheKeyIdeas() {
    if (texto.value.trim() || producto.value || paginacion.page !== 0) return null;
    return `${IDEAS_CACHE_PREFIX}${getActiveUserCode()}`;
  }

  async function listar({ desdeAccion = false } = {}) {
    const cacheKey = cacheKeyIdeas();
    let tieneCache = false;
    if (!desdeAccion && cacheKey) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
        if (cached && Array.isArray(cached.contenido) && cached.contenido.length > 0) {
          ultimaPaginaContenido = cached.contenido;
          renderizarFilas();
          tabla.hidden = false;
          paginacion.update(cached.total);
          tieneCache = true;
        }
      } catch {
        // Ignorar errores de caché
      }
    }

    if (!tabla.hidden && !tieneCache) tabla.classList.add("is-loading");
    const parametros = new URLSearchParams({
      pagina: String(paginacion.page),
      tamanio: String(paginacion.size)
    });
    if (texto.value.trim()) parametros.set("q", texto.value.trim());
    if (producto.value) parametros.set("productoCodigo", producto.value);
    try {
      const resultado = await apiProductos(`api/ideas?${parametros}`, { usuario: getActiveUserCode() });
      ultimaPaginaContenido = Array.isArray(resultado.contenido) ? resultado.contenido : [];
      if (cacheKey) {
        try { sessionStorage.setItem(cacheKey, JSON.stringify({ contenido: ultimaPaginaContenido, total: resultado.total })); } catch {}
      }
      renderizarFilas();
      tabla.hidden = ultimaPaginaContenido.length === 0;
      paginacion.update(resultado.total);
      const paginas = Math.max(1, Math.ceil(resultado.total / paginacion.size));
      if (resultado.total === 0) {
        mostrarEstadoProductos(estado, "No hay ideas que cumplan la búsqueda.", "cargando", true, false);
      } else {
        mostrarEstadoProductos(
          estado,
          `${resultado.total} idea${resultado.total === 1 ? "" : "s"} · página ${paginacion.page + 1} de ${paginas}.`,
          "ok",
          true,
          true
        );
      }
    } catch (error) {
      if (!tieneCache) {
        ultimaPaginaContenido = [];
        cuerpo.innerHTML = "";
        tabla.hidden = true;
        paginacion.hide();
      }
      mostrarEstadoProductos(estado, `No se pudieron cargar las ideas: ${error.message}`, "error", true);
    } finally {
      tabla.classList.remove("is-loading");
    }
  }

  async function votar(boton) {
    boton.disabled = true;
    try {
      const idea = await apiProductos(`api/ideas/${boton.dataset.idea}/votos`, { method: "POST", usuario: getActiveUserCode() });
      await listar();
      mostrarEstadoProductos(estado, `Voto registrado: "${idea.titulo}" tiene ${idea.votos} voto${idea.votos === 1 ? "" : "s"}.`, "ok", true);
    } catch (error) {
      boton.disabled = false;
      mostrarEstadoProductos(estado, `No se pudo votar: ${error.message}`, "error", true);
    }
  }

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    clearTimeout(debounceTimer);
    paginacion.setPage(0);
    listar({ desdeAccion: true });
  });
  texto.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const delay = texto.value.trim() === "" ? 0 : 280;
    debounceTimer = setTimeout(() => {
      paginacion.setPage(0);
      listar({ desdeAccion: true });
    }, delay);
  });
  window.addEventListener("psa:user-change", () => { paginacion.setPage(0); listar({ desdeAccion: true }); });
  producto.addEventListener("change", () => { paginacion.setPage(0); listar({ desdeAccion: true }); });
  function setDireccion(dir) {
    if (!direccion) return;
    direccion.dataset.direction = dir;
    const textEl = direccion.querySelector(".dir-toggle__text");
    if (textEl) textEl.textContent = dir === "asc" ? "Ascendente" : "Descendente";
  }

  orden?.addEventListener("change", () => {
    const esAlfabetico = orden.value === "titulo" || orden.value === "producto";
    setDireccion(esAlfabetico ? "asc" : "desc");
    renderizarFilas();
  });

  direccion?.addEventListener("click", () => {
    const next = direccion.dataset.direction === "asc" ? "desc" : "asc";
    setDireccion(next);
    renderizarFilas();
  });
  cuerpo.addEventListener("click", (evento) => {
    const boton = evento.target.closest('[data-testid="votar-idea"]');
    if (boton) votar(boton);
  });
  listar();
}

// ---------- Publicar una idea ----------

function iniciarPublicarIdea() {
  const formulario = document.getElementById("form-publicar-idea");
  const cliente = document.getElementById("idea-cliente");
  const producto = document.getElementById("idea-producto");
  const titulo = document.getElementById("idea-titulo");
  const descripcion = document.getElementById("idea-descripcion");
  const boton = document.getElementById("publicar-idea");
  const estado = document.getElementById("estado-idea");

  async function mostrarCliente() {
    cliente.value = "Consultando…";
    try {
      const actual = await apiProductos("api/usuarios/actual", { usuario: getActiveUserCode() });
      cliente.value = actual.cliente.razonSocial;
    } catch (error) {
      cliente.value = "";
      mostrarEstadoProductos(estado, `No se pudo identificar al usuario: ${error.message}`, "error");
    }
  }

  window.addEventListener("psa:user-change", mostrarCliente);
  mostrarCliente();
  apiProductos("api/productos")
    .then((productos) => { producto.innerHTML = opcionesProductos(productos, "Elegí un producto"); })
    .catch((error) => mostrarEstadoProductos(estado, `No se pudo cargar el catálogo: ${error.message}`, "error"));

  formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const elegir = [];
    const completar = [];
    if (!producto.value) elegir.push("el producto");
    if (!titulo.value.trim()) completar.push("el título de la idea");
    if (elegir.length > 0 || completar.length > 0) {
      mostrarEstadoProductos(estado, formatearFaltantes(completar, elegir), "error");
      (!producto.value ? producto : titulo).focus();
      return;
    }
    boton.disabled = true;
    mostrarEstadoProductos(estado, "Publicando la idea…", "cargando");
    try {
      const idea = await apiProductos("api/ideas", {
        method: "POST",
        usuario: getActiveUserCode(),
        body: {
          productoCodigo: producto.value ? Number(producto.value) : null,
          titulo: titulo.value,
          descripcion: descripcion.value
        }
      });
      titulo.value = "";
      descripcion.value = "";
      mostrarEstadoProductos(
        estado,
        `Idea "${idea.titulo}" publicada en ${idea.producto.nombre} (${idea.cuatrimestre}), estado ${idea.estado}, ${idea.votos} votos.`
      );
    } catch (error) {
      mostrarEstadoProductos(estado, `Publicación rechazada: ${error.message}`, "error");
    } finally {
      boton.disabled = false;
    }
  });
}

// ---------- Espacio Catálogo (consulta) y Alta de productos/versiones (HU-10, HU-11) ----------

function iniciarCatalogo() {
  const MAX_VERSIONES_VISIBLES = 4;
  const estado = document.getElementById("estado-catalogo");
  const formulario = document.getElementById("form-buscar-catalogo");
  const filtroVersiones = document.getElementById("catalogo-versiones");
  const orden = document.getElementById("catalogo-orden");
  const direccion = document.getElementById("catalogo-direccion");
  const texto = document.getElementById("catalogo-texto");
  const tabla = document.getElementById("tabla-catalogo");
  const cuerpo = document.getElementById("catalogo-body");
  const versionesExpandidas = new Set();
  let listaProductos = [];

  const paginacion = createPagination({
    name: "catalogo",
    topEl: document.getElementById("catalogo-paginacion-top"),
    bottomEl: document.getElementById("catalogo-paginacion-bottom"),
    initialSize: 10,
    allLabel: "todos",
    onChange: () => renderizarPagina()
  });

  function versionesVigentesDe(producto) {
    return (producto.versiones || []).filter((v) => v.estado === "vigente").map((v) => v.numero);
  }

  function filtrarYOrdenarProductos() {
    const q = (texto?.value || "").trim().toLowerCase();
    const modoVersiones = filtroVersiones?.value || "";
    const filtrados = listaProductos.filter((p) => {
      const vigentes = versionesVigentesDe(p);
      if (modoVersiones === "con" && vigentes.length === 0) return false;
      if (modoVersiones === "sin" && vigentes.length > 0) return false;
      if (!q) return true;
      return String(p.codigo || "").toLowerCase().includes(q)
        || String(p.nombre || "").toLowerCase().includes(q)
        || String(p.descripcion || "").toLowerCase().includes(q)
        || vigentes.some((v) => String(v).toLowerCase().includes(q));
    });

    const criterio = orden?.value || "codigo";
    const factor = (direccion?.dataset.direction || "asc") === "asc" ? 1 : -1;
    return filtrados.sort((a, b) => {
      let cmp = 0;
      if (criterio === "nombre") {
        cmp = String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" });
      } else if (criterio === "versiones") {
        cmp = versionesVigentesDe(a).length - versionesVigentesDe(b).length;
      } else {
        cmp = (Number(a.codigo) || 0) - (Number(b.codigo) || 0);
      }
      if (cmp === 0) cmp = (Number(a.codigo) || 0) - (Number(b.codigo) || 0);
      return cmp * factor;
    });
  }

  function renderizarVersiones(producto) {
    const vigentes = versionesVigentesDe(producto);
    if (vigentes.length === 0) return '<span class="badge badge--neutral">Sin versiones</span>';

    const clave = String(producto.codigo);
    const expandido = versionesExpandidas.has(clave);
    const base = vigentes.slice(0, MAX_VERSIONES_VISIBLES);
    const extras = vigentes.slice(MAX_VERSIONES_VISIBLES);
    const baseChips = base
      .map((v) => `<span class="badge badge--teal" title="${escapeHtml(v)}">${escapeHtml(v)}</span>`)
      .join("");

    if (extras.length === 0) {
      return `<div class="chip-list">${baseChips}</div>`;
    }

    const extraChips = extras
      .map((v) => `<span class="badge badge--teal" title="${escapeHtml(v)}">${escapeHtml(v)}</span>`)
      .join("");

    return `
      <div class="chip-group">
        <div class="chip-list">${baseChips}</div>
        <div class="chip-extra${expandido ? " is-open" : ""}" aria-hidden="${!expandido}">
          <div class="chip-extra__inner">${extraChips}</div>
        </div>
        <button type="button" class="badge badge--toggle" data-toggle-versiones="${escapeHtml(clave)}" data-ocultas="${extras.length}" aria-expanded="${expandido}">${expandido ? "Ver menos" : `+${extras.length} más`}</button>
      </div>
    `;
  }

  function renderizarPagina() {
    const procesados = filtrarYOrdenarProductos();
    paginacion.update(procesados.length);
    const visibles = procesados.slice(
      paginacion.page * paginacion.size,
      (paginacion.page + 1) * paginacion.size
    );

    cuerpo.innerHTML = visibles.map((p) => `<tr data-testid="fila-producto">
        <td><span class="badge badge--neutral">${escapeHtml(p.codigo)}</span></td>
        <td><strong>${escapeHtml(p.nombre)}</strong></td>
        <td>${escapeHtml(p.descripcion)}</td>
        <td>${renderizarVersiones(p)}</td>
      </tr>`).join("");
    tabla.hidden = procesados.length === 0;
    if (listaProductos.length === 0) {
      mostrarEstadoProductos(estado, "Todavía no hay productos en el catálogo.", "cargando", true, false);
    } else if (procesados.length === 0) {
      mostrarEstadoProductos(estado, "No hay productos que cumplan la búsqueda.", "cargando", true, false);
    } else {
      mostrarEstadoProductos(
        estado,
        `${procesados.length} producto${procesados.length === 1 ? "" : "s"} en el catálogo.`,
        "ok",
        true,
        true
      );
    }
  }

  formulario?.addEventListener("submit", (evento) => {
    evento.preventDefault();
    paginacion.setPage(0);
    renderizarPagina();
  });

  texto?.addEventListener("input", () => {
    paginacion.setPage(0);
    renderizarPagina();
  });

  filtroVersiones?.addEventListener("change", () => {
    paginacion.setPage(0);
    renderizarPagina();
  });

  orden?.addEventListener("change", () => {
    actualizarBotonDireccion(direccion, orden.value === "versiones" ? "desc" : "asc");
    paginacion.setPage(0);
    renderizarPagina();
  });

  direccion?.addEventListener("click", () => {
    const next = direccion.dataset.direction === "asc" ? "desc" : "asc";
    actualizarBotonDireccion(direccion, next);
    renderizarPagina();
  });

  cuerpo.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-toggle-versiones]");
    if (!boton) return;
    const clave = boton.dataset.toggleVersiones;
    const extra = boton.previousElementSibling;
    const abrir = !versionesExpandidas.has(clave);
    if (abrir) versionesExpandidas.add(clave);
    else versionesExpandidas.delete(clave);
    if (extra?.classList.contains("chip-extra")) {
      extra.classList.toggle("is-open", abrir);
      extra.setAttribute("aria-hidden", String(!abrir));
    }
    boton.setAttribute("aria-expanded", String(abrir));
    boton.textContent = abrir ? "Ver menos" : `+${boton.dataset.ocultas} más`;
  });

  const CATALOGO_CACHE_KEY = "psa_catalogo_cache_v1";

  async function listar() {
    let tieneCache = false;
    try {
      const cached = JSON.parse(sessionStorage.getItem(CATALOGO_CACHE_KEY) || "null");
      if (Array.isArray(cached) && cached.length > 0) {
        listaProductos = cached;
        renderizarPagina();
        tieneCache = true;
      }
    } catch {
      // Ignorar errores de caché
    }

    const slowTimer = tieneCache
      ? null
      : setTimeout(() => {
        mostrarEstadoProductos(estado, "Consultando el catálogo…", "cargando", true);
      }, 400);

    try {
      listaProductos = await apiProductos("api/productos");
      clearTimeout(slowTimer);
      try { sessionStorage.setItem(CATALOGO_CACHE_KEY, JSON.stringify(listaProductos)); } catch {}
      renderizarPagina();
    } catch (error) {
      clearTimeout(slowTimer);
      if (!tieneCache) {
        listaProductos = [];
        cuerpo.innerHTML = "";
        tabla.hidden = true;
        paginacion.hide();
      }
      mostrarEstadoProductos(estado, `No se pudo cargar el catálogo: ${error.message}`, "error", true);
    }
  }

  listar();
}

function iniciarAltaCatalogo() {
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

  async function cargarSelectProductos() {
    try {
      const productos = await apiProductos("api/productos");
      productoVersion.innerHTML = opcionesProductos(productos, "Elegí un producto", productoVersion.value);
    } catch (error) {
      mostrarEstadoProductos(estadoVersion, `No se pudo cargar el catálogo: ${error.message}`, "error");
    }
  }

  formProducto.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const faltantes = [];
    if (!nombreProducto.value.trim()) faltantes.push({ conArt: "el nombre", sinArt: "nombre" });
    if (!descripcionProducto.value.trim()) faltantes.push({ conArt: "la descripción", sinArt: "descripción" });
    if (faltantes.length > 0) {
      mostrarEstadoProductos(estadoProducto, formatearFaltantes(faltantes, [], { sufijoCompletar: "del producto" }), "error");
      (!nombreProducto.value.trim() ? nombreProducto : descripcionProducto).focus();
      return;
    }
    botonProducto.disabled = true;
    mostrarEstadoProductos(estadoProducto, "Registrando el producto…", "cargando");
    try {
      const creado = await apiProductos("api/productos", {
        method: "POST",
        body: { nombre: nombreProducto.value, descripcion: descripcionProducto.value }
      });
      formProducto.reset();
      mostrarEstadoProductos(estadoProducto, `Producto "${creado.nombre}" registrado con código ${creado.codigo}, ${creado.estado} y sin versiones.`);
      await cargarSelectProductos();
    } catch (error) {
      mostrarEstadoProductos(estadoProducto, `Alta de producto rechazada: ${error.message}`, "error");
    } finally {
      botonProducto.disabled = false;
    }
  });

  formVersion.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const elegir = [];
    const completar = [];
    let primerCampo = null;
    if (!productoVersion.value) { elegir.push("el producto"); primerCampo ||= productoVersion; }
    if (!numeroVersion.value.trim()) { completar.push({ conArt: "el número", sinArt: "número" }); primerCampo ||= numeroVersion; }
    if (!nombreVersion.value.trim()) { completar.push({ conArt: "el nombre", sinArt: "nombre" }); primerCampo ||= nombreVersion; }
    if (!descripcionVersion.value.trim()) { completar.push({ conArt: "la descripción", sinArt: "descripción" }); primerCampo ||= descripcionVersion; }
    if (elegir.length > 0 || completar.length > 0) {
      mostrarEstadoProductos(estadoVersion, formatearFaltantes(completar, elegir, { sufijoCompletar: "de la versión" }), "error");
      primerCampo?.focus();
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
    } catch (error) {
      mostrarEstadoProductos(estadoVersion, `Alta de versión rechazada: ${error.message}`, "error");
    } finally {
      botonVersion.disabled = false;
    }
  });

  cargarSelectProductos();
}

document.addEventListener("DOMContentLoaded", () => {
  const espacio = document.documentElement.dataset.espacio;
  if (espacio === "portal-ideas") iniciarPortalIdeas();
  if (espacio === "publicar-idea") iniciarPublicarIdea();
  if (espacio === "catalogo") iniciarCatalogo();
  if (espacio === "alta-catalogo") iniciarAltaCatalogo();
  if (espacio === "proyectos") iniciarProyectos();
  if (espacio === "tareas") iniciarTareas();
  if (espacio === "alta-tarea") iniciarAltaTarea();
});

// Implementaciones: Proyectos y Tareas
async function apiOperaciones(path, { method = "GET", body } = {}) {
  const url = await getBackendUrl(SQUAD_OPERACIONES, path);
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url, {
      method,
      mode: "cors",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_OPERACIONES_MS)
    });
  } catch {
    throw new Error("No se pudo conectar con el servicio de Implementaciones");
  }

  const datos = await response.json().catch(() => null);
  if (!response.ok) throw new Error(datos?.mensaje || `HTTP ${response.status}`);
  return datos;
}

function badgeClaseEstado(estado) {
  const norm = String(estado || "").toLowerCase();
  if (norm === "finalizado" || norm === "completada") return "badge--ok";
  if (norm === "bloqueado" || norm === "bloqueada") return "badge--warn";
  if (norm === "cancelado" || norm === "cancelada") return "badge--err";
  if (norm === "en proceso") return "badge--teal";
  return "badge--neutral";
}

function capitalizar(texto) {
  const s = String(texto || "");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function iniciarProyectos() {
  const formulario = document.getElementById("form-buscar-proyectos");
  const estado = document.getElementById("estado-proyectos");
  const filtroEstado = document.getElementById("proyectos-filtro-estado");
  const orden = document.getElementById("proyectos-orden");
  const direccion = document.getElementById("proyectos-direccion");
  const texto = document.getElementById("proyectos-texto");
  const tabla = document.getElementById("tabla-proyectos");
  const cuerpo = document.getElementById("proyectos-body");
  const PROYECTOS_CACHE_KEY = "psa_proyectos_cache_v1";
  const CLIENTES_CACHE_KEY = "psa_clientes_proyectos_cache_v1";
  let listaProyectos = [];
  let cargandoNombresClientes = false;
  const nombresClientes = new Map();

  try {
    const cachedClientes = JSON.parse(sessionStorage.getItem(CLIENTES_CACHE_KEY) || "{}");
    Object.entries(cachedClientes).forEach(([codigo, nombre]) => nombresClientes.set(codigo, nombre));
  } catch {}

  async function cargarNombresClientes() {
    if (cargandoNombresClientes) return;
    cargandoNombresClientes = true;
    try {
      const pendientes = new Map();
      listaProyectos.forEach((proyecto) => {
        const producto = String(proyecto.productoCodigo || "").trim();
        const version = String(proyecto.versionNumero || "").trim();
        const codigo = String(proyecto.clienteCodigo || "").trim();
        if (!producto || !version || !codigo || nombresClientes.has(codigo)) return;
        pendientes.set(`${producto}::${version}`, { producto, version });
      });
      if (pendientes.size === 0) return;

      await Promise.all([...pendientes.values()].map(async ({ producto, version }) => {
        try {
          const clientes = await apiProductos(
            `api/productos/${encodeURIComponent(producto)}/versiones/${encodeURIComponent(version)}/clientes`
          );
          (Array.isArray(clientes) ? clientes : []).forEach((cliente) => {
            const codigo = String(cliente.codigo ?? cliente.clienteCodigo ?? cliente.id ?? "").trim();
            const nombre = String(cliente.razonSocial ?? cliente.nombre ?? codigo).trim();
            if (codigo && nombre) nombresClientes.set(codigo, nombre);
          });
        } catch {}
      }));

      try { sessionStorage.setItem(CLIENTES_CACHE_KEY, JSON.stringify(Object.fromEntries(nombresClientes))); } catch {}
      renderizar();
    } finally {
      cargandoNombresClientes = false;
    }
  }

  const paginacion = createPagination({
    name: "proyectos",
    topEl: document.getElementById("proyectos-paginacion-top"),
    bottomEl: document.getElementById("proyectos-paginacion-bottom"),
    initialSize: 10,
    allLabel: "todos",
    onChange: () => renderizar()
  });

  function filtrarYOrdenar() {
    const q = (texto?.value || "").trim().toLowerCase();
    const est = filtroEstado?.value || "";
    const filtrados = listaProyectos.filter((p) => {
      if (est && p.estado !== est) return false;
      if (!q) return true;
      return String(p.codigo || "").toLowerCase().includes(q)
        || String(p.nombre || "").toLowerCase().includes(q)
        || String(p.clienteCodigo || "").toLowerCase().includes(q)
        || String(nombresClientes.get(p.clienteCodigo) || "").toLowerCase().includes(q)
        || String(p.productoCodigo || "").toLowerCase().includes(q);
    });
    const crit = orden?.value || "codigo";
    const factor = (direccion?.dataset.direction || "asc") === "asc" ? 1 : -1;
    return filtrados.sort((a, b) => {
      let cmp = 0;
      if (crit === "nombre") cmp = String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" });
      else if (crit === "horas") cmp = (Number(a.horasAcumuladas) || 0) - (Number(b.horasAcumuladas) || 0);
      else if (crit === "costo") cmp = (Number(a.costoAcumulado) || 0) - (Number(b.costoAcumulado) || 0);
      else cmp = String(a.codigo || "").localeCompare(String(b.codigo || ""), "es", { numeric: true, sensitivity: "base" });
      return cmp * factor;
    });
  }

  const editorFechas = document.getElementById("editor-fechas-proyecto");
  const editorFechasTitulo = document.getElementById("editor-fechas-titulo");
  const formEditarFechas = document.getElementById("form-editar-fechas-proyecto");
  const inputEditarInicio = document.getElementById("editar-proyecto-inicio");
  const inputEditarFin = document.getElementById("editar-proyecto-fin");
  const btnGuardarFechas = document.getElementById("guardar-fechas-proyecto");
  const btnCerrarFechas = document.getElementById("cerrar-fechas-proyecto");
  let codigoEditandoFechas = null;

  function cerrarEditorFechas() {
    codigoEditandoFechas = null;
    if (editorFechas) editorFechas.hidden = true;
  }

  function abrirEditorFechas(proyecto) {
    if (!editorFechas || !proyecto) return;
    codigoEditandoFechas = proyecto.codigo;
    if (editorFechasTitulo) {
      editorFechasTitulo.textContent = `Actualizar fechas de ${proyecto.codigo} · ${proyecto.nombre}`;
    }
    if (inputEditarInicio) inputEditarInicio.value = proyecto.fechaInicio || "";
    if (inputEditarFin) inputEditarFin.value = proyecto.fechaFin || "";
    editorFechas.hidden = false;
    inputEditarInicio?.focus();
  }

  function invalidarCacheProyectos() {
    try { sessionStorage.removeItem(PROYECTOS_CACHE_KEY); } catch {}
  }

  function renderizar({ mantenerBanner = false } = {}) {
    const procesados = filtrarYOrdenar();
    paginacion.update(procesados.length);
    const visibles = procesados.slice(paginacion.page * paginacion.size, (paginacion.page + 1) * paginacion.size);
    cuerpo.innerHTML = visibles.map((p) => {
      const cerrado = p.estado === "cancelado" || p.estado === "finalizado";
      const textoFechas = p.fechaInicio
        ? `<span class="idea-desc">Inicio: ${escapeHtml(p.fechaInicio)}${p.fechaFin ? ` · Fin aprox.: ${escapeHtml(p.fechaFin)}` : ""}</span>`
        : "";
      return `<tr>
        <td><span class="badge badge--neutral">${escapeHtml(p.codigo)}</span></td>
        <td><strong>${escapeHtml(p.nombre)}</strong><span class="idea-desc">Cliente: ${escapeHtml(nombresClientes.get(p.clienteCodigo) || p.clienteCodigo || "—")}</span>${textoFechas}</td>
        <td>${escapeHtml(p.productoCodigo)} · ${/^v/i.test(String(p.versionNumero || "")) ? "" : "v"}${escapeHtml(p.versionNumero)}</td>
        <td><span class="badge ${badgeClaseEstado(p.estado)}">${escapeHtml(capitalizar(p.estado))}</span></td>
        <td class="table-cell--num">${Number(p.horasAcumuladas || 0).toFixed(1)} hs</td>
        <td class="table-cell--num">$${Number(p.costoAcumulado || 0).toFixed(2)}</td>
        <td>
          <div class="table-actions table-actions--stack">
            <a class="button button--outline button--sm" href="?espacio=tareas&proyecto=${encodeURIComponent(p.codigo)}">Tareas</a>
            ${p.estado === "nuevo" ? `<button type="button" class="button button--dark button--sm" data-iniciar-proyecto="${escapeHtml(p.codigo)}">Iniciar</button>` : ""}
            ${p.estado === "bloqueado" ? `<button type="button" class="button button--dark button--sm" data-reanudar-proyecto="${escapeHtml(p.codigo)}">Reanudar</button>` : ""}
            ${p.estado === "nuevo" || p.estado === "en proceso" ? `<button type="button" class="button button--outline button--sm" data-bloquear-proyecto="${escapeHtml(p.codigo)}">Bloquear</button>` : ""}
            ${p.estado === "en proceso" ? `<button type="button" class="button button--primary button--sm" data-finalizar-proyecto="${escapeHtml(p.codigo)}">Finalizar</button>` : ""}
            ${!cerrado ? `<button type="button" class="button button--outline button--sm" data-editar-fechas-proyecto="${escapeHtml(p.codigo)}">Fechas</button>` : ""}
            ${!cerrado ? `<button type="button" class="button button--outline button--sm" data-cancelar-proyecto="${escapeHtml(p.codigo)}">Cancelar</button>` : ""}
          </div>
        </td>
      </tr>`;
    }).join("");
    tabla.hidden = procesados.length === 0;
    if (listaProyectos.length === 0) {
      setBannerState(estado, "Todavía no hay proyectos registrados.", "info", { beforeTable: true });
    } else if (procesados.length === 0) {
      setBannerState(estado, "No hay proyectos que coincidan con el filtro.", "info", { beforeTable: true });
    } else if (!mantenerBanner) {
      setBannerState(estado, "", "ok", { beforeTable: true, hidden: true });
    }
  }

  async function cargar({ usarCache = false, mantenerBanner = false } = {}) {
    let tieneCache = false;
    if (usarCache) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(PROYECTOS_CACHE_KEY) || "null");
        if (Array.isArray(cached) && cached.length > 0) {
          listaProyectos = cached;
          renderizar({ mantenerBanner });
          cargarNombresClientes();
          tieneCache = true;
        }
      } catch {
        // Ignorar errores de caché
      }
    }

    const slowTimer = tieneCache
      ? null
      : setTimeout(() => {
        setBannerState(estado, "Consultando proyectos…", "loading", { beforeTable: true });
      }, 400);

    try {
      const datos = await apiOperaciones("api/proyectos");
      clearTimeout(slowTimer);
      listaProyectos = Array.isArray(datos) ? datos : [];
      try { sessionStorage.setItem(PROYECTOS_CACHE_KEY, JSON.stringify(listaProyectos)); } catch {}
      paginacion.setPage(0);
      renderizar({ mantenerBanner });
      cargarNombresClientes();
    } catch (error) {
      clearTimeout(slowTimer);
      if (!tieneCache) {
        listaProyectos = [];
        cuerpo.innerHTML = "";
        tabla.hidden = true;
        paginacion.hide();
      }
      setBannerState(estado, `No se pudieron cargar los proyectos: ${error.message}`, "error", { beforeTable: true });
    }
  }

  btnCerrarFechas?.addEventListener("click", cerrarEditorFechas);

  formEditarFechas?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!codigoEditandoFechas) return;
    const fechaInicio = String(inputEditarInicio?.value || "").trim();
    const fechaFin = String(inputEditarFin?.value || "").trim();
    if (!fechaInicio) {
      setBannerState(estado, "Completá la fecha de inicio del proyecto.", "error", { beforeTable: true });
      return;
    }
    if (fechaFin && fechaFin < fechaInicio) {
      setBannerState(estado, "La fecha de fin aproximada no puede ser anterior a la fecha de inicio.", "error", { beforeTable: true });
      return;
    }

    const cod = codigoEditandoFechas;
    if (btnGuardarFechas) btnGuardarFechas.disabled = true;
    try {
      await apiOperaciones(`api/proyectos/${encodeURIComponent(cod)}`, {
        method: "PATCH",
        body: { fechaInicio, fechaFin: fechaFin || null }
      });
      invalidarCacheProyectos();
      cerrarEditorFechas();
      await cargar({ mantenerBanner: true });
      setBannerState(estado, `Fechas del proyecto ${cod} actualizadas correctamente.`, "ok", { beforeTable: true });
    } catch (error) {
      setBannerState(estado, `Operación rechazada: ${error.message}`, "error", { beforeTable: true });
    } finally {
      if (btnGuardarFechas) btnGuardarFechas.disabled = false;
    }
  });

  cuerpo?.addEventListener("click", async (e) => {
    const btnFechas = e.target.closest("[data-editar-fechas-proyecto]");
    if (btnFechas) {
      const cod = btnFechas.dataset.editarFechasProyecto;
      const proy = listaProyectos.find((p) => p.codigo === cod);
      abrirEditorFechas(proy);
      return;
    }

    const btnIniciar = e.target.closest("[data-iniciar-proyecto]");
    const btnReanudar = e.target.closest("[data-reanudar-proyecto]");
    const btnBloquear = e.target.closest("[data-bloquear-proyecto]");
    const btnFinalizar = e.target.closest("[data-finalizar-proyecto]");
    const btnCancelar = e.target.closest("[data-cancelar-proyecto]");
    const btn = btnIniciar || btnReanudar || btnBloquear || btnFinalizar || btnCancelar;
    if (!btn) return;

    let cod = "";
    let nuevoEstado = null;
    if (btnIniciar) {
      cod = btnIniciar.dataset.iniciarProyecto;
      nuevoEstado = "en proceso";
    } else if (btnReanudar) {
      cod = btnReanudar.dataset.reanudarProyecto;
      nuevoEstado = "en proceso";
    } else if (btnBloquear) {
      cod = btnBloquear.dataset.bloquearProyecto;
      nuevoEstado = "bloqueado";
    } else if (btnFinalizar) {
      cod = btnFinalizar.dataset.finalizarProyecto;
      if (!window.confirm(`¿Confirmás finalizar el proyecto ${cod}? Esta acción es definitiva.`)) return;
      nuevoEstado = "finalizado";
    } else if (btnCancelar) {
      cod = btnCancelar.dataset.cancelarProyecto;
      if (!window.confirm(`¿Confirmás cancelar el proyecto ${cod}?`)) return;
    }

    btn.disabled = true;
    try {
      if (btnCancelar) {
        await apiOperaciones(`api/proyectos/${encodeURIComponent(cod)}`, {
          method: "DELETE"
        });
      } else {
        await apiOperaciones(`api/proyectos/${encodeURIComponent(cod)}`, {
          method: "PATCH",
          body: { estado: nuevoEstado }
        });
      }
      invalidarCacheProyectos();
      if (codigoEditandoFechas === cod) cerrarEditorFechas();
      await cargar({ mantenerBanner: true });
      setBannerState(
        estado,
        btnCancelar
          ? `Proyecto ${cod} cancelado correctamente.`
          : `Proyecto ${cod} actualizado a estado "${nuevoEstado}".`,
        "ok",
        { beforeTable: true }
      );
    } catch (error) {
      btn.disabled = false;
      setBannerState(estado, `Operación rechazada: ${error.message}`, "error", { beforeTable: true });
    }
  });

  formulario?.addEventListener("submit", (event) => {
    event.preventDefault();
    paginacion.setPage(0);
    renderizar();
  });
  filtroEstado?.addEventListener("change", () => { paginacion.setPage(0); renderizar(); });
  orden?.addEventListener("change", () => {
    actualizarBotonDireccion(direccion, orden.value === "horas" || orden.value === "costo" ? "desc" : "asc");
    paginacion.setPage(0);
    renderizar();
  });
  texto?.addEventListener("input", () => { paginacion.setPage(0); renderizar(); });
  direccion?.addEventListener("click", () => {
    const next = direccion.dataset.direction === "asc" ? "desc" : "asc";
    actualizarBotonDireccion(direccion, next);
    renderizar();
  });

  cargar({ usarCache: true });
}

function proyectoPermiteActividadEnTareas(proyecto) {
  if (!proyecto || !proyecto.estado) return true;
  return proyecto.estado === "nuevo" || proyecto.estado === "en proceso";
}

function iniciarTareas() {
  const selectProyecto = document.getElementById("tareas-proyecto-select");
  const resumenProyecto = document.getElementById("tareas-resumen-proyecto");
  const linkCrearTarea = document.getElementById("ir-crear-tarea");
  const toolbar = document.getElementById("tareas-toolbar");
  const formulario = document.getElementById("form-buscar-tareas");
  const filtroEstado = document.getElementById("tareas-filtro-estado");
  const orden = document.getElementById("tareas-orden");
  const direccion = document.getElementById("tareas-direccion");
  const texto = document.getElementById("tareas-texto");
  const estadoLista = document.getElementById("estado-tareas");
  const tabla = document.getElementById("tabla-tareas");
  const cuerpo = document.getElementById("tareas-body");
  const editorTarea = document.getElementById("editor-tarea");
  const editorTareaTitulo = document.getElementById("editor-tarea-titulo");
  const formEditarTarea = document.getElementById("form-editar-tarea");
  const selectEditarResponsable = document.getElementById("editar-tarea-responsable");
  const notaEditarResponsable = document.getElementById("editar-tarea-responsable-nota");
  const selectEditarEstado = document.getElementById("editar-tarea-estado");
  const inputEditarEstimado = document.getElementById("editar-tarea-tiempo-estimado");
  const inputEditarReal = document.getElementById("editar-tarea-tiempo-real");
  const inputEditarDescripcion = document.getElementById("editar-tarea-descripcion");
  const btnGuardarEdicion = document.getElementById("guardar-edicion-tarea");
  const btnCerrarEdicion = document.getElementById("cerrar-edicion-tarea");
  let listaTareas = [];
  let proyectoActual = null;
  let empleadosCache = null;
  let tareaEditando = null;

  function invalidarCacheProyectos() {
    try { sessionStorage.removeItem("psa_proyectos_cache_v1"); } catch {}
  }

  function cerrarEditorTarea() {
    tareaEditando = null;
    if (editorTarea) editorTarea.hidden = true;
  }

  async function asegurarEmpleados() {
    if (Array.isArray(empleadosCache)) return empleadosCache;
    const datos = await apiOperaciones("api/empleados");
    empleadosCache = Array.isArray(datos) ? datos : [];
    return empleadosCache;
  }

  async function abrirEditorTarea(tarea) {
    if (!editorTarea || !tarea) return;
    tareaEditando = tarea;
    if (editorTareaTitulo) {
      editorTareaTitulo.textContent = `Editar ${tarea.codigo} · ${tarea.nombre}`;
    }
    if (selectEditarEstado) selectEditarEstado.value = tarea.estado || "pendiente";
    if (inputEditarEstimado) inputEditarEstimado.value = tarea.tiempoEstimado != null ? Number(tarea.tiempoEstimado) : "";
    if (inputEditarReal) inputEditarReal.value = tarea.tiempoReal != null ? Number(tarea.tiempoReal) : "";
    if (inputEditarDescripcion) inputEditarDescripcion.value = tarea.descripcion || "";

    const tieneHorasReales = tarea.tiempoReal != null && Number(tarea.tiempoReal) > 0;
    if (notaEditarResponsable) notaEditarResponsable.hidden = !tieneHorasReales;
    if (selectEditarResponsable) {
      selectEditarResponsable.disabled = true;
      selectEditarResponsable.innerHTML = `<option value="${escapeHtml(tarea.empleadoLegajo || "")}">${escapeHtml(tarea.empleadoLegajo || "Cargando…")}</option>`;
    }
    editorTarea.hidden = false;

    try {
      const empleados = await asegurarEmpleados();
      if (!tareaEditando || tareaEditando.codigo !== tarea.codigo || !selectEditarResponsable) return;
      const opciones = empleados.some((e) => e.legajo === tarea.empleadoLegajo)
        ? empleados
        : [{ legajo: tarea.empleadoLegajo, nombre: tarea.empleadoLegajo, costoHora: null }, ...empleados];
      selectEditarResponsable.innerHTML = opciones
        .map((e) => {
          const costoTexto = e.costoHora != null ? ` ($${escapeHtml(e.costoHora)}/h)` : "";
          const etiqueta = e.nombre && e.nombre !== e.legajo
            ? `${escapeHtml(e.legajo)} · ${escapeHtml(e.nombre)}${costoTexto}`
            : `${escapeHtml(e.legajo)}${costoTexto}`;
          return `<option value="${escapeHtml(e.legajo)}"${e.legajo === tarea.empleadoLegajo ? " selected" : ""}>${etiqueta}</option>`;
        })
        .join("");
      selectEditarResponsable.disabled = tieneHorasReales;
    } catch {
      if (selectEditarResponsable) {
        selectEditarResponsable.disabled = tieneHorasReales;
      }
    }
  }

  const paginacion = createPagination({
    name: "tareas",
    topEl: document.getElementById("tareas-paginacion-top"),
    bottomEl: document.getElementById("tareas-paginacion-bottom"),
    initialSize: 10,
    allLabel: "todas",
    onChange: () => renderizarTareas()
  });

  function syncLinkCrearTarea(cod, proyecto = proyectoActual) {
    if (!linkCrearTarea) return;
    linkCrearTarea.href = cod ? `?espacio=alta-tarea&proyecto=${encodeURIComponent(cod)}` : "?espacio=alta-tarea";
    linkCrearTarea.hidden = Boolean(cod && proyecto && !proyectoPermiteActividadEnTareas(proyecto));
  }

  async function inicializarSelectProyecto() {
    try {
      const proyectos = await apiOperaciones("api/proyectos");
      const lista = Array.isArray(proyectos) ? proyectos : [];
      const paramProy = new URLSearchParams(location.search).get("proyecto");
      let guardado = "";
      try { guardado = sessionStorage.getItem(LAST_PROJECT_KEY) || ""; } catch {}
      const elegido = lista.some((p) => p.codigo === paramProy)
        ? paramProy
        : lista.some((p) => p.codigo === guardado)
          ? guardado
          : lista[0]?.codigo || "";

      selectProyecto.innerHTML = '<option value="">Elegí un proyecto</option>' + lista
        .map((p) => `<option value="${escapeHtml(p.codigo)}"${p.codigo === elegido ? " selected" : ""}>${escapeHtml(p.codigo)} · ${escapeHtml(p.nombre)}</option>`)
        .join("");

      syncLinkCrearTarea(selectProyecto.value, null);
      if (selectProyecto.value) {
        await cargarDetalleYTareas();
      } else {
        setBannerState(estadoLista, "Elegí un proyecto para consultar sus tareas.", "info", { beforeTable: true });
      }
    } catch (error) {
      selectProyecto.innerHTML = '<option value="">No se pudieron cargar proyectos</option>';
      setBannerState(estadoLista, `No se pudieron cargar los proyectos: ${error.message}`, "error", { beforeTable: true });
    }
  }

  function renderizarTareas({ mantenerBanner = false } = {}) {
    const q = (texto?.value || "").trim().toLowerCase();
    const est = filtroEstado?.value || "";
    const filtradas = listaTareas.filter((t) => {
      if (est && t.estado !== est) return false;
      if (!q) return true;
      return String(t.codigo || "").toLowerCase().includes(q)
        || String(t.nombre || "").toLowerCase().includes(q)
        || String(t.empleadoLegajo || "").toLowerCase().includes(q);
    });
    const crit = orden?.value || "codigo";
    const factor = (direccion?.dataset.direction || "asc") === "asc" ? 1 : -1;
    filtradas.sort((a, b) => {
      let cmp = 0;
      if (crit === "nombre") cmp = String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" });
      else if (crit === "tiempoReal") cmp = (Number(a.tiempoReal) || 0) - (Number(b.tiempoReal) || 0);
      else cmp = String(a.codigo || "").localeCompare(String(b.codigo || ""), "es", { numeric: true, sensitivity: "base" });
      return cmp * factor;
    });

    const proyectoPermiteEdicion = proyectoPermiteActividadEnTareas(proyectoActual);
    paginacion.update(filtradas.length);
    const visibles = filtradas.slice(paginacion.page * paginacion.size, (paginacion.page + 1) * paginacion.size);
    cuerpo.innerHTML = visibles.map((t) => {
      const cerrada = t.estado === "completada" || t.estado === "cancelada";
      const textoReal = t.tiempoReal == null ? "—" : Number(t.tiempoReal).toFixed(1);
      const valorInputHoras = t.tiempoReal == null ? "" : Number(t.tiempoReal);
      let celdaAcciones = "";
      if (cerrada) {
        celdaAcciones = `<span class="badge badge--neutral">${t.estado === "cancelada" ? "Cancelada" : "Cerrada"}</span>`;
      } else if (!proyectoPermiteEdicion) {
        celdaAcciones = `<span class="badge badge--neutral">Proyecto ${escapeHtml(proyectoActual?.estado || "cerrado")}</span>`;
      } else {
        celdaAcciones = `
          <div class="task-inline-actions">
            <input type="number" class="task-hours-input" step="0.5" min="0" placeholder="Hs" value="${valorInputHoras}" data-horas-input="${escapeHtml(t.codigo)}" aria-label="Horas reales de ${escapeHtml(t.codigo)}" />
            <select class="task-status-select" data-estado-select="${escapeHtml(t.codigo)}" aria-label="Estado de ${escapeHtml(t.codigo)}">
              <option value="pendiente"${t.estado === "pendiente" ? " selected" : ""}>Pendiente</option>
              <option value="en proceso"${t.estado === "en proceso" ? " selected" : ""}>En proceso</option>
              <option value="bloqueada"${t.estado === "bloqueada" ? " selected" : ""}>Bloqueada</option>
              <option value="completada">Completada</option>
            </select>
            <button type="button" class="button button--primary button--sm" data-guardar-tarea="${escapeHtml(t.codigo)}">Guardar</button>
            <div class="task-inline-actions__sub">
              <button type="button" class="button button--outline button--sm" data-editar-tarea="${escapeHtml(t.codigo)}">Editar</button>
              <button type="button" class="button button--outline button--sm" data-cancelar-tarea="${escapeHtml(t.codigo)}">Cancelar</button>
            </div>
          </div>
        `;
      }
      return `<tr>
        <td><span class="badge badge--neutral">${escapeHtml(t.codigo)}</span></td>
        <td>
          <strong>${escapeHtml(t.nombre)}</strong>
          ${t.descripcion ? `<span class="idea-desc">${escapeHtml(t.descripcion)}</span>` : ""}
        </td>
        <td>${escapeHtml(t.empleadoLegajo)}</td>
        <td><span class="badge ${badgeClaseEstado(t.estado)}">${escapeHtml(capitalizar(t.estado))}</span></td>
        <td class="table-cell--num">${Number(t.tiempoEstimado || 0).toFixed(1)}</td>
        <td class="table-cell--num">${textoReal}</td>
        <td>${celdaAcciones}</td>
      </tr>`;
    }).join("");
    toolbar.hidden = listaTareas.length === 0;
    tabla.hidden = filtradas.length === 0;
    if (listaTareas.length === 0) {
      setBannerState(estadoLista, "Este proyecto todavía no tiene tareas registradas.", "info", { beforeTable: true });
    } else if (filtradas.length === 0) {
      setBannerState(estadoLista, "No hay tareas que coincidan con la búsqueda.", "info", { beforeTable: true });
    } else if (!mantenerBanner) {
      setBannerState(estadoLista, "", "ok", { beforeTable: true, hidden: true });
    }
  }

  async function cargarDetalleYTareas({ mantenerBanner = false } = {}) {
    const cod = selectProyecto.value;
    cerrarEditorTarea();
    if (cod) {
      try { sessionStorage.setItem(LAST_PROJECT_KEY, cod); } catch {}
    }
    if (!cod) {
      proyectoActual = null;
      syncLinkCrearTarea("");
      resumenProyecto.hidden = true;
      tabla.hidden = true;
      toolbar.hidden = true;
      paginacion.hide();
      setBannerState(estadoLista, "Elegí un proyecto para consultar sus tareas.", "info", { beforeTable: true });
      return;
    }
    try {
      const proyecto = await apiOperaciones(`api/proyectos/${encodeURIComponent(cod)}`);
      const tareas = Array.isArray(proyecto?.tareas)
        ? proyecto.tareas
        : await apiOperaciones(`api/proyectos/${encodeURIComponent(cod)}/tareas`);
      proyectoActual = proyecto || null;
      syncLinkCrearTarea(cod, proyectoActual);
      resumenProyecto.hidden = false;
      const kpiEstimadas = proyecto?.horasEstimadas != null
        ? `<div class="project-kpi"><span>Horas estimadas</span><strong>${Number(proyecto.horasEstimadas).toFixed(1)} hs</strong></div>`
        : "";
      resumenProyecto.innerHTML = `
        <div class="project-kpi"><span>Estado</span><strong>${escapeHtml(capitalizar(proyecto.estado || "nuevo"))}</strong></div>
        ${kpiEstimadas}
        <div class="project-kpi"><span>Horas reales</span><strong>${Number(proyecto.horasAcumuladas || 0).toFixed(1)} hs</strong></div>
        <div class="project-kpi"><span>Costo acumulado</span><strong>$${Number(proyecto.costoAcumulado || 0).toFixed(2)}</strong></div>
      `;
      listaTareas = Array.isArray(tareas) ? tareas : [];
      paginacion.setPage(0);
      renderizarTareas({ mantenerBanner });
    } catch (error) {
      setBannerState(estadoLista, `No se pudieron cargar las tareas: ${error.message}`, "error", { beforeTable: true });
    }
  }

  selectProyecto?.addEventListener("change", () => cargarDetalleYTareas());
  btnCerrarEdicion?.addEventListener("click", cerrarEditorTarea);

  formEditarTarea?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!tareaEditando) return;
    const codProy = selectProyecto.value;
    const codTarea = tareaEditando.codigo;
    const empleadoLegajo = String(selectEditarResponsable?.value || "").trim();
    const estado = String(selectEditarEstado?.value || "").trim();
    const rawEstimado = String(inputEditarEstimado?.value || "").trim();
    const rawReal = String(inputEditarReal?.value || "").trim();
    const descripcion = String(inputEditarDescripcion?.value || "").trim();

    const tiempoEstimado = Number(rawEstimado);
    if (!rawEstimado || !Number.isFinite(tiempoEstimado) || tiempoEstimado <= 0) {
      setBannerState(estadoLista, "El tiempo estimado debe ser mayor a cero.", "error", { beforeTable: true });
      return;
    }
    if (!descripcion) {
      setBannerState(estadoLista, "Completá la descripción de la tarea.", "error", { beforeTable: true });
      return;
    }
    let tiempoReal = null;
    if (rawReal !== "") {
      tiempoReal = Number(rawReal);
      if (!Number.isFinite(tiempoReal) || tiempoReal < 0) {
        setBannerState(estadoLista, "El tiempo real no puede ser negativo.", "error", { beforeTable: true });
        return;
      }
    }
    if (estado === "completada" && tiempoReal === null && tareaEditando.tiempoReal == null) {
      setBannerState(estadoLista, "No se puede completar una tarea sin registrar el tiempo real.", "error", { beforeTable: true });
      return;
    }

    const body = { estado, descripcion, tiempoEstimado };
    if (tiempoReal !== null) {
      body.tiempoReal = tiempoReal;
    }
    if (empleadoLegajo && empleadoLegajo !== tareaEditando.empleadoLegajo) {
      body.empleadoLegajo = empleadoLegajo;
    }

    if (btnGuardarEdicion) btnGuardarEdicion.disabled = true;
    try {
      await apiOperaciones(`api/proyectos/${encodeURIComponent(codProy)}/tareas/${encodeURIComponent(codTarea)}`, {
        method: "PATCH",
        body
      });
      invalidarCacheProyectos();
      cerrarEditorTarea();
      await cargarDetalleYTareas({ mantenerBanner: true });
      setBannerState(estadoLista, `Tarea ${codTarea} actualizada y totales recalculados.`, "ok", { beforeTable: true });
    } catch (error) {
      setBannerState(estadoLista, `Error al actualizar tarea: ${error.message}`, "error", { beforeTable: true });
    } finally {
      if (btnGuardarEdicion) btnGuardarEdicion.disabled = false;
    }
  });

  cuerpo?.addEventListener("click", async (e) => {
    const btnEditar = e.target.closest("[data-editar-tarea]");
    if (btnEditar) {
      const codTarea = btnEditar.dataset.editarTarea;
      const tarea = listaTareas.find((t) => t.codigo === codTarea);
      await abrirEditorTarea(tarea);
      return;
    }

    const btnCancelar = e.target.closest("[data-cancelar-tarea]");
    if (btnCancelar) {
      const codProy = selectProyecto.value;
      const codTarea = btnCancelar.dataset.cancelarTarea;
      if (!window.confirm(`¿Confirmás cancelar la tarea ${codTarea}?`)) return;
      btnCancelar.disabled = true;
      try {
        await apiOperaciones(`api/proyectos/${encodeURIComponent(codProy)}/tareas/${encodeURIComponent(codTarea)}`, {
          method: "DELETE"
        });
        invalidarCacheProyectos();
        await cargarDetalleYTareas({ mantenerBanner: true });
        setBannerState(estadoLista, `Tarea ${codTarea} cancelada correctamente.`, "ok", { beforeTable: true });
      } catch (error) {
        btnCancelar.disabled = false;
        setBannerState(estadoLista, `Error al cancelar tarea: ${error.message}`, "error", { beforeTable: true });
      }
      return;
    }

    const btn = e.target.closest("[data-guardar-tarea]");
    if (!btn) return;
    const codProy = selectProyecto.value;
    const codTarea = btn.dataset.guardarTarea;
    const fila = btn.closest("tr");
    const tareaOriginal = listaTareas.find((t) => t.codigo === codTarea);
    const rawHoras = String(fila.querySelector(`[data-horas-input="${codTarea}"]`)?.value ?? "").trim();
    const estado = fila.querySelector(`[data-estado-select="${codTarea}"]`).value;

    let tiempoReal = null;
    if (rawHoras !== "") {
      tiempoReal = Number(rawHoras);
      if (!Number.isFinite(tiempoReal) || tiempoReal < 0) {
        setBannerState(estadoLista, "El tiempo real no puede ser negativo.", "error", { beforeTable: true });
        return;
      }
    }
    if (estado === "completada" && tiempoReal === null && tareaOriginal?.tiempoReal == null) {
      setBannerState(estadoLista, "No se puede completar una tarea sin registrar el tiempo real.", "error", { beforeTable: true });
      return;
    }

    const body = { estado };
    if (tiempoReal !== null) {
      body.tiempoReal = tiempoReal;
    }

    btn.disabled = true;
    try {
      await apiOperaciones(`api/proyectos/${encodeURIComponent(codProy)}/tareas/${encodeURIComponent(codTarea)}`, {
        method: "PATCH",
        body
      });
      invalidarCacheProyectos();
      await cargarDetalleYTareas({ mantenerBanner: true });
      setBannerState(estadoLista, `Tarea ${codTarea} actualizada y totales recalculados.`, "ok", { beforeTable: true });
    } catch (error) {
      btn.disabled = false;
      setBannerState(estadoLista, `Error al actualizar tarea: ${error.message}`, "error", { beforeTable: true });
    }
  });

  formulario?.addEventListener("submit", (event) => {
    event.preventDefault();
    paginacion.setPage(0);
    renderizarTareas();
  });
  filtroEstado?.addEventListener("change", () => { paginacion.setPage(0); renderizarTareas(); });
  orden?.addEventListener("change", () => {
    actualizarBotonDireccion(direccion, orden.value === "tiempoReal" ? "desc" : "asc");
    paginacion.setPage(0);
    renderizarTareas();
  });
  texto?.addEventListener("input", () => { paginacion.setPage(0); renderizarTareas(); });
  direccion?.addEventListener("click", () => {
    const next = direccion.dataset.direction === "asc" ? "desc" : "asc";
    actualizarBotonDireccion(direccion, next);
    renderizarTareas();
  });

  inicializarSelectProyecto();
}

const FORMATO_MONEDA = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function formatearMoneda(valor) {
  return `$${FORMATO_MONEDA.format(Number(valor) || 0)}`;
}

function iniciarAltaTarea() {
  const formAlta = document.getElementById("form-alta-tarea");
  const selectProyecto = document.getElementById("alta-tarea-proyecto");
  const selectResponsable = document.getElementById("tarea-responsable");
  const inputFechaInicio = document.getElementById("tarea-fecha-inicio");
  const inputTiempoEstimado = document.getElementById("tarea-tiempo-estimado");
  const inputCostoEstimado = document.getElementById("tarea-costo-estimado");
  const botonCrear = document.getElementById("crear-tarea");
  const estadoAlta = document.getElementById("estado-alta-tarea");
  const linkVolver = document.getElementById("volver-tareas");
  const costosPorLegajo = new Map();
  const proyectosPorCodigo = new Map();

  function actualizarCostoEstimado() {
    if (!inputCostoEstimado) return;
    const legajo = selectResponsable?.value || "";
    const horas = Number(inputTiempoEstimado?.value);
    const costoHora = costosPorLegajo.get(legajo);
    if (legajo && Number.isFinite(costoHora) && Number.isFinite(horas) && horas > 0) {
      const total = horas * costoHora;
      inputCostoEstimado.value = `${formatearMoneda(total)} (${horas} hs × ${formatearMoneda(costoHora)}/h)`;
    } else {
      inputCostoEstimado.value = "Elegí responsable y tiempo estimado";
    }
  }

  function syncRestriccionesFecha(cod) {
    if (!inputFechaInicio) return;
    const proy = proyectosPorCodigo.get(cod);
    inputFechaInicio.min = proy?.fechaInicio || "";
    inputFechaInicio.max = proy?.fechaFin || "";
  }

  function syncVolver(cod) {
    if (!linkVolver) return;
    linkVolver.href = cod ? `?espacio=tareas&proyecto=${encodeURIComponent(cod)}` : "?espacio=tareas";
  }

  async function inicializarSelects() {
    try {
      const [proyectos, empleados] = await Promise.all([
        apiOperaciones("api/proyectos"),
        apiOperaciones("api/empleados")
      ]);
      const listaProy = (Array.isArray(proyectos) ? proyectos : []).filter(proyectoPermiteActividadEnTareas);
      const listaEmp = Array.isArray(empleados) ? empleados : [];
      proyectosPorCodigo.clear();
      listaProy.forEach((p) => {
        if (p.codigo != null) proyectosPorCodigo.set(String(p.codigo), p);
      });
      costosPorLegajo.clear();
      listaEmp.forEach((e) => {
        if (e.legajo != null) costosPorLegajo.set(String(e.legajo), Number(e.costoHora));
      });
      const paramProy = new URLSearchParams(location.search).get("proyecto");
      let guardado = "";
      try { guardado = sessionStorage.getItem(LAST_PROJECT_KEY) || ""; } catch {}
      const elegido = listaProy.some((p) => p.codigo === paramProy)
        ? paramProy
        : listaProy.some((p) => p.codigo === guardado)
          ? guardado
          : "";

      selectProyecto.innerHTML = '<option value="">Elegí un proyecto</option>' + listaProy
        .map((p) => `<option value="${escapeHtml(p.codigo)}"${p.codigo === elegido ? " selected" : ""}>${escapeHtml(p.codigo)} · ${escapeHtml(p.nombre)}</option>`)
        .join("");
      selectResponsable.innerHTML = '<option value="">Elegí un empleado</option>' + listaEmp
        .map((e) => `<option value="${escapeHtml(e.legajo)}">${escapeHtml(e.legajo)} · ${escapeHtml(e.nombre)} ($${escapeHtml(e.costoHora)}/h)</option>`)
        .join("");
      syncVolver(selectProyecto.value);
      syncRestriccionesFecha(selectProyecto.value);
      actualizarCostoEstimado();
    } catch (error) {
      setBannerState(estadoAlta, `No se pudieron cargar los datos iniciales: ${error.message}`, "error");
    }
  }

  selectProyecto?.addEventListener("change", () => {
    syncVolver(selectProyecto.value);
    syncRestriccionesFecha(selectProyecto.value);
    if (selectProyecto.value) {
      try { sessionStorage.setItem(LAST_PROJECT_KEY, selectProyecto.value); } catch {}
    }
  });
  selectResponsable?.addEventListener("change", actualizarCostoEstimado);
  inputTiempoEstimado?.addEventListener("input", actualizarCostoEstimado);

  formAlta?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(formAlta);
    const codProy = String(fd.get("proyectoCodigo") || "").trim();
    const nombre = String(fd.get("nombre") || "").trim();
    const empleadoLegajo = String(fd.get("empleadoLegajo") || "").trim();
    const fechaInicio = String(fd.get("fechaInicio") || "").trim();
    const tiempoEstimado = Number(fd.get("tiempoEstimado"));
    const descripcion = String(fd.get("descripcion") || "").trim();

    const elegir = [];
    const completar = [];
    if (!codProy) elegir.push("el proyecto");
    if (!empleadoLegajo) elegir.push("el empleado responsable");
    if (!nombre) completar.push({ conArt: "el nombre", sinArt: "nombre" });
    if (!fechaInicio) completar.push({ conArt: "la fecha de inicio", sinArt: "fecha de inicio" });
    if (!tiempoEstimado || tiempoEstimado <= 0) completar.push({ conArt: "el tiempo estimado", sinArt: "tiempo estimado" });
    if (!descripcion) completar.push({ conArt: "la descripción", sinArt: "descripción" });

    if (elegir.length > 0 || completar.length > 0) {
      setBannerState(estadoAlta, formatearFaltantes(completar, elegir, { sufijoCompletar: "de la tarea" }), "error");
      return;
    }

    const proySeleccionado = proyectosPorCodigo.get(codProy);
    if (proySeleccionado?.fechaInicio && fechaInicio < proySeleccionado.fechaInicio) {
      setBannerState(estadoAlta, `La fecha de inicio de la tarea no puede ser anterior al inicio del proyecto (${proySeleccionado.fechaInicio}).`, "error");
      return;
    }
    if (proySeleccionado?.fechaFin && fechaInicio > proySeleccionado.fechaFin) {
      setBannerState(estadoAlta, `La fecha de inicio de la tarea no puede superar el fin aproximado del proyecto (${proySeleccionado.fechaFin}).`, "error");
      return;
    }

    botonCrear.disabled = true;
    setBannerState(estadoAlta, "Creando tarea…", "loading");
    try {
      const creada = await apiOperaciones(`api/proyectos/${encodeURIComponent(codProy)}/tareas`, {
        method: "POST",
        body: { nombre, descripcion, empleadoLegajo, fechaInicio, tiempoEstimado }
      });
      try { sessionStorage.removeItem("psa_proyectos_cache_v1"); } catch {}
      const proyectoElegido = codProy;
      formAlta.reset();
      selectProyecto.value = proyectoElegido;
      syncRestriccionesFecha(proyectoElegido);
      actualizarCostoEstimado();
      setBannerState(estadoAlta, `Tarea ${creada.codigo} "${creada.nombre}" creada correctamente.`, "ok");
    } catch (error) {
      setBannerState(estadoAlta, `No se pudo crear la tarea: ${error.message}`, "error");
    } finally {
      botonCrear.disabled = false;
    }
  });

  inicializarSelects();
}