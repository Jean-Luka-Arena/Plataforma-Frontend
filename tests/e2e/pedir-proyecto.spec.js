const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const PROYECTO_CREADO = {
  codigo: "IMP-001",
  nombre: "Implementación Producto Alfa v2.1 - Cliente Demo S.A.",
  estado: "nuevo",
  tipoImplementacion: "Parametrizada",
  modalidadCobro: "Costo fijo",
  fechaInicio: "2026-10-01",
  fechaFin: "2026-12-15",
  clienteCodigo: "CLI-001",
  productoCodigo: "PROD-001",
  versionNumero: "2.1",
  horasAcumuladas: 0,
  costoAcumulado: 0,
};

test("@pedir-proyecto registra un proyecto con POST /api/proyectos y muestra el resumen", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  try {
    const solicitudes = [];
    await page.route("**/api/proyectos", async (route) => {
      const request = route.request();
      solicitudes.push({
        url: request.url(),
        method: request.method(),
        body: request.postDataJSON(),
      });
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(PROYECTO_CREADO),
      });
    });

    await page.goto("/?espacio=pedir-proyecto");
    await expect(page.getByTestId("espacio-pedir-proyecto")).toBeVisible();
    await expect(page.getByTestId("resultado-pedir-proyecto")).toBeHidden();

    await page.getByTestId("input-proyecto-nombre").fill("Implementación Producto Alfa v2.1 - Cliente Demo S.A.");
    await page.getByTestId("input-proyecto-cliente").fill("CLI-001");
    await page.getByTestId("input-proyecto-producto").fill("PROD-001");
    await page.getByTestId("input-proyecto-version").fill("2.1");
    await page.getByTestId("select-proyecto-tipo").selectOption("Parametrizada");
    await page.getByTestId("input-proyecto-fecha-inicio").fill("2026-10-01");
    await page.getByTestId("input-proyecto-fecha-fin").fill("2026-12-15");
    await page.getByTestId("input-proyecto-modalidad").fill("Costo fijo");

    await page.getByTestId("crear-proyecto").click();

    await expect(page.getByTestId("estado-pedir-proyecto")).toHaveText("Proyecto IMP-001 registrado correctamente.");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toBeVisible();
    await expect(page.getByTestId("proyecto-creado-codigo")).toHaveText("IMP-001");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("CLI-001");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("PROD-001 · v2.1");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("Parametrizada");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("Costo fijo");

    expect(solicitudes).toHaveLength(1);
    expect(solicitudes[0].method).toBe("POST");
    expect(solicitudes[0].url).toMatch(/\/api\/proyectos$/);
    expect(solicitudes[0].body).toEqual({
      nombre: "Implementación Producto Alfa v2.1 - Cliente Demo S.A.",
      clienteCodigo: "CLI-001",
      productoCodigo: "PROD-001",
      versionNumero: "2.1",
      tipoImplementacion: "Parametrizada",
      modalidadCobro: "Costo fijo",
      fechaInicio: "2026-10-01",
      fechaFin: "2026-12-15",
    });

    await page.setViewportSize({ width: 390, height: 844 });
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@pedir-proyecto valida campos en el cliente y muestra errores del backend permitiendo reintentar", async ({ page }) => {
  let solicitudesCount = 0;
  let respuesta = {
    status: 404,
    body: JSON.stringify({ mensaje: "No existe la relación cliente-versión CLI-999 / PROD-001 2.1" }),
  };

  await page.route("**/api/proyectos", (route) => {
    solicitudesCount += 1;
    return route.fulfill({
      status: respuesta.status,
      contentType: "application/json",
      body: respuesta.body,
    });
  });

  await page.goto("/?espacio=pedir-proyecto");

  await page.getByTestId("crear-proyecto").click();
  await expect(page.getByTestId("estado-pedir-proyecto")).toHaveText(
    "Completá nombre del proyecto, código de cliente, código de producto, versión y fecha de inicio.",
  );
  expect(solicitudesCount).toBe(0);

  await page.getByTestId("input-proyecto-nombre").fill("Proyecto Demo");
  await page.getByTestId("input-proyecto-cliente").fill("CLI-999");
  await page.getByTestId("input-proyecto-producto").fill("PROD-001");
  await page.getByTestId("input-proyecto-version").fill("2.1");
  await page.getByTestId("input-proyecto-fecha-inicio").fill("2026-10-10");
  await page.getByTestId("input-proyecto-fecha-fin").fill("2026-10-01");

  await page.getByTestId("crear-proyecto").click();
  await expect(page.getByTestId("estado-pedir-proyecto")).toHaveText(
    "La fecha de fin aproximada no puede ser anterior a la fecha de inicio.",
  );
  expect(solicitudesCount).toBe(0);

  await page.getByTestId("input-proyecto-fecha-fin").fill("2026-11-10");
  await page.getByTestId("crear-proyecto").click();
  await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("HTTP 404");
  await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("No existe la relación cliente-versión");
  await expect(page.getByTestId("resultado-pedir-proyecto")).toBeHidden();

  respuesta = { status: 201, body: JSON.stringify(PROYECTO_CREADO) };
  await page.getByTestId("input-proyecto-cliente").fill("CLI-001");
  await page.getByTestId("crear-proyecto").click();
  await expect(page.getByTestId("resultado-pedir-proyecto")).toBeVisible();
  await expect(page.getByTestId("proyecto-creado-codigo")).toHaveText("IMP-001");
});
