-- Existing text is never opted in implicitly. Only public reviews affect ratings.
ALTER TABLE submissions ADD COLUMN IF NOT EXISTS share_text boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS published_review_summary ON submissions(record_id,id DESC)
  INCLUDE (rating,purchase_status,share_text) WHERE kind='review' AND status='published';
CREATE INDEX IF NOT EXISTS posted_product_by_company ON records(parent_id, slug)
  WHERE kind='product' AND status='published';
