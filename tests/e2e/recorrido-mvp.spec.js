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
    await page.goto("/");
    // Reemplazar estos pasos por el recorrido documentado en docs/integracion/recorrido-mvp.md.
    await page.getByTestId("accion-explorar").click();
    await page.getByTestId("campo-accion").fill("prueba de recorrido");
    await page.getByTestId("accion-continuar").click();
    await expect(page.getByTestId("resultado-recorrido")).toContainText("prueba de recorrido");

    for (const backend of expectedBackends) {
      expect(successfulBusinessBackendIds, `El recorrido no completó una solicitud de negocio a ${backend.id}`).toContain(backend.id);
    }
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.corsErrors).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
