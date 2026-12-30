-- Migration 001: Initial Phase 1 schema for Resort Sales DBMS

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL UNIQUE,
  address TEXT,
  city TEXT,
  city_needs_review INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS import_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_name TEXT NOT NULL,
  imported_at TEXT NOT NULL DEFAULT (datetime('now')),
  rows_read INTEGER NOT NULL DEFAULT 0,
  rows_imported INTEGER NOT NULL DEFAULT 0,
  rows_rejected INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'committed' CHECK (status IN ('committed', 'rolled_back')),
  profile TEXT
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  full_name TEXT,
  normalized_full_name TEXT,
  designation TEXT,
  email TEXT,
  email_invalid INTEGER NOT NULL DEFAULT 0,
  branch_address TEXT,
  legacy_sl_no TEXT,
  source_sheet TEXT,
  updated_by TEXT,
  account_manager TEXT,
  quick_status TEXT,
  first_contacted_by TEXT,
  handled_by TEXT,
  contact_count INTEGER NOT NULL DEFAULT 0,
  booking_status TEXT NOT NULL DEFAULT 'not_booked'
    CHECK (booking_status IN ('not_booked', 'in_progress', 'follow_up_later', 'booked', 'lost')),
  last_contacted_at TEXT,
  import_batch_id INTEGER REFERENCES import_batches(id) ON DELETE SET NULL,
  edited_after_import INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_phones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  phone_digits TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  warning TEXT
);

CREATE TABLE IF NOT EXISTS interactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  occurred_at TEXT NOT NULL DEFAULT (datetime('now')),
  handled_by TEXT,
  outcome TEXT,
  summary TEXT,
  next_followup_at TEXT,
  import_batch_id INTEGER REFERENCES import_batches(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  note_type TEXT NOT NULL CHECK (note_type IN ('remark', 'caution', 'legacy_import')),
  body TEXT NOT NULL,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  import_batch_id INTEGER REFERENCES import_batches(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Maintain contact_count and last_contacted_at automatically
CREATE TRIGGER IF NOT EXISTS trg_interactions_after_insert
AFTER INSERT ON interactions
BEGIN
  UPDATE contacts
  SET
    contact_count = contact_count + 1,
    last_contacted_at = CASE
      WHEN last_contacted_at IS NULL OR NEW.occurred_at > last_contacted_at THEN NEW.occurred_at
      ELSE last_contacted_at
    END,
    updated_at = datetime('now')
  WHERE id = NEW.contact_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_interactions_after_delete
AFTER DELETE ON interactions
BEGIN
  UPDATE contacts
  SET
    contact_count = MAX(0, contact_count - 1),
    last_contacted_at = (
      SELECT MAX(occurred_at) FROM interactions WHERE contact_id = OLD.contact_id
    ),
    updated_at = datetime('now')
  WHERE id = OLD.contact_id;
END;

-- Indexes for search, directory filtering, and timelines
CREATE INDEX IF NOT EXISTS idx_contacts_company_id ON contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_contacts_account_manager ON contacts(account_manager);
CREATE INDEX IF NOT EXISTS idx_contacts_booking_status ON contacts(booking_status);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_source_sheet_sl ON contacts(source_sheet, legacy_sl_no);
CREATE INDEX IF NOT EXISTS idx_contacts_norm_name ON contacts(normalized_full_name);

CREATE INDEX IF NOT EXISTS idx_contact_phones_digits ON contact_phones(phone_digits);
CREATE INDEX IF NOT EXISTS idx_contact_phones_contact_id ON contact_phones(contact_id);

CREATE INDEX IF NOT EXISTS idx_interactions_contact_occurred ON interactions(contact_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_interactions_next_followup ON interactions(next_followup_at);

CREATE INDEX IF NOT EXISTS idx_contact_notes_contact_pinned ON contact_notes(contact_id, is_pinned DESC);
