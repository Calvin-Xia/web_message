import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { onRequest as issues } from '../functions/api/issues.js';
import { onRequest as insights } from '../functions/api/insights.js';
import { createAppEnv, createD1Database } from '../test/helpers/fakeCloudflare.js';

const db = new DatabaseSync(':memory:');
const schema = readFileSync('schema.sql', 'utf8');
const indexes = readFileSync('migrations/0012_issue_read_indexes.sql', 'utf8');
db.exec(schema);
for (const [, name] of indexes.matchAll(/CREATE INDEX IF NOT EXISTS (\w+)/g)) {
  db.exec(`DROP INDEX ${name}`);
}

// Uniform dates across 1,000 days, 2/3 public and 1/5 counseling. No network or user data.
db.exec(`
  WITH RECURSIVE ids(n) AS (VALUES(1) UNION ALL SELECT n + 1 FROM ids WHERE n < 100000)
  INSERT INTO issues (
    tracking_code, name, student_id, content, is_public, category, scene_tag,
    distress_type, created_at, updated_at
  )
  SELECT printf('%08d', n), 'fixture', 'fixture', printf('%0300d', n), n % 3 <> 0,
    CASE WHEN n % 5 = 0 THEN 'counseling' ELSE 'other' END,
    CASE WHEN n % 5 = 0 THEN 'library' END,
    CASE WHEN n % 5 = 0 THEN 'sleep' END,
    datetime('2026-01-01', '-' || ((n / 100) % 1000) || ' days'),
    datetime('2026-01-01', '-' || (n % 997) || ' days')
  FROM ids
`);

async function capture(handler, path) {
  const queries = [];
  const DB = {
    prepare(sql) {
      return {
        bind(...args) {
          const execute = () => {
            queries.push({ sql, args });
            return db.prepare(sql).all(...args);
          };
          return { first: () => execute()[0], all: () => ({ results: execute() }) };
        },
      };
    },
  };
  const response = await handler({
    env: createAppEnv({ DB, RATE_LIMIT_STORE: createD1Database() }),
    request: new Request('http://localhost/v1/api/' + path),
  });
  assert.equal(response.status, 200);
  return queries;
}

function measure(queries) {
  const statements = queries.map(({ sql, args }) => {
    const stmt = db.prepare(sql);
    return () => stmt.all(...args);
  });
  const run = () => statements.map((execute) => execute());
  const data = run();
  const times = Array.from({ length: 21 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return { data, ms: times[10] };
}

const feed = await capture(issues, 'issues?pageSize=5&sortField=updatedAt&sortOrder=desc');
const cases = {
  'Feed page (rows only)': feed.filter(({ sql }) => sql.includes('ORDER BY')),
  'Feed with count': feed,
  'Insights 7 days': await capture(insights, 'insights?endDate=2026-01-01&days=7'),
  'Insights 90 days': await capture(insights, 'insights?endDate=2026-01-01&days=90'),
};
const before = Object.values(cases).map(measure);
db.exec(indexes);
console.log('100,000 synthetic issues / SQLite median of 21 warm runs / SQL only');
console.table(Object.entries(cases).map(([name, queries], index) => {
  const baseline = before[index];
  const after = measure(queries);
  assert.deepEqual(after.data, baseline.data, name);
  return {
    name,
    beforeMs: baseline.ms.toFixed(3),
    afterMs: after.ms.toFixed(3),
    speedup: (baseline.ms / after.ms).toFixed(1) + 'x',
  };
}));
db.close();
