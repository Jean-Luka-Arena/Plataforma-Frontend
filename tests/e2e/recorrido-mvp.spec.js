const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

test("@mvp ejecutar el recorrido de negocio integrado", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const successfulBusinessBackendIds = new Set();
  const configResponse = await page.request.get("./config.json");
  expect(configResponse.ok(), "No se pudo leer config.json").toBeTruthy();
  const config = await configResponse.json();
  const expectedBackends = config.backends;

  page.on("response", (response) => {
    const requested = new URL(response.url());
    const request = response.request();
    if (request.method() === "OPTIONS" || response.status() >= 400) return;

    const backend = expectedBackends
      .map((item) => {
        const base = new URL(item.baseUrl);
        const basePath = base.pathname.replace(/\/+$/, "");
        const matchesPath = !basePath || requested.pathname === basePath || requested.pathname.startsWith(`${basePath}/`);
        return { item, base, basePath, matchesPath };
      })
      .filter(({ base, matchesPath }) => requested.origin === base.origin && matchesPath)
      .sort((left, right) => right.basePath.length - left.basePath.length)[0]?.item;

    if (!backend) return;
    const responsePath = requested.pathname.replace(/\/+$/, "") || "/";
    const diagnosticPaths = [backend.healthPath, backend.docsPath, backend.openapiPath]
      .filter(Boolean)
      .map((path) => new URL(path, backend.baseUrl).pathname.replace(/\/+$/, "") || "/");
    if (!diagnosticPaths.includes(responsePath)) successfulBusinessBackendIds.add(backend.id);
  });

  try {
    // 1. Ingreso a la Plataforma PSA
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();

    // 2. Squad 9 (Producto) · Consultar catálogo de productos y versiones (HU-10 / HU-11)
    await page.getByTestId("nav-catalogo").click();
    await expect(page.getByTestId("espacio-catalogo")).toBeVisible();
    await expect(page.getByTestId("tabla-catalogo")).toBeVisible({ timeout: 20000 });
    expect(await page.getByTestId("catalogo-body").locator("tr").count()).toBeGreaterThan(0);

    // 3. Squad 9 (Producto) · Consultar, filtrar y ordenar ideas en el Portal de ideas (HU-19)
    await page.getByTestId("nav-portal-ideas").click();
    await expect(page.getByTestId("espacio-portal-ideas")).toBeVisible();
    await expect(page.getByTestId("tabla-ideas")).toBeVisible({ timeout: 20000 });
    expect(await page.getByTestId("ideas-body").locator("tr").count()).toBeGreaterThan(0);

    // 4. Squad 9 (Producto) · Abrir Publicar una idea, cambiar usuario desde el header y verificar cliente (HU-18)
    await page.getByTestId("nav-idea").click();
    await expect(page.getByTestId("espacio-idea")).toBeVisible();
    await expect(page.getByTestId("idea-cliente")).not.toHaveValue("", { timeout: 20000 });
    await expect(page.getByTestId("idea-cliente")).not.toHaveValue("Consultando…", { timeout: 20000 });
    await page.getByTestId("user-switcher-btn").click();
    await expect(page.getByTestId("user-popover")).toBeVisible();
    await page.getByTestId("user-option-2").click();
    await expect(page.getByTestId("idea-cliente")).not.toHaveValue("", { timeout: 20000 });
    await expect(page.getByTestId("idea-cliente")).not.toHaveValue("Consultando…", { timeout: 20000 });

    // 5. Squad 7 (Implementaciones) · Consultar empleados disponibles
    await page.getByTestId("nav-empleados").click();
    await expect(page.getByTestId("espacio-empleados")).toBeVisible();
    await expect(page.getByTestId("tabla-empleados")).toBeVisible({ timeout: 20000 });
    expect(await page.getByTestId("empleados-body").locator("tr").count()).toBeGreaterThan(0);
    await expect(page.locator("#empleados-paginacion-bottom")).toContainText("resultado");

    for (const backend of expectedBackends) {
      expect(successfulBusinessBackendIds, `El recorrido no completó una solicitud de negocio a ${backend.id}`).toContain(backend.id);
    }
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.corsErrors).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
