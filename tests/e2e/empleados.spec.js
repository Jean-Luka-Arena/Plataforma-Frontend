const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const EMPLEADOS = [
  { legajo: "EMP-101", nombre: "Ana Gómez", costoHora: 25 },
  { legajo: "EMP-102", nombre: "Luis Pérez", costoHora: 30.5 },
  { legajo: "EMP-103", nombre: "María Silva", costoHora: 18 },
];

test("@empleados filtra y ordena la nómina cargada desde GET /api/empleados", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const solicitudes = [];
  try {
    await page.route("**/api/empleados", (route) => {
      solicitudes.push(route.request().url());
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(EMPLEADOS),
      });
    });

    await page.goto("/?espacio=empleados");
    await expect(page.getByTestId("espacio-empleados")).toBeVisible();
    await expect(page.getByTestId("tabla-empleados")).toBeVisible();

    const filas = page.getByTestId("empleados-body").locator("tr");
    await expect(filas).toHaveCount(3);
    await expect(filas.nth(0)).toContainText("EMP-101");
    await expect(page.locator("#empleados-paginacion-bottom")).toContainText("3 resultados");

    await page.getByTestId("input-buscar-empleados").fill("Luis");
    await expect(filas).toHaveCount(1);
    await expect(filas.nth(0)).toContainText("EMP-102");

    await page.getByTestId("input-buscar-empleados").fill("");
    await page.getByTestId("select-orden-empleados").selectOption("costo");
    await expect(filas.nth(0)).toContainText("EMP-102");
    await expect(filas.nth(0)).toContainText("30.5");

    await page.getByTestId("toggle-direccion-empleados").click();
    await expect(filas.nth(0)).toContainText("EMP-103");
    await expect(filas.nth(0)).toContainText("18");

    expect(solicitudes).toHaveLength(1);
    expect(solicitudes[0]).toMatch(/\/api\/empleados$/);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@empleados muestra el estado vacío y permite reintentar tras un error", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  let respuesta = { status: 200, body: "[]" };
  try {
    await page.route("**/api/empleados", (route) => route.fulfill({
      status: respuesta.status,
      contentType: "application/json",
      body: respuesta.body,
    }));

    await page.goto("/?espacio=empleados");
    await expect(page.getByTestId("estado-empleados")).toHaveText("No hay empleados disponibles.");
    await expect(page.getByTestId("tabla-empleados")).toBeHidden();

    respuesta = { status: 503, body: JSON.stringify({ mensaje: "Sin servicio" }) };
    await page.reload();
    await expect(page.getByTestId("estado-empleados")).toContainText("HTTP 503");
    await expect(page.getByTestId("tabla-empleados")).toBeHidden();

    respuesta = { status: 200, body: JSON.stringify(EMPLEADOS) };
    await page.reload();
    await expect(page.getByTestId("tabla-empleados")).toBeVisible();
    await expect(page.getByTestId("empleados-body").locator("tr")).toHaveCount(3);

    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
