import { canTransitionStatus } from '../../../../src/shared/constants.js';
import { authorizeAdminRequest, createForbiddenOriginResponse } from '../../../../src/shared/auth.js';
import { getAdminCorsPolicy } from '../../../../src/shared/corsConfig.js';
import { parseJsonBody } from '../../../../src/shared/request.js';
import { checkRateLimit, getClientIP } from '../../../../src/shared/rateLimit.js';
import { createOptionsResponse, errorResponse, methodNotAllowedResponse, successResponse } from '../../../../src/shared/response.js';
import { batchUpdateSchema, formatZodError } from '../../../../src/shared/validation.js';

const ALLOWED_METHODS = 'POST, OPTIONS';

function describeChanges(issue, updates, now) {
  const changes = {};
  const track = (key, oldValue, newValue) => {
    if (newValue !== undefined && newValue !== oldValue) {
      changes[key] = { oldValue, newValue };
    }
  };

  track('status', issue.status, updates.status);
  track('priority', issue.priority, updates.priority);
  track('assignedTo', issue.assigned_to, updates.assignedTo);
  if (updates.assignedTo !== undefined) {
    track('assignedAt', issue.assigned_at, updates.assignedTo ? now : null);
  }
  return { trackingCode: issue.tracking_code, changes };
}

async function updateIssues(db, { issueIds, updates, updatedAt }, actor, ipAddress) {
  const rows = await db.prepare(`
    SELECT id, tracking_code, status, priority, assigned_to, assigned_at, updated_at
    FROM issues WHERE id IN (SELECT value FROM json_each(?))
  `).bind(JSON.stringify(issueIds)).all();
  const byId = new Map(rows.results.map((row) => [row.id, row]));
  const now = new Date().toISOString();
  const candidates = [];
  for (const id of issueIds) {
    const row = byId.get(id);
    const expected = typeof updatedAt === 'string' ? updatedAt : updatedAt[id];
    if (!row || row.updated_at !== expected) continue;
    if (updates.status && !canTransitionStatus(row.status, updates.status)) continue;
    candidates.push({ id, expected, details: describeChanges(row, updates, now) });
  }

  if (!candidates.length) return { updatedCount: 0, failedIds: issueIds };

  // All statements see the same pre-update versions inside one D1 transaction.
  // Write the timeline and audit first so a concurrent edit leaves neither behind.
  const entries = JSON.stringify(candidates);
  const matchingRows = `
    FROM json_each(?) AS entry
    JOIN issues AS i ON i.id = json_extract(entry.value, '$.id')
      AND i.updated_at = json_extract(entry.value, '$.expected')
  `;
  const statements = [];
  if (updates.status) {
    statements.push(db.prepare(`
      INSERT INTO issue_updates (
        issue_id, update_type, old_value, new_value, content, is_public, created_by, created_at
      )
      SELECT i.id, 'status_change', i.status, ?, NULL, 1, ?, ?
      ${matchingRows}
      WHERE i.status <> ?
    `).bind(updates.status, actor, now, entries, updates.status));
  }

  statements.push(db.prepare(`
    INSERT INTO admin_actions (
      action_type, target_type, target_id, details, performed_by, performed_at, ip_address
    )
    SELECT 'batch_update', 'issue', i.id, json_extract(entry.value, '$.details'), ?, ?, ?
    ${matchingRows}
  `).bind(actor, now, ipAddress, entries));

  const { status = null, priority = null, assignedTo } = updates;
  const assign = assignedTo !== undefined ? 1 : 0;
  statements.push(db.prepare(`
    UPDATE issues SET
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      assigned_to = CASE WHEN ? THEN ? ELSE assigned_to END,
      assigned_at = CASE WHEN ? THEN ? ELSE assigned_at END,
      resolved_at = CASE
        WHEN ? = 'resolved' AND status <> 'resolved' THEN ?
        WHEN ? = 'in_progress' AND status = 'resolved' THEN NULL
        ELSE resolved_at END,
      first_response_at = COALESCE(first_response_at, ?),
      updated_at = ?
    WHERE id IN (SELECT i.id ${matchingRows})
    RETURNING id
  `).bind(status, priority, assign, assignedTo ?? null, assign, assignedTo ? now : null,
    status, now, status, now, now, entries));

  const results = await db.batch(statements);
  const changed = new Set(results.at(-1).results.map((row) => row.id));
  return { updatedCount: changed.size, failedIds: issueIds.filter((id) => !changed.has(id)) };
}

export async function onRequest(context) {
  const { request, env } = context;
  const origin = request.headers.get('Origin');
  const corsPolicy = getAdminCorsPolicy(origin, env, ALLOWED_METHODS);

  if (corsPolicy.hasOrigin && !corsPolicy.isOriginAllowed) {
    return createForbiddenOriginResponse(corsPolicy.headers);
  }

  if (request.method === 'OPTIONS') {
    return createOptionsResponse(corsPolicy.headers);
  }

  if (request.method !== 'POST') {
    return methodNotAllowedResponse(corsPolicy.headers, ALLOWED_METHODS);
  }

  const rateLimitResponse = await checkRateLimit(env, request, 'adminBatch', corsPolicy.headers);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const authResult = await authorizeAdminRequest(request, env, ALLOWED_METHODS);
  if (!authResult.ok) {
    return authResult.response;
  }

  try {
    const parsedBody = await parseJsonBody(request, authResult.corsHeaders);
    if (!parsedBody.ok) {
      return parsedBody.response;
    }

    const validationResult = batchUpdateSchema.safeParse(parsedBody.data);
    if (!validationResult.success) {
      return errorResponse(formatZodError(validationResult.error), { status: 400, headers: authResult.corsHeaders });
    }

    const result = await updateIssues(env.DB, validationResult.data, authResult.actor, getClientIP(request));
    return successResponse(result, { headers: authResult.corsHeaders });
  } catch (error) {
    console.error('Admin batch issues route failed:', error);
    const message = env.ENVIRONMENT === 'production' ? '服务器内部错误' : `数据库错误: ${error.message}`;
    return errorResponse(message, { status: 500, headers: authResult.corsHeaders });
  }
}
