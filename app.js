const CONFIG_URL = "./config.json";

document.addEventListener("DOMContentLoaded", () => {
  const name = document.getElementById("tribe-title");
  const footer = document.getElementById("tribe-footer");
  const services = document.getElementById("backends");
  const updated = document.getElementById("last-updated");
  const refresh = document.getElementById("refresh-button");

  document.querySelector('[data-testid="accion-explorar"]')?.addEventListener("click", () => {
    document.querySelector("#recorrido h2")?.scrollIntoView({ behavior: "smooth" });
  });
  document.querySelectorAll(".topbar nav a").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".topbar nav a").forEach((item) => item.removeAttribute("aria-current"));
      link.setAttribute("aria-current", "page");
    });
  });

  async function loadHealth() {
    refresh.disabled = true;
      services.innerHTML = '<p class="loading">Consultando servicios…</p>';
    try {
      const configResponse = await fetch(CONFIG_URL, { cache: "no-store" });
      if (!configResponse.ok) throw new Error("No se pudo cargar config.json");
      const config = await configResponse.json();
      name.textContent = `Tribu ${config.tribu}`;
      footer.textContent = `${config.backends.length} servicio${config.backends.length === 1 ? "" : "s"} configurado${config.backends.length === 1 ? "" : "s"}`;
      const checks = await Promise.all(config.backends.map(async (backend) => {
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
      services.innerHTML = checks.map(({ backend, ok, detail }) => `<article class="service"><div><strong>${escapeHtml(backend.module)}</strong><div>${escapeHtml(backend.id)} · Squad ${backend.squad}</div></div><span class="service__state ${ok ? "" : "service__state--error"}">${ok ? "Disponible" : "Revisar"}: ${escapeHtml(detail)}</span></article>`).join("");
      updated.textContent = `Última consulta: ${new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}`;
    } catch (error) {
      services.innerHTML = `<p class="service__state--error">${escapeHtml(error.message)}</p>`;
    } finally {
      refresh.disabled = false;
    }
  }

  refresh?.addEventListener("click", loadHealth);
  services.innerHTML = '<p class="loading">Usá “Actualizar estado” cuando necesites diagnosticar los servicios.</p>';
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
