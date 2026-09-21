CREATE TABLE promotions (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('banner', 'offer')),
  title text NOT NULL DEFAULT '' CHECK (length(title) <= 160),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  image_alt text NOT NULL CHECK (length(image_alt) BETWEEN 1 AND 1000),
  storage_key text NOT NULL UNIQUE CHECK (storage_key ~ '^[a-f0-9-]{36}\.(jpg|png|webp)$'),
  cta_label text NOT NULL DEFAULT '' CHECK (length(cta_label) <= 60),
  cta_url text NOT NULL DEFAULT '' CHECK (length(cta_url) <= 2048),
  publication text NOT NULL DEFAULT 'draft' CHECK (publication IN ('draft', 'published')),
  enabled boolean NOT NULL DEFAULT true,
  archived boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order BETWEEN 0 AND 9999),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (publication = 'draft' OR (starts_at IS NOT NULL AND ends_at IS NOT NULL)),
  CHECK ((cta_label = '') = (cta_url = '')),
  CHECK (kind = 'banner' OR (cta_label = '' AND cta_url = ''))
);
CREATE INDEX promotions_schedule ON promotions (starts_at, ends_at)
  WHERE publication = 'published' AND enabled AND NOT archived;
CREATE INDEX promotions_admin ON promotions (kind, archived, display_order, created_at DESC, id);
