const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

const PROYECTOS = [
  { codigo: "IMP-001", nombre: "Sistema A", estado: "en proceso", horasAcumuladas: 0, costoAcumulado: 0 },
];

const EMPLEADOS = [
  { legajo: "EMP-101", nombre: "Ana Gómez", costoHora: 25 },
];

function tareasIniciales() {
  return [
    { codigo: "TAR-001", nombre: "Configuración inicial", descripcion: "Parámetros base", empleadoLegajo: "EMP-101", estado: "pendiente", tiempoEstimado: 8, tiempoReal: 0 },
    { codigo: "TAR-002", nombre: "Capacitación", descripcion: "Sesión con usuarios clave", empleadoLegajo: "EMP-101", estado: "pendiente", tiempoEstimado: 4, tiempoReal: 0 },
  ];
}

test("@tareas crea una tarea con POST /api/proyectos/{codigo}/tareas", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const solicitudes = [];
  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PROYECTOS),
    }));
    await page.route("**/api/empleados", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(EMPLEADOS),
    }));
    await page.route("**/api/proyectos/IMP-001/tareas", (route) => {
      const request = route.request();
      solicitudes.push({ method: request.method(), body: request.postDataJSON() });
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          codigo: "TAR-001",
          nombre: "Configuración inicial",
          descripcion: "Parámetros base",
          empleadoLegajo: "EMP-101",
          estado: "pendiente",
          tiempoEstimado: 8,
          tiempoReal: 0,
        }),
      });
    });

    await page.goto("/?espacio=alta-tarea&proyecto=IMP-001");
    await expect(page.getByTestId("espacio-alta-tarea")).toBeVisible();
    await expect(page.getByTestId("select-proyecto-alta-tarea")).toHaveValue("IMP-001");
    await expect(page.getByTestId("select-tarea-responsable")).toContainText("EMP-101");

    await page.getByTestId("input-tarea-nombre").fill("Configuración inicial");
    await page.getByTestId("select-tarea-responsable").selectOption("EMP-101");
    await page.getByTestId("input-tarea-fecha-inicio").fill("2026-10-01");
    await page.getByTestId("input-tarea-tiempo-estimado").fill("8");

    await page.getByTestId("crear-tarea").click();
    await expect(page.getByTestId("estado-alta-tarea")).toContainText("Completá la descripción de la tarea.");
    expect(solicitudes).toEqual([]);

    await page.getByTestId("input-tarea-descripcion").fill("Parámetros base");
    await expect(page.getByTestId("tarea-costo-estimado")).toHaveValue(/200,00/);
    await expect(page.getByTestId("tarea-costo-estimado")).toHaveValue(/25,00/);

    await page.getByTestId("crear-tarea").click();

    await expect(page.getByTestId("estado-alta-tarea")).toContainText('Tarea TAR-001 "Configuración inicial" creada correctamente.');
    expect(solicitudes).toEqual([{
      method: "POST",
      body: {
        nombre: "Configuración inicial",
        descripcion: "Parámetros base",
        empleadoLegajo: "EMP-101",
        fechaInicio: "2026-10-01",
        tiempoEstimado: 8,
      },
    }]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@tareas lista y filtra las tareas del proyecto seleccionado", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PROYECTOS),
    }));
    await page.route("**/api/proyectos/IMP-001", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PROYECTOS[0]),
    }));
    await page.route("**/api/proyectos/IMP-001/tareas", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(tareasIniciales()),
    }));

    await page.goto("/?espacio=tareas&proyecto=IMP-001");
    await expect(page.getByTestId("espacio-tareas")).toBeVisible();
    await expect(page.getByTestId("select-proyecto-tareas")).toHaveValue("IMP-001");
    await expect(page.locator("#tareas-resumen-proyecto")).toContainText("En proceso");
    await expect(page.getByTestId("tabla-tareas")).toBeVisible();

    const filas = page.getByTestId("tareas-body").locator("tr");
    await expect(filas).toHaveCount(2);
    await expect(filas.nth(0)).toContainText("TAR-001");
    await expect(page.locator("#tareas-paginacion-bottom")).toContainText("2 resultados");

    await page.getByTestId("input-buscar-tareas").fill("Capacitación");
    await expect(filas).toHaveCount(1);
    await expect(filas.nth(0)).toContainText("TAR-002");

    await page.getByTestId("input-buscar-tareas").fill("");
    await page.getByTestId("select-estado-tareas").selectOption("bloqueada");
    await expect(page.getByTestId("tabla-tareas")).toBeHidden();
    await expect(page.getByTestId("estado-tareas")).toContainText("No hay tareas que coincidan con la búsqueda.");

    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@tareas imputa horas y cambia el estado con PATCH /api/proyectos/{codigo}/tareas/{codigo}", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const proyecto = { ...PROYECTOS[0] };
  const tareas = tareasIniciales();
  const parches = [];
  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(PROYECTOS),
    }));
    await page.route("**/api/proyectos/IMP-001", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(proyecto),
    }));
    await page.route("**/api/proyectos/IMP-001/tareas", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(tareas),
    }));
    await page.route("**/api/proyectos/IMP-001/tareas/TAR-001", (route) => {
      parches.push(route.request().postDataJSON());
      const tarea = tareas.find((t) => t.codigo === "TAR-001");
      tarea.tiempoReal = 3;
      tarea.estado = "en proceso";
      proyecto.horasAcumuladas = 3;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(tarea),
      });
    });

    await page.goto("/?espacio=tareas&proyecto=IMP-001");
    const fila = page.getByTestId("tareas-body").locator("tr").filter({ hasText: "TAR-001" });
    await expect(fila).toContainText("Pendiente");

    await page.locator('[data-horas-input="TAR-001"]').fill("3");
    await page.locator('[data-estado-select="TAR-001"]').selectOption("en proceso");
    await page.locator('[data-guardar-tarea="TAR-001"]').click();

    await expect(page.getByTestId("estado-tareas")).toContainText("Tarea TAR-001 actualizada y totales recalculados.");
    await expect(fila).toContainText("En proceso");
    await expect(fila).toContainText("3.0");
    await expect(page.locator("#tareas-resumen-proyecto")).toContainText("3.0 hs");
    expect(parches).toEqual([{ tiempoReal: 3, estado: "en proceso" }]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});

test("@tareas preserva tiempoReal nulo, impide completar sin horas y permite editar y cancelar tareas", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  const empleados = [
    { legajo: "EMP-101", nombre: "Ana Gómez", costoHora: 25 },
    { legajo: "EMP-102", nombre: "Bruno Díaz", costoHora: 30 },
  ];
  const proyecto = { ...PROYECTOS[0], horasEstimadas: 8 };
  const tareas = [
    { codigo: "TAR-010", nombre: "Relevamiento", descripcion: "Análisis inicial", empleadoLegajo: "EMP-101", estado: "pendiente", tiempoEstimado: 8, tiempoReal: null },
  ];
  const operaciones = [];
  page.on("dialog", (dialog) => dialog.accept());

  try {
    await page.route("**/api/proyectos", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([proyecto]),
    }));
    await page.route("**/api/empleados", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(empleados),
    }));
    await page.route("**/api/proyectos/IMP-001", (route) => route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ...proyecto, tareas }),
    }));
    await page.route("**/api/proyectos/IMP-001/tareas/TAR-010", (route) => {
      const metodo = route.request().method();
      if (metodo === "DELETE") {
        operaciones.push({ method: "DELETE" });
        tareas[0].estado = "cancelada";
      } else {
        const body = route.request().postDataJSON();
        operaciones.push({ method: metodo, body });
        Object.assign(tareas[0], body);
      }
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(tareas[0]),
      });
    });

    await page.goto("/?espacio=tareas&proyecto=IMP-001");
    const fila = page.getByTestId("tareas-body").locator("tr").filter({ hasText: "TAR-010" });
    await expect(fila).toContainText("—");

    await page.locator('[data-estado-select="TAR-010"]').selectOption("completada");
    await page.locator('[data-guardar-tarea="TAR-010"]').click();
    await expect(page.getByTestId("estado-tareas")).toContainText("No se puede completar una tarea sin registrar el tiempo real.");
    expect(operaciones).toEqual([]);

    await page.locator('[data-estado-select="TAR-010"]').selectOption("en proceso");
    await page.locator('[data-guardar-tarea="TAR-010"]').click();
    await expect(page.getByTestId("estado-tareas")).toContainText("Tarea TAR-010 actualizada y totales recalculados.");
    expect(operaciones).toEqual([{ method: "PATCH", body: { estado: "en proceso" } }]);

    await page.locator('[data-editar-tarea="TAR-010"]').click();
    await expect(page.getByTestId("editor-tarea")).toBeVisible();
    await expect(page.getByTestId("select-editar-tarea-responsable")).toBeEnabled();
    await page.getByTestId("select-editar-tarea-responsable").selectOption("EMP-102");
    await page.getByTestId("input-editar-tarea-estimado").fill("10");
    await page.getByTestId("input-editar-tarea-descripcion").fill("Análisis validado");
    await page.getByTestId("guardar-edicion-tarea").click();
    await expect(fila).toContainText("EMP-102");
    await expect(fila).toContainText("10.0");

    await page.locator('[data-cancelar-tarea="TAR-010"]').click();
    await expect(fila).toContainText("Cancelada");

    expect(operaciones).toEqual([
      { method: "PATCH", body: { estado: "en proceso" } },
      { method: "PATCH", body: { estado: "en proceso", descripcion: "Análisis validado", tiempoEstimado: 10, empleadoLegajo: "EMP-102" } },
      { method: "DELETE" },
    ]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
