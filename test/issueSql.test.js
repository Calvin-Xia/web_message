import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../functions/api/admin/issues/batch.js';
import { onRequest as metrics } from '../functions/api/admin/metrics.js';
import { calculatePercentiles } from '../src/shared/issueQueries.js';
import { onRequest as exportIssues } from '../functions/api/admin/export.js';
import { createAppEnv, createD1Database } from './helpers/fakeCloudflare.js';

const schema = readFileSync('schema.sql', 'utf8');
const timestamp = '2026-06-05T08:00:00.000Z';
const headers = { Authorization: 'Bearer test-secret', 'Content-Type': 'application/json' };
let db;

afterEach(() => {
  db?.close();
  vi.restoreAllMocks();
});

function setup(count) {
  db = new DatabaseSync(':memory:');
  db.exec(schema);
  const insert = db.prepare(`
    INSERT INTO issues (tracking_code, name, student_id, content, updated_at)
    VALUES (?, 'fixture', 'fixture', 'fixture', ?)
  `);
  const versions = {};
  for (let id = 1; id <= count; id++) {
    versions[id] = new Date(Date.parse(timestamp) + id - 1).toISOString();
    insert.run(String(id).padStart(8, '0'), versions[id]);
  }

  // Execute the actual SQL including binding counts, RETURNING and transaction rollback.
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...values) => ({
          first: () => stmt.get(...values),
          all: () => ({ results: stmt.all(...values) }),
          run: () => stmt.run(...values),
        }),
      };
    },
    batch: vi.fn((statements) => {
      db.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.all());
        db.exec('COMMIT');
        return results;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }),
  };
  const env = createAppEnv({ DB, RATE_LIMIT_STORE: createD1Database() });
  const send = (issueIds, updatedAt, updates = { status: 'in_review' }) => onRequest({
    request: new Request('http://localhost/v1/api/admin/issues/batch', {
      method: 'POST', headers, body: JSON.stringify({ issueIds, updatedAt, updates }),
    }),
    env,
  });
  return { env, send, versions };
}

describe('SQLite issue operations', () => {
  it('accepts the legacy timestamp and rejects illegal transitions, missing and stale rows in request order', async () => {
    const { send } = setup(3);
    db.prepare("UPDATE issues SET status = 'closed', updated_at = ? WHERE id = 2").run(timestamp);
    const response = await send([3, 1, 4, 2], timestamp, {
      status: 'in_review', priority: 'high', assignedTo: 'handler1',
    });
    expect(response.status).toBe(200);
    expect((await response.json()).data).toEqual({ updatedCount: 1, failedIds: [3, 4, 2] });
    const row = db.prepare('SELECT * FROM issues WHERE id = 1').get();
    expect(row).toMatchObject({ status: 'in_review', priority: 'high', assigned_to: 'handler1' });
    expect(row.assigned_at).toBeTruthy();
    expect(db.prepare('SELECT issue_id, old_value, new_value FROM issue_updates').all()).toEqual([
      { issue_id: 1, old_value: 'submitted', new_value: 'in_review' },
    ]);
    const actions = db.prepare('SELECT details FROM admin_actions').all();
    expect(actions).toHaveLength(1);
    expect(JSON.parse(actions[0].details).changes.assignedTo).toEqual({ oldValue: null, newValue: 'handler1' });
  });

  it('updates 100 distinct versions with one read and a single transactional write batch', async () => {
    const { env, send, versions } = setup(100);
    const prepare = vi.spyOn(env.DB, 'prepare');
    const ids = Object.keys(versions).map(Number);
    const result = await send(ids, versions);
    expect((await result.json()).data).toEqual({ updatedCount: 100, failedIds: [] });
    expect(prepare).toHaveBeenCalledTimes(4);
    expect(env.DB.batch).toHaveBeenCalledTimes(1);
    expect(db.prepare('SELECT count(*) AS n FROM issue_updates').get().n).toBe(100);
    expect(db.prepare('SELECT count(*) AS n FROM admin_actions').get().n).toBe(100);
    expect((await (await send(ids, versions)).json()).data.failedIds).toEqual(ids);
    expect(env.DB.batch).toHaveBeenCalledTimes(1);
  });

  it('rechecks versions in the transaction and skips conflicting audit and timeline rows', async () => {
    const { env, send, versions } = setup(2);
    const batch = env.DB.batch;
    env.DB.batch = (statements) => {
      db.exec("UPDATE issues SET updated_at = '2030-01-01T00:00:00.000Z' WHERE id = 2");
      return batch(statements);
    };
    expect((await (await send([1, 2], versions)).json()).data.failedIds).toEqual([2]);
    expect(db.prepare('SELECT issue_id FROM issue_updates').all()).toEqual([{ issue_id: 1 }]);
    expect(db.prepare('SELECT target_id FROM admin_actions').all()).toEqual([{ target_id: 1 }]);
  });

  it('rejects incomplete version maps and rolls back all writes on database failure', async () => {
    const { send, versions } = setup(2);
    expect((await send([1, 2], { 1: timestamp })).status).toBe(400);
    db.exec("CREATE TRIGGER fail BEFORE UPDATE ON issues BEGIN SELECT RAISE(ABORT, 'test'); END");
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await send([1, 2], versions)).status).toBe(500);
    expect(db.prepare('SELECT * FROM issue_updates').all()).toEqual([]);
    expect(db.prepare('SELECT * FROM admin_actions').all()).toEqual([]);
  });

  it('keeps nearest-rank percentiles for ties, excludes negative durations and handles empty samples', async () => {
    const { env } = setup(1000);
    db.exec(`
      UPDATE issues SET created_at = '2026-01-01T00:00:00Z',
        first_response_at = datetime('2026-01-01', (id % 51 - 1) || ' seconds')
    `);
    const response = await metrics({
      env, request: new Request('http://localhost/v1/api/admin/metrics?refresh=true', { headers }),
    });
    const { data } = await response.json();
    const times = Array.from({ length: 1000 }, (_, i) => (i + 1) % 51 - 1).filter((n) => n >= 0);
    expect(data.performance.firstResponseTime).toEqual(calculatePercentiles(times));
    expect(data.overview.avgFirstResponseTime).toBe(Math.round(times.reduce((a, b) => a + b, 0) / times.length));
    expect(data.performance.resolutionTime).toEqual({ p50: 0, p75: 0, p95: 0 });
  });

  it('exports the full 5000-row limit and associates nested rows across pages', async () => {
    const { env } = setup(5000);
    db.exec("INSERT INTO issue_internal_notes (issue_id, content, created_by) VALUES (5000, 'last', 'fixture')");
    const response = await exportIssues({
      env, request: new Request('http://localhost/v1/api/admin/export?format=json', { headers }),
    });
    const payload = await response.json();
    expect(payload.issues).toHaveLength(5000);
    expect(payload.issues.at(-1).internalNotes[0].content).toBe('last');
    expect(payload.metadata.nestedRowCounts).toEqual({ internalNotes: 1, replies: 0 });
  });
});
