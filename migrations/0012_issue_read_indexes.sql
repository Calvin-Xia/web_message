CREATE INDEX IF NOT EXISTS idx_issues_public_updated ON issues(is_public, updated_at DESC, id DESC)
  WHERE is_public = 1;
CREATE INDEX IF NOT EXISTS idx_issues_public_created ON issues(is_public, created_at DESC, id DESC)
  WHERE is_public = 1;
CREATE INDEX IF NOT EXISTS idx_issues_public_counseling_day ON issues(is_public, category, date(created_at), scene_tag, distress_type, status)
  WHERE is_public = 1 AND category = 'counseling';
CREATE INDEX IF NOT EXISTS idx_issue_updates_replies ON issue_updates(issue_id, created_at, id)
  WHERE update_type = 'public_reply';
