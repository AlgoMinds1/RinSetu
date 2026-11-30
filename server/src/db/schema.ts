import type Database from 'better-sqlite3';

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('agent','l2_manager','l1_manager','executive','pending')),
      status TEXT NOT NULL CHECK(status IN ('pending','active','rejected','inactive')),
      home_pincode TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pincode_table (
      pincode TEXT PRIMARY KEY,
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS borrowers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      pincode TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL UNIQUE,
      borrower_id TEXT NOT NULL REFERENCES borrowers(id),
      loan_type TEXT NOT NULL,
      principal_amount REAL NOT NULL,
      overdue_amount REAL NOT NULL,
      days_overdue INTEGER NOT NULL,
      missed_emis INTEGER NOT NULL,
      broken_promises_count INTEGER NOT NULL DEFAULT 0,
      bucket TEXT NOT NULL,
      pincode TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('new','scored','assigned','visited','noted','verified','unconfirmed','paused','promised','paid','escalated','closed')),
      risk_score INTEGER,
      risk_reasons_json TEXT,
      channel TEXT CHECK(channel IN ('field','digital')),
      assigned_agent_id TEXT REFERENCES users(id),
      is_default_flagged INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      agent_id TEXT NOT NULL REFERENCES users(id),
      assigned_by TEXT NOT NULL REFERENCES users(id),
      reason TEXT,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      agent_id TEXT NOT NULL REFERENCES users(id),
      lat REAL,
      lng REAL,
      checked_in_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      visit_id TEXT REFERENCES visits(id),
      agent_id TEXT NOT NULL REFERENCES users(id),
      note_text TEXT NOT NULL,
      outcome TEXT NOT NULL CHECK(outcome IN ('met','not_home','refused','paid_cash')),
      promise_date TEXT,
      ai_reason TEXT,
      ai_promise_date TEXT,
      ai_sentiment TEXT,
      confirmed_for_learning INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verifications (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      note_id TEXT NOT NULL REFERENCES notes(id),
      token TEXT NOT NULL UNIQUE,
      otp_code TEXT NOT NULL,
      otp_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('pending','confirmed','corrected','denied','paid_cash','unconfirmed')),
      borrower_comment TEXT,
      expires_at TEXT NOT NULL,
      responded_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promises (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      agent_id TEXT REFERENCES users(id),
      promised_amount REAL NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('due','kept','broken')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      idempotency_key TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL,
      method TEXT NOT NULL CHECK(method IN ('link','cash','upi')),
      status TEXT NOT NULL CHECK(status IN ('pending','paid','failed')),
      receipt_no TEXT,
      confirmed_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS disputes (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      verification_id TEXT REFERENCES verifications(id),
      reason TEXT NOT NULL,
      borrower_statement TEXT,
      status TEXT NOT NULL CHECK(status IN ('open','resolved_restored','resolved_closed')),
      resolved_by TEXT REFERENCES users(id),
      resolution_note TEXT,
      created_at TEXT NOT NULL,
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS messages_simulated (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL REFERENCES cases(id),
      channel TEXT NOT NULL CHECK(channel IN ('sms','whatsapp','email')),
      recipient_masked TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('sent','blocked_quiet_hours')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rules_config (
      id TEXT PRIMARY KEY,
      version INTEGER NOT NULL,
      weight_days_overdue REAL NOT NULL,
      weight_overdue_amount REAL NOT NULL,
      weight_missed_emis REAL NOT NULL,
      weight_broken_promises REAL NOT NULL,
      field_threshold INTEGER NOT NULL,
      default_missed_emis_threshold INTEGER NOT NULL,
      contact_start_hour INTEGER NOT NULL,
      contact_end_hour INTEGER NOT NULL,
      updated_by TEXT REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_name TEXT,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
    CREATE INDEX IF NOT EXISTS idx_cases_pincode ON cases(pincode);
    CREATE INDEX IF NOT EXISTS idx_cases_agent ON cases(assigned_agent_id);
    CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_verifications_token ON verifications(token);
  `);
}
