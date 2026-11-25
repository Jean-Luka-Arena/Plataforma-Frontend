const CONFIG_URL = "./config.json";
const HEALTH_INTERVAL_MS = 30000;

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
  loadHeaderStatus();
  setInterval(pollHealth, HEALTH_INTERVAL_MS);
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
