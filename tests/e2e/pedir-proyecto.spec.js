const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const PRODUCTOS = [
  { codigo: 1, nombre: "Producto Alfa", descripcion: "Catálogo de prueba", versiones: [{ numero: "2.1" }] },
];

const VERSIONES = [
  { numero: "2.1", nombre: "Vigente", estado: "vigente" },
];

const CLIENTES = [
  { codigo: 10, razonSocial: "Cliente Demo S.A." },
];

const CLIENTE_SIN_VERSION = { codigo: 20, razonSocial: "Cliente Sin Versión S.A." };

const USUARIOS = {
  1: { codigo: 1, nombre: "Marina Costa", cliente: CLIENTES[0] },
  2: { codigo: 2, nombre: "Julián Ortega", cliente: CLIENTE_SIN_VERSION },
};

const PROYECTO_CREADO = {
  codigo: "IMP-001",
  nombre: "Implementación Producto Alfa v2.1 - Cliente Sin Versión S.A.",
  estado: "nuevo",
  tipoImplementacion: "Parametrizada",
  modalidadCobro: "Costo fijo",
  fechaInicio: "2026-10-01",
  fechaFin: "2026-12-15",
  clienteCodigo: "CLI-020",
  productoCodigo: "PROD-001",
  versionNumero: "2.1",
  horasAcumuladas: 0,
  costoAcumulado: 0,
};

async function mockCatalogo(page) {
  await page.route("**/api/productos", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(PRODUCTOS),
  }));
  await page.route("**/api/productos/1/versiones", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(VERSIONES),
  }));
  await page.route("**/api/productos/1/versiones/2.1/clientes", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(CLIENTES),
  }));
  await page.route("**/api/usuarios/actual", (route) => {
    const codigo = route.request().headers()["x-usuario-codigo"];
    const usuario = USUARIOS[codigo];
    return route.fulfill({
      status: usuario ? 200 : 401,
      contentType: "application/json",
      body: JSON.stringify(usuario || { mensaje: "Usuario no identificado" }),
    });
  });
}

async function completarFormulario(page) {
  await page.getByTestId("input-proyecto-nombre").fill("Implementación Producto Alfa v2.1 - Cliente Sin Versión S.A.");
  await page.getByTestId("input-proyecto-producto").selectOption("1");
  await expect(page.getByTestId("input-proyecto-version")).toBeEnabled();
  await page.getByTestId("input-proyecto-version").selectOption("2.1");
  await expect(page.getByTestId("trigger-proyecto-cliente")).toBeEnabled();
  await page.getByTestId("trigger-proyecto-cliente").click();
  await expect(page.getByTestId("lista-proyecto-cliente")).toBeVisible();
  await expect(page.getByTestId("lista-proyecto-cliente")).toContainText("Cliente Demo S.A.");
  await expect(page.getByTestId("lista-proyecto-cliente")).toContainText("Cliente Sin Versión S.A.");
  await page.getByTestId("lista-proyecto-cliente").locator('[data-combo-value="20"]').click();
  await page.getByTestId("select-proyecto-tipo").selectOption("Parametrizada");
  await page.getByTestId("input-proyecto-fecha-inicio").fill("2026-10-01");
  await page.getByTestId("input-proyecto-fecha-fin").fill("2026-12-15");
  await page.getByTestId("input-proyecto-modalidad").fill("Costo fijo");
}

test("@pedir-proyecto vincula cliente-versión, registra el proyecto y muestra el resumen", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const orden = [];
  const vinculaciones = [];
  const solicitudes = [];
  try {
    await mockCatalogo(page);
    await page.route("**/api/clientes-versiones", (route) => {
      const request = route.request();
      orden.push("vinculacion");
      vinculaciones.push({ method: request.method(), body: request.postDataJSON() });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          clienteCodigo: 20,
          productoCodigo: 1,
          versionNumero: "2.1",
          fechaRegistro: "2026-10-01T00:00:00Z",
        }),
      });
    });
    await page.route("**/api/proyectos", (route) => {
      const request = route.request();
      orden.push("proyecto");
      solicitudes.push({ method: request.method(), body: request.postDataJSON() });
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(PROYECTO_CREADO),
      });
    });

    await page.goto("/?espacio=pedir-proyecto");
    await completarFormulario(page);
    await expect(page.getByTestId("input-proyecto-cliente")).toHaveValue("20");

    await page.getByTestId("crear-proyecto").click();

    await expect(page.getByTestId("estado-pedir-proyecto")).toHaveText("Proyecto IMP-001 registrado correctamente.");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toBeVisible();
    await expect(page.getByTestId("proyecto-creado-codigo")).toHaveText("IMP-001");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("PROD-001 · v2.1");
    await expect(page.getByTestId("resultado-pedir-proyecto")).toContainText("Parametrizada");

    expect(orden).toEqual(["vinculacion", "proyecto"]);
    expect(vinculaciones).toHaveLength(1);
    expect(vinculaciones[0].method).toBe("POST");
    expect(vinculaciones[0].body).toEqual({ clienteCodigo: 20, productoCodigo: 1, versionNumero: "2.1" });
    expect(solicitudes).toHaveLength(1);
    expect(solicitudes[0].method).toBe("POST");
    expect(solicitudes[0].body).toEqual({
      nombre: "Implementación Producto Alfa v2.1 - Cliente Sin Versión S.A.",
      clienteCodigo: "20",
      productoCodigo: "1",
      versionNumero: "2.1",
      tipoImplementacion: "Parametrizada",
      modalidadCobro: "Costo fijo",
      fechaInicio: "2026-10-01",
      fechaFin: "2026-12-15",
    });
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@pedir-proyecto valida campos y permite reintentar después de un error del backend", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  let vinculacionesCount = 0;
  let solicitudesCount = 0;
  let respuesta = {
    status: 404,
    body: JSON.stringify({ mensaje: "No existe la relación cliente-versión" }),
  };
  try {
    await mockCatalogo(page);
    await page.route("**/api/clientes-versiones", (route) => {
      vinculacionesCount += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ clienteCodigo: 20, productoCodigo: 1, versionNumero: "2.1" }),
      });
    });
    await page.route("**/api/proyectos", (route) => {
      solicitudesCount += 1;
      return route.fulfill({ status: respuesta.status, contentType: "application/json", body: respuesta.body });
    });

    await page.goto("/?espacio=pedir-proyecto");
    await page.getByTestId("crear-proyecto").click();
    await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("Elegí el producto");
    await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("completá el nombre");
    expect(solicitudesCount).toBe(0);
    expect(vinculacionesCount).toBe(0);

    await completarFormulario(page);
    await page.getByTestId("input-proyecto-fecha-fin").fill("2026-09-01");
    await page.getByTestId("crear-proyecto").click();
    await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("La fecha de fin aproximada no puede ser anterior a la fecha de inicio.");
    expect(solicitudesCount).toBe(0);
    expect(vinculacionesCount).toBe(0);

    await page.getByTestId("input-proyecto-fecha-fin").fill("2026-12-15");
    await page.getByTestId("crear-proyecto").click();
    await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("HTTP 404");
    await expect(page.getByTestId("estado-pedir-proyecto")).toContainText("No existe la relación cliente-versión");
    expect(solicitudesCount).toBe(1);
    expect(vinculacionesCount).toBe(1);

    respuesta = { status: 201, body: JSON.stringify(PROYECTO_CREADO) };
    await completarFormulario(page);
    await page.getByTestId("crear-proyecto").click();
    await expect(page.getByTestId("resultado-pedir-proyecto")).toBeVisible();
    await expect(page.getByTestId("proyecto-creado-codigo")).toHaveText("IMP-001");
    expect(solicitudesCount).toBe(2);
    expect(vinculacionesCount).toBe(2);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
