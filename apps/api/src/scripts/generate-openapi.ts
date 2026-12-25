import { app } from "../app";
import { openApiConfig } from "../docs";

console.log(JSON.stringify(app.getOpenAPI31Document(openApiConfig), null, 2));
