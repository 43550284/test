import { fromHono } from "chanfana";
import { Hono } from "hono";
import { get } from "./endpoints/get";
import { test } from "./endpoints/test";

// Start a Hono app
const app = new Hono<{ Bindings: Env }>();

// Setup OpenAPI registry
const openapi = fromHono(app, {
	docs_url: "/",
});

// Register OpenAPI endpoints
openapi.get("/api/get", get);
openapi.get("/api/test", test);

// You may also register routes for non OpenAPI directly on Hono
// app.get('/test', (c) => c.text('Hono!'))

// Export the Hono app
export default app;
