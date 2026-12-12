# Shared Backend Helpers

Shared modules used by Pages Functions and browser scripts.

## Module Inventory

| Module | Purpose | Browser-Safe |
|--------|---------|:------------:|
| `adminUsers.js` | Admin user queries and mapping. | ✗ |
| `jwt.js` | JWT signing, verification and KV revocation. | ✗ |
| `password.js` | Password hashing and comparison. | ✗ |
| `assignment.js` | Auto-assignment rules, Chinese text segmentation (jieba-wasm), keyword matching. | ✗ |
| `auth.js` | Admin Bearer auth + origin policy. Re-exports from `corsConfig.js` for compatibility. | ✗ |
| `constants.js` | Enum arrays: `STATUS_VALUES`, `CATEGORY_VALUES`, `PRIORITY_VALUES`, `SLA_STATUS_VALUES`, `ASSIGN_STATS_PERIOD_VALUES`, etc. | ✓ |
| `corsConfig.js` | CORS policy definitions for public and admin routes. | ✗ |
| `csv.js` | CSV generation helpers for admin export. | ✗ |
| `email.js` | Resend email notification integration. | ✗ |
| `issueData.js` | Issue mapping, pagination, data shaping. Re-exports `toBoolean` from `utils.js`. | ✗ |
| `issueQueries.js` | SQL WHERE/ORDER builders for issue queries. Includes SLA status filters and legacy sort maps. | ✗ |
| `knowledgeData.js` | Knowledge base data helpers. | ✗ |
| `labels.js` | Display label mappings (categories, status, distress types). | ✓ |
| `observability.js` | D1 request recording, trend aggregation and sanitized error logs. | ✗ |
| `rateLimit.js` | D1 rate limiting with KV fallback. Includes `adminBatch` config. | ✗ |
| `request.js` | `parseJsonBody()` and request utilities. | ✗ |
| `response.js` | `successResponse`, `errorResponse`, `notFoundResponse` envelope helpers. | ✗ |
| `security.js` | HTTPS enforcement, security headers. | ✗ |
| `sla.js` | SLA rule mapping, deadline calculation, violation detection, SLA status helpers. | ✗ |
| `sql.js` | SQL fragment builders for safe dynamic queries. | ✗ |
| `tracking.js` | Unique tracking code generation (nanoid). | ✗ |
| `utils.js` | General utilities: `toBoolean`, `parseJsonValue`. | ✓ |
| `validation.js` | All Zod schemas: `issueSchema`, `batchUpdateSchema`, `slaRuleSchema`, `assignRuleSchema`, etc. | ✗ |
| `campusMapGeometry.js` | Campus map SVG geometry utilities. | ✓ |
| `campusMapHeat.js` | Heat map normalization for campus map. | ✓ |
| `campusMapProjection.js` | Campus map projection constants. | ✓ |
| `campusMapResponse.js` | Campus map response parsing. | ✓ |
| `campusMapRules.js` | Campus map business rules. | ✓ |

## Key Conventions

- Always include `.js` extension on relative imports.
- Browser-safe modules (`✓` above) must not use Node-only APIs (no `fs`, `path`, `process.env`).
- Server-only modules (`✗`) import from `zod`, use `process.env`, or access D1/KV bindings.
- Reuse these helpers instead of duplicating logic in routes or browser scripts.
- `auth.js` re-exports from `corsConfig.js` for backward compatibility; prefer importing from `corsConfig.js` directly.
