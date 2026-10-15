function captureDiagnostics(page) {
  const diagnostics = {
    consoleErrors: [],
    corsErrors: [],
    pageErrors: [],
    requests: [],
    failedRequests: [],
    badResponses: [],
  };
  page.on("console", (message) => {
    if (message.type() === "error") {
      const text = message.text();
      diagnostics.consoleErrors.push(text);
      if (/cors|cross-origin|access-control/i.test(text)) diagnostics.corsErrors.push(text);
    }
  });
  page.on("pageerror", (error) => diagnostics.pageErrors.push(error.message));
  page.on("request", (request) => diagnostics.requests.push({
    method: request.method(),
    url: request.url(),
  }));
  page.on("requestfailed", (request) => diagnostics.failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText || "request failed",
    category: /cors|cross.?origin/i.test(request.failure()?.errorText || "") ? "cors" : "network",
  }));
  page.on("response", (response) => {
    if (response.status() >= 400) diagnostics.badResponses.push({
      url: response.url(),
      status: response.status(),
    });
  });
  return diagnostics;
}

async function attachDiagnostics(test, diagnostics) {
  await test.info().attach("browser-diagnostics.json", {
    body: Buffer.from(JSON.stringify(diagnostics, null, 2)),
    contentType: "application/json",
  });
}

module.exports = { attachDiagnostics, captureDiagnostics };
