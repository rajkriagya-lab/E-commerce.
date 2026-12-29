# Backend source layout

`server.js` starts the HTTP server, `app.js` configures Express, and `routes/index.js` mounts the existing API routers. The grouped controller, route, and service files in this folder are migration facades to the tested legacy modules under `backend/controller`, `backend/routes`, and `backend/services`; they keep the established API behavior while making the new `src/` layout available.

Shared config, middleware, constants, and utility modules live here and are used by the new app entry point. Feature logic can be moved from the legacy modules into the new service modules incrementally without changing API paths.
