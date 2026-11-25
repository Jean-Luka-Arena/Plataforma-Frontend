const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const TEST_EMPLEADOS = [
  { legajo: "EMP-101", nombre: "Ana Gómez", costoHora: 25 },
  { legajo: "EMP-102", nombre: "Luis Pérez", costoHora: 30.5 },
];

test("@empleados carga los empleados del GET en la tabla", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  try {
    const solicitudes = [];
    await page.route("**/api/empleados", (route) => {
      solicitudes.push(route.request().url());
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(TEST_EMPLEADOS),
      });
    });

    await page.goto("/?espacio=empleados");
    await expect(page.getByTestId("espacio-empleados")).toBeVisible();
    await expect(page.getByTestId("tabla-empleados")).toBeHidden();

    await page.getByTestId("cargar-empleados").click();

    await expect(page.getByTestId("tabla-empleados")).toBeVisible();
    const filas = page.getByTestId("empleados-body").locator("tr");
    await expect(filas).toHaveCount(2);
    await expect(filas.nth(0)).toContainText("EMP-101");
    await expect(filas.nth(0)).toContainText("Ana Gómez");
    await expect(filas.nth(0)).toContainText("25");
    await expect(filas.nth(1)).toContainText("EMP-102");
    await expect(filas.nth(1)).toContainText("Luis Pérez");
    await expect(filas.nth(1)).toContainText("30.5");
    await expect(page.getByTestId("estado-empleados")).toContainText("2 empleados cargados");
    expect(solicitudes).toHaveLength(1);
    expect(solicitudes[0]).toMatch(/\/api\/empleados$/);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@empleados muestra el estado vacío y permite reintentar un error", async ({ page }) => {
  let respuesta = { status: 200, body: "[]" };
  await page.route("**/api/empleados", (route) => {
    return route.fulfill({ status: respuesta.status, contentType: "application/json", body: respuesta.body });
  });

  await page.goto("/?espacio=empleados");
  await page.getByTestId("cargar-empleados").click();
  await expect(page.getByTestId("estado-empleados")).toHaveText("No hay empleados disponibles.");
  await expect(page.getByTestId("tabla-empleados")).toBeHidden();

  respuesta = { status: 503, body: JSON.stringify({ mensaje: "Sin servicio" }) };
  await page.getByTestId("cargar-empleados").click();
  await expect(page.getByTestId("estado-empleados")).toContainText("HTTP 503");
  await expect(page.getByTestId("tabla-empleados")).toBeHidden();

  respuesta = { status: 200, body: JSON.stringify(TEST_EMPLEADOS) };
  await page.getByTestId("cargar-empleados").click();
  await expect(page.getByTestId("tabla-empleados")).toBeVisible();
  await expect(page.getByTestId("empleados-body").locator("tr")).toHaveCount(2);
});
