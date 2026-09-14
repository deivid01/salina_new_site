CREATE TABLE newspaper_editions (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 160),
  publication_date date NOT NULL,
  original_name text NOT NULL,
  storage_key text NOT NULL UNIQUE CHECK (storage_key ~ '^[a-f0-9-]{36}\.pdf$'),
  byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 31457280),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX newspaper_one_published ON newspaper_editions (published) WHERE published;
CREATE INDEX newspaper_created ON newspaper_editions (created_at DESC, id);

CREATE TABLE site_content (
  key text PRIMARY KEY,
  data jsonb NOT NULL CHECK (jsonb_typeof(data) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Deletion is committed with metadata; failed filesystem cleanup can be safely retried.
CREATE TABLE storage_garbage (
  storage_key text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin_login_attempts (
  username text PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts > 0),
  window_started_at timestamptz NOT NULL DEFAULT now()
);
