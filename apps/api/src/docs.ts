import type { createRouter } from "./factory";
import { SESSION_COOKIE } from "./lib/session";

export const openApiConfig = {
  openapi: "3.1.0",
  info: { title: "Commate API", version: "1.0.0" },
};

/** `/doc` lists the routes and `/reference` shows them. Call this after the routes exist. */
export const addDocs = (app: ReturnType<typeof createRouter>) => {
  app.openAPIRegistry.registerComponent("securitySchemes", "session", {
    type: "apiKey",
    in: "cookie",
    name: `__Host-${SESSION_COOKIE}`,
  });
  app.doc31("/doc", openApiConfig);
  app.get("/reference", (c) => c.html(REFERENCE));
  app.get("/", (c) => c.redirect("/reference"));
};

/** The hash pins the script, so the browser refuses a file that changed on the CDN. */
const REFERENCE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Commate API Reference</title>
  </head>
  <body>
    <script id="api-reference" data-url="/doc"></script>
    <script
      src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js"
      integrity="sha256-Ai3OecS0N3GsPMHi4ljGxiZ+q2g6qgA2npo1iqe6Hs0="
      crossorigin="anonymous"
    ></script>
  </body>
</html>`;
