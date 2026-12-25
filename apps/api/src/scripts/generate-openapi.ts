import { app, openApiConfig } from "../app";

console.log(JSON.stringify(app.getOpenAPI31Document(openApiConfig), null, 2));
