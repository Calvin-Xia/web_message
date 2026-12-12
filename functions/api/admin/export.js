import { createForbiddenOriginResponse, authorizeAdminRequest } from '../../../src/shared/auth.js';
import { getAdminCorsPolicy } from '../../../src/shared/corsConfig.js';
import { createCsvContent } from '../../../src/shared/csv.js';
import { createAdminActionStatement, mapInternalNote, mapIssueUpdate, toBoolean } from '../../../src/shared/issueData.js';
import { errorResponse, createOptionsResponse, methodNotAllowedResponse } from '../../../src/shared/response.js';
import { checkAdminRateLimit, getClientIP } from '../../../src/shared/rateLimit.js';
import { adminExportQuerySchema, formatZodError } from '../../../src/shared/validation.js';
import { buildAdminIssueWhere } from '../../../src/shared/issueQueries.js';

const ALLOWED_METHODS = 'GET, OPTIONS';
const CURSOR_PAGE_SIZE = 1000;
const MAX_EXPORT_ROWS = 5_000;
// 管理端导出用于内部运营和审计留档，默认保留原始字段以避免二次核对时信息丢失。
// 导出文件会落地到管理员本机，因此必须继续通过后台鉴权、限流和操作审计控制访问边界。
const EXPORT_HEADERS = [
  'id',
  'tracking_code',
  'name',
  'student_id',
  'content',
  'category',
  'distress_type',
  'scene_tag',
  'priority',
  'status',
  'is_public',
  'is_reported',
  'assigned_to',
  'first_response_at',
  'resolved_at',
  'created_at',
  'updated_at',
  'public_summary',
];

function createExportFilename(format) {
  const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
  return `issues_export_${stamp}.${format}`;
}

function mapJsonIssue(row, { internalNotes = [], replies = [] } = {}) {
  return {
    id: row.id,
    trackingCode: row.tracking_code,
    name: row.name,
    studentId: row.student_id,
    content: row.content,
    category: row.category,
    distressType: row.distress_type,
    sceneTag: row.scene_tag,
    priority: row.priority,
    status: row.status,
    isPublic: toBoolean(row.is_public),
    isReported: toBoolean(row.is_reported),
    assignedTo: row.assigned_to,
    firstResponseAt: row.first_response_at,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publicSummary: row.public_summary,
    internalNotes,
    replies,
  };
}

function groupByIssueId(rows, mapRow) {
  const grouped = new Map();

  for (const row of rows) {
    const issueId = Number(row.issue_id);
    if (!Number.isSafeInteger(issueId) || issueId <= 0) {
      continue;
    }

    const items = grouped.get(issueId) || [];
    items.push(mapRow(row));
    grouped.set(issueId, items);
  }

  return grouped;
}

async function loadNestedExportData(db, issueIds) {
  if (issueIds.length === 0) {
    return {
      notesByIssueId: new Map(),
      repliesByIssueId: new Map(),
    };
  }

  const ids = JSON.stringify(issueIds);
  const [notes, replies] = await Promise.all([
    db.prepare(`
      SELECT id, issue_id, content, created_by, created_at
      FROM issue_internal_notes
      WHERE issue_id IN (SELECT value FROM json_each(?))
      ORDER BY issue_id ASC, created_at DESC, id DESC
    `)
      .bind(ids)
      .all(),
    db.prepare(`
      SELECT id, issue_id, update_type, old_value, new_value, content, is_public, created_by, created_at
      FROM issue_updates
      WHERE update_type = 'public_reply' AND issue_id IN (SELECT value FROM json_each(?))
      ORDER BY issue_id ASC, created_at ASC, id ASC
    `)
      .bind(ids)
      .all(),
  ]);

  return {
    notesByIssueId: groupByIssueId(notes.results || [], mapInternalNote),
    repliesByIssueId: groupByIssueId(replies.results || [], mapIssueUpdate),
  };
}

async function createJsonExportContent(db, rows, query, exportedAt) {
  const issueIds = rows.map((row) => Number(row.id));
  const { notesByIssueId, repliesByIssueId } = await loadNestedExportData(db, issueIds);
  const issues = rows.map((row) => mapJsonIssue(row, {
    internalNotes: notesByIssueId.get(Number(row.id)) || [],
    replies: repliesByIssueId.get(Number(row.id)) || [],
  }));
  const nestedRowCounts = issues.reduce((counts, issue) => ({
    internalNotes: counts.internalNotes + issue.internalNotes.length,
    replies: counts.replies + issue.replies.length,
  }), {
    internalNotes: 0,
    replies: 0,
  });

  return JSON.stringify({
    metadata: {
      format: 'json',
      exportedAt,
      rowCount: issues.length,
      nestedRowCounts,
      filters: query,
    },
    issues,
  }, null, 2);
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

  if (request.method !== 'GET') {
    return methodNotAllowedResponse(corsPolicy.headers, ALLOWED_METHODS);
  }

  const rateLimitResponse = await checkAdminRateLimit(env, request, corsPolicy.headers);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const authResult = await authorizeAdminRequest(request, env, ALLOWED_METHODS);
  if (!authResult.ok) {
    return authResult.response;
  }

  try {
    const url = new URL(request.url);
    const parsedQuery = adminExportQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsedQuery.success) {
      return errorResponse(formatZodError(parsedQuery.error), { status: 400, headers: authResult.corsHeaders });
    }

    const query = parsedQuery.data;

    const { whereSql, bindings } = buildAdminIssueWhere(query, { tableAlias: 'issues' });
    const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS total FROM issues ${whereSql}`)
      .bind(...bindings)
      .first();
    const total = Number(totalRow?.total) || 0;

    const tooManyRows = () => errorResponse(`导出结果超过 ${MAX_EXPORT_ROWS} 条，请缩小筛选范围后重试`, {
      status: 413,
      headers: authResult.corsHeaders,
    });
    if (total > MAX_EXPORT_ROWS) {
      return tooManyRows();
    }

    const rows = [];
    let lastId = 0;

    while (true) {
      const cursorWhere = whereSql
        ? `${whereSql} AND issues.id > ?`
        : 'WHERE issues.id > ?';
      const batch = await env.DB.prepare(`
        SELECT ${EXPORT_HEADERS.map((column) => `issues.${column}`).join(', ')}
        FROM issues
        ${cursorWhere}
        ORDER BY issues.id ASC
        LIMIT ?
      `)
        .bind(...bindings, lastId, CURSOR_PAGE_SIZE)
        .all();

      const batchRows = batch.results || [];
      if (batchRows.length === 0) {
        break;
      }

      if (rows.length + batchRows.length > MAX_EXPORT_ROWS) {
        return tooManyRows();
      }
      rows.push(...batchRows);
      if (batchRows.length < CURSOR_PAGE_SIZE) {
        break;
      }
      lastId = Number(batchRows[batchRows.length - 1].id);
    }

    const now = new Date().toISOString();
    const filename = createExportFilename(query.format);
    const content = query.format === 'json'
      ? await createJsonExportContent(env.DB, rows, query, now)
      : createCsvContent(EXPORT_HEADERS, rows.map((row) => EXPORT_HEADERS.map((key) => row[key])));
    const contentType = query.format === 'json'
      ? 'application/json; charset=utf-8'
      : 'text/csv; charset=utf-8';

    await createAdminActionStatement(env.DB, {
      actionType: 'issues_exported',
      details: {
        filename,
        rowCount: rows.length,
        filters: query,
      },
      performedBy: authResult.actor,
      ipAddress: getClientIP(request),
      performedAt: now,
    }).run();

    return new Response(content, {
      status: 200,
      headers: {
        ...authResult.corsHeaders,
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Admin export route failed:', error);
    const message = env.ENVIRONMENT === 'production' ? '服务器内部错误' : `数据库错误: ${error.message}`;
    return errorResponse(message, { status: 500, headers: authResult.corsHeaders });
  }
}
