const { test, expect } = require("@playwright/test");
const { attachDiagnostics, captureDiagnostics } = require("./support/diagnostics");

test("@estructura el frontend presenta navegación y controles del producto", async ({ page }) => {
  const diagnostics = captureDiagnostics(page);
  try {
    await page.goto("/");

    await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
    await expect(page.getByTestId("nav-inicio")).toBeVisible();
    await expect(page.getByTestId("nav-recorrido")).toBeVisible();
    await expect(page.getByTestId("nav-diagnostico")).toBeVisible();
    await expect(page.getByTestId("iniciar-recorrido")).toBeVisible();
    await page.getByTestId("nav-recorrido").click();
    await expect(page).toHaveURL(/#recorrido$/);
    await expect(page.getByTestId("campo-accion")).toBeVisible();
    await expect(page.getByTestId("accion-continuar")).toBeVisible();
    await page.getByTestId("nav-diagnostico").click();
    await expect(page).toHaveURL(/#diagnostico$/);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeVisible();
    await expect(page.getByTestId("campo-accion")).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
    expect(diagnostics.badResponses).toEqual([]);
  } finally {
    await attachDiagnostics(test, diagnostics);
  }
});
