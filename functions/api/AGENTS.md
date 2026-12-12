# Pages Functions API Routes

Cloudflare Pages Functions route handlers under `functions/api/`.

## Route Structure

The canonical public path is `/v1/api/*`. Route behavior remains implemented here under
`functions/api/`; `functions/v1/api/[[path]].js` dispatches versioned requests to these handlers.
Legacy non-OPTIONS `/api/*` requests receive a 308 redirect from `_middleware.js`.

Use `docs/openapi.yaml` for the operation list. The effective path is the server prefix plus the documented path.

## Route Handler Pattern

Every route exports `onRequest`:

```js
const ALLOWED_METHODS = 'GET, POST, OPTIONS';

export async function onRequest(context) {
  const { request, env } = context;
  // 1. CORS headers
  // 2. OPTIONS preflight
  // 3. Method guard → methodNotAllowedResponse
  // 4. Rate limiting
  // 5. Admin routes: origin check + Bearer auth
  // 6. try/catch wrapping
  // 7. Zod validation
  // 8. D1 queries
  // 9. Return response envelope
}
```

## Dynamic Route Parameters

- `[trackingCode]` → `context.params.trackingCode`
- `[id]` → `context.params.id`

## Middleware Chain

`_middleware.js` is also shared by `/v1/api/*`:
1. HTTPS 308 redirect (production only)
2. Security headers (`X-Content-Type-Options`, `X-Frame-Options`, etc.)
3. Observability recording (async, non-blocking)
4. Calls `next()` to proceed to route handler

## Admin Route Additions

- Origin policy via `getAdminCorsPolicy` from `corsConfig.js`
- Bearer token via `authorizeAdminRequest` from `auth.js`
- Role guard via `requireAdminRole` from `auth.js` (restricts to `admin` role)
- Use `no-store` on authenticated responses except the private metrics cache.
- Preserve route-specific version guards. Single-item conflicts return 409. Batch updates return failed IDs in request order.
- Audit logging to `admin_actions` table

## Imports

Use the correct relative path to `src/shared/` (e.g. `../../../src/shared/auth.js` in `admin/issues.js`). Group imports as described in the root guide.
