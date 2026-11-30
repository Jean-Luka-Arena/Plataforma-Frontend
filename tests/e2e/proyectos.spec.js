const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const PROYECTOS = [
  {
    codigo: "IMP-002",
    nombre: "Sistema B",
    clienteCodigo: "CLI-B",
    productoCodigo: "PROD-002",
    versionNumero: "1.0",
    estado: "en proceso",
    horasAcumuladas: 10,
    costoAcumulado: 500,
  },
  {
    codigo: "IMP-001",
    nombre: "Sistema A",
    clienteCodigo: "CLI-A",
    productoCodigo: "PROD-001",
    versionNumero: "2.1",
    estado: "nuevo",
    horasAcumuladas: 5,
    costoAcumulado: 200,
  },
  {
    codigo: "IMP-003",
    nombre: "Sistema C",
    clienteCodigo: "CLI-C",
    productoCodigo: "PROD-003",
    versionNumero: "3.0",
    estado: "finalizado",
    horasAcumuladas: 20,
    costoAcumulado: 1000,
  },
];

const CLIENTES = {
  "PROD-001::2.1": [{ codigo: "CLI-A", razonSocial: "Cliente A S.A." }],
  "PROD-002::1.0": [{ codigo: "CLI-B", razonSocial: "Cliente B S.A." }],
  "PROD-003::3.0": [{ codigo: "CLI-C", razonSocial: "Cliente C S.A." }],
};

async function mockClientes(page) {
  await Promise.all(Object.entries(CLIENTES).map(([clave, clientes]) => {
    const [producto, version] = clave.split("::");
    return page.route(`**/api/productos/${producto}/versiones/${version}/clientes`, (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(clientes),
    }));
  }));
}

test("@proyectos lista, filtra y ordena los proyectos desde GET /api/proyectos", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PROYECTOS),
    }));
    await mockClientes(page);

    await page.goto("/?espacio=proyectos");
    await expect(page.getByTestId("espacio-proyectos")).toBeVisible();
    await expect(page.getByTestId("tabla-proyectos")).toBeVisible();

    const filas = page.getByTestId("proyectos-body").locator("tr");
    await expect(filas).toHaveCount(3);
    await expect(filas.nth(0)).toContainText("IMP-001");
    await expect(filas.nth(0)).toContainText("Cliente A S.A.");
    await expect(filas.nth(0)).not.toContainText("CLI-A");
    await expect(page.locator("#proyectos-paginacion-bottom")).toContainText("3 resultados");

    await page.getByTestId("select-estado-proyectos").selectOption("nuevo");
    await expect(filas).toHaveCount(1);
    await expect(filas.nth(0)).toContainText("IMP-001");

    await page.getByTestId("select-estado-proyectos").selectOption("");
    await page.getByTestId("input-buscar-proyectos").fill("Sistema B");
    await expect(filas).toHaveCount(1);
    await expect(filas.nth(0)).toContainText("IMP-002");

    await page.getByTestId("input-buscar-proyectos").fill("Cliente A S.A.");
    await expect(filas).toHaveCount(1);
    await expect(filas.nth(0)).toContainText("IMP-001");

    await page.getByTestId("input-buscar-proyectos").fill("");
    await page.getByTestId("select-orden-proyectos").selectOption("horas");
    await expect(filas.nth(0)).toContainText("IMP-003");

    await page.getByTestId("toggle-direccion-proyectos").click();
    await expect(filas.nth(0)).toContainText("IMP-001");

    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@proyectos cambia el estado de un proyecto con PATCH /api/proyectos/{codigo}", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const proyectos = PROYECTOS.map((p) => ({ ...p }));
  const parches = [];
  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(proyectos),
    }));
    await page.route("**/api/proyectos/IMP-001", (route) => {
      parches.push({ method: route.request().method(), body: route.request().postDataJSON() });
      const actualizado = { ...proyectos.find((p) => p.codigo === "IMP-001"), estado: "en proceso" };
      proyectos.splice(proyectos.findIndex((p) => p.codigo === "IMP-001"), 1, actualizado);
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(actualizado),
      });
    });
    await mockClientes(page);

    await page.goto("/?espacio=proyectos");
    const fila = page.getByTestId("proyectos-body").locator("tr").filter({ hasText: "IMP-001" });
    await expect(fila).toContainText("Nuevo");
    await expect(fila).toContainText("Cliente A S.A.");

    await page.locator('[data-iniciar-proyecto="IMP-001"]').click();

    await expect(fila).toContainText("En proceso");
    await expect(page.locator('[data-iniciar-proyecto="IMP-001"]')).toHaveCount(0);
    expect(parches).toEqual([{ method: "PATCH", body: { estado: "en proceso" } }]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@proyectos permite bloquear, reanudar, editar fechas, finalizar y cancelar proyectos", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const proyectos = PROYECTOS.map((p) => ({
    ...p,
    fechaInicio: "2026-10-01",
    fechaFin: "2026-12-01",
  }));
  const operaciones = [];
  page.on("dialog", (dialog) => dialog.accept());

  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(proyectos),
    }));
    await page.route("**/api/proyectos/*", (route) => {
      const metodo = route.request().method();
      const codigo = route.request().url().split("/").pop();
      const idx = proyectos.findIndex((p) => p.codigo === codigo);
      if (metodo === "DELETE") {
        operaciones.push({ codigo, method: "DELETE" });
        proyectos[idx] = { ...proyectos[idx], estado: "cancelado" };
      } else {
        const body = route.request().postDataJSON();
        operaciones.push({ codigo, method: metodo, body });
        proyectos[idx] = {
          ...proyectos[idx],
          ...(body.estado ? { estado: body.estado } : {}),
          ...(body.fechaInicio ? { fechaInicio: body.fechaInicio } : {}),
          ...(Object.prototype.hasOwnProperty.call(body, "fechaFin") ? { fechaFin: body.fechaFin } : {}),
        };
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(proyectos[idx]),
      });
    });
    await mockClientes(page);

    await page.goto("/?espacio=proyectos");
    const filaImp2 = page.getByTestId("proyectos-body").locator("tr").filter({ hasText: "IMP-002" });
    await page.locator('[data-bloquear-proyecto="IMP-002"]').click();
    await expect(filaImp2).toContainText("Bloqueado");

    await page.locator('[data-reanudar-proyecto="IMP-002"]').click();
    await expect(filaImp2).toContainText("En proceso");

    await page.locator('[data-editar-fechas-proyecto="IMP-002"]').click();
    await expect(page.getByTestId("editor-fechas-proyecto")).toBeVisible();
    await page.getByTestId("input-editar-proyecto-fin").fill("2026-12-20");
    await page.getByTestId("guardar-fechas-proyecto").click();
    await expect(filaImp2).toContainText("2026-12-20");

    await page.locator('[data-editar-fechas-proyecto="IMP-002"]').click();
    await page.getByTestId("input-editar-proyecto-fin").fill("");
    await page.getByTestId("guardar-fechas-proyecto").click();
    await expect(filaImp2).not.toContainText("Fin aprox.");

    await page.locator('[data-finalizar-proyecto="IMP-002"]').click();
    await expect(filaImp2).toContainText("Finalizado");
    await expect(page.locator('[data-cancelar-proyecto="IMP-002"]')).toHaveCount(0);

    const filaImp1 = page.getByTestId("proyectos-body").locator("tr").filter({ hasText: "IMP-001" });
    await page.locator('[data-cancelar-proyecto="IMP-001"]').click();
    await expect(filaImp1).toContainText("Cancelado");

    expect(operaciones).toEqual([
      { codigo: "IMP-002", method: "PATCH", body: { estado: "bloqueado" } },
      { codigo: "IMP-002", method: "PATCH", body: { estado: "en proceso" } },
      { codigo: "IMP-002", method: "PATCH", body: { fechaInicio: "2026-10-01", fechaFin: "2026-12-20" } },
      { codigo: "IMP-002", method: "PATCH", body: { fechaInicio: "2026-10-01", fechaFin: null } },
      { codigo: "IMP-002", method: "PATCH", body: { estado: "finalizado" } },
      { codigo: "IMP-001", method: "DELETE" },
    ]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
