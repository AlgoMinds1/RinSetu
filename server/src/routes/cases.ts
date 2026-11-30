import crypto from 'node:crypto';
import { parse } from 'csv-parse/sync';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { db } from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { checkContactHours } from '../services/compliance.js';
import { computeBucket, scoringService } from '../services/scoring.js';
import { assertTransition, type CaseStatus } from '../services/stateMachine.js';
import { writeAuditLog } from '../utils/audit.js';
import { maskAccountId, maskPhone } from '../utils/masking.js';

export const casesRouter = Router();
casesRouter.use(requireAuth);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

const REQUIRED_CSV_COLUMNS = [
  'account_id',
  'borrower_name',
  'phone',
  'address',
  'pincode',
  'loan_type',
  'principal_amount',
  'overdue_amount',
  'days_overdue',
  'missed_emis',
] as const;

const csvRowSchema = z.object({
  account_id: z.string().min(3, 'account_id required'),
  borrower_name: z.string().min(2, 'borrower_name required'),
  phone: z.string().min(10, 'valid phone required'),
  address: z.string().min(3, 'address required'),
  pincode: z.string().regex(/^\d{6}$/, '6-digit pincode required'),
  loan_type: z.string().min(2, 'loan_type required'),
  principal_amount: z.coerce.number().positive('principal_amount must be > 0'),
  overdue_amount: z.coerce.number().positive('overdue_amount must be > 0'),
  days_overdue: z.coerce.number().int().min(1, 'days_overdue must be >= 1'),
  missed_emis: z.coerce.number().int().min(1, 'missed_emis must be >= 1'),
});

interface CaseListRow {
  id: string;
  account_id: string;
  borrower_id: string;
  borrower_name: string;
  borrower_phone: string;
  city: string;
  state: string;
  loan_type: string;
  principal_amount: number;
  overdue_amount: number;
  days_overdue: number;
  missed_emis: number;
  broken_promises_count: number;
  bucket: string;
  pincode: string;
  status: CaseStatus;
  risk_score: number | null;
  risk_reasons_json: string | null;
  channel: 'field' | 'digital' | null;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  is_default_flagged: number;
  created_at: string;
  updated_at: string;
}

const SORT_COLUMNS: Record<string, string> = {
  risk_score: 'c.risk_score',
  overdue_amount: 'c.overdue_amount',
  days_overdue: 'c.days_overdue',
  created_at: 'c.created_at',
  status: 'c.status',
  account_id: 'c.account_id',
};

casesRouter.get('/', (req, res) => {
  const user = req.user!;
  const page = Math.max(1, Number(req.query.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
  const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const bucket = typeof req.query.bucket === 'string' ? req.query.bucket : '';
  const risk = typeof req.query.risk === 'string' ? req.query.risk : '';
  const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
  const pincode = typeof req.query.pincode === 'string' ? req.query.pincode.trim() : '';

  const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'risk_score';
  const sortCol = SORT_COLUMNS[sortParam] || 'c.risk_score';
  const dir = req.query.dir === 'asc' ? 'ASC' : 'DESC';

  const where: string[] = [];
  const params: unknown[] = [];

  if (user.role === 'agent') {
    where.push('c.assigned_agent_id = ?');
    params.push(user.id);
  }
  if (status) {
    where.push('c.status = ?');
    params.push(status);
  }
  if (bucket) {
    where.push('c.bucket = ?');
    params.push(bucket);
  }
  if (channel) {
    where.push('c.channel = ?');
    params.push(channel);
  }
  if (pincode) {
    where.push('c.pincode = ?');
    params.push(pincode);
  }
  if (risk === 'high') {
    where.push('c.risk_score >= 70');
  } else if (risk === 'medium') {
    where.push('c.risk_score >= 40 AND c.risk_score < 70');
  } else if (risk === 'low') {
    where.push('c.risk_score < 40');
  }
  if (q) {
    where.push('(LOWER(c.account_id) LIKE ? OR LOWER(b.full_name) LIKE ? OR c.pincode LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const totalRow = db
    .prepare(
      `SELECT COUNT(*) AS count
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       ${whereSql}`
    )
    .get(...params) as { count: number };

  const rows = db
    .prepare(
      `SELECT c.*, b.full_name AS borrower_name, b.phone AS borrower_phone, b.city, b.state,
              u.name AS assigned_agent_name
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       ${whereSql}
       ORDER BY COALESCE(${sortCol}, -1) ${dir}, c.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize) as CaseListRow[];

  const maskAcc = user.role === 'executive';
  const data = rows.map((r) => ({
    ...r,
    account_id: maskAcc ? maskAccountId(r.account_id) : r.account_id,
    borrower_phone: maskPhone(r.borrower_phone),
    risk_reasons: r.risk_reasons_json ? (JSON.parse(r.risk_reasons_json) as string[]) : [],
  }));

  res.json({ data, page, pageSize, total: totalRow.count });
});

casesRouter.get('/:id', (req, res) => {
  const user = req.user!;
  const row = db
    .prepare(
      `SELECT c.*, b.full_name AS borrower_name, b.phone AS borrower_phone, b.address AS borrower_address,
              b.city, b.state, u.name AS assigned_agent_name,
              p.lat AS pin_lat, p.lng AS pin_lng
       FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       LEFT JOIN users u ON u.id = c.assigned_agent_id
       LEFT JOIN pincode_table p ON p.pincode = c.pincode
       WHERE c.id = ?`
    )
    .get(req.params.id) as
    | (CaseListRow & { borrower_address: string; pin_lat: number | null; pin_lng: number | null })
    | undefined;

  if (!row) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
    return;
  }

  if (user.role === 'agent' && row.assigned_agent_id !== user.id) {
    res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not assigned to this case' } });
    return;
  }

  const visits = db
    .prepare(
      `SELECT v.*, u.name AS agent_name FROM visits v
       LEFT JOIN users u ON u.id = v.agent_id
       WHERE v.case_id = ? ORDER BY v.checked_in_at DESC`
    )
    .all(row.id);

  const notes = db
    .prepare(
      `SELECT n.*, u.name AS agent_name FROM notes n
       LEFT JOIN users u ON u.id = n.agent_id
       WHERE n.case_id = ? ORDER BY n.created_at DESC`
    )
    .all(row.id);

  const verifications = db
    .prepare('SELECT id, note_id, token, otp_code, otp_verified, status, borrower_comment, expires_at, responded_at, created_at FROM verifications WHERE case_id = ? ORDER BY created_at DESC')
    .all(row.id);

  const promises = db
    .prepare('SELECT * FROM promises WHERE case_id = ? ORDER BY created_at DESC')
    .all(row.id);

  const payments = db
    .prepare('SELECT * FROM payments WHERE case_id = ? ORDER BY created_at DESC')
    .all(row.id);

  const disputes = db
    .prepare('SELECT * FROM disputes WHERE case_id = ? ORDER BY created_at DESC')
    .all(row.id);

  const messages = db
    .prepare('SELECT * FROM messages_simulated WHERE case_id = ? ORDER BY created_at DESC')
    .all(row.id);

  const audit = db
    .prepare('SELECT * FROM audit_log WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC LIMIT 30')
    .all('case', row.id);

  const maskAcc = user.role === 'executive';
  const shouldMaskPhone = user.role === 'agent' || user.role === 'executive';

  res.json({
    case: {
      ...row,
      account_id: maskAcc ? maskAccountId(row.account_id) : row.account_id,
      borrower_phone: shouldMaskPhone ? maskPhone(row.borrower_phone) : row.borrower_phone,
      risk_reasons: row.risk_reasons_json ? (JSON.parse(row.risk_reasons_json) as string[]) : [],
    },
    visits,
    notes,
    verifications,
    promises,
    payments,
    disputes,
    messages,
    audit,
  });
});

async function scoreSingleCase(caseId: string, actor: { id: string; name: string; role: string }) {
  const row = db
    .prepare(
      `SELECT c.*, b.phone AS borrower_phone FROM cases c
       JOIN borrowers b ON b.id = c.borrower_id
       WHERE c.id = ?`
    )
    .get(caseId) as (CaseListRow & { borrower_phone: string }) | undefined;

  if (!row) return null;

  const result = await scoringService.scoreCase({
    daysOverdue: row.days_overdue,
    overdueAmount: row.overdue_amount,
    missedEmis: row.missed_emis,
    brokenPromisesCount: row.broken_promises_count,
  });

  const nextStatus: CaseStatus = row.status === 'new' ? 'scored' : row.status;
  if (row.status === 'new') {
    assertTransition('new', 'scored');
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE cases
     SET status = ?, risk_score = ?, risk_reasons_json = ?, channel = ?, bucket = ?, is_default_flagged = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    nextStatus,
    result.score,
    JSON.stringify(result.reasons),
    result.channel,
    result.bucket,
    result.isDefaultFlagged ? 1 : 0,
    now,
    caseId
  );

  // If low risk -> digital track: create simulated reminder respecting contact hours
  if (result.channel === 'digital') {
    const compliance = checkContactHours(actor, caseId, 'message');
    db.prepare(
      `INSERT INTO messages_simulated (id, case_id, channel, recipient_masked, body, status, created_at)
       VALUES (?, ?, 'whatsapp', ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      caseId,
      maskPhone(row.borrower_phone),
      `Reminder (simulated): Loan ${row.account_id} has ₹${Math.round(row.overdue_amount).toLocaleString('en-IN')} overdue.`,
      compliance.allowed ? 'sent' : 'blocked_quiet_hours',
      now
    );
  }

  writeAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: 'CASE_SCORED',
    entityType: 'case',
    entityId: caseId,
    before: { status: row.status, risk_score: row.risk_score, channel: row.channel },
    after: { status: nextStatus, risk_score: result.score, channel: result.channel, reasons: result.reasons },
  });

  return result;
}

casesRouter.post('/:id/score', requireRole('l1_manager', 'l2_manager'), async (req, res) => {
  try {
    const result = await scoreSingleCase(String(req.params.id), req.user!);
    if (!result) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Case not found' } });
      return;
    }
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ error: { code: 'SCORE_ERROR', message: err instanceof Error ? err.message : 'Unable to score case' } });
  }
});

casesRouter.post('/score-pending', requireRole('l1_manager', 'l2_manager'), async (req, res) => {
  const pending = db.prepare("SELECT id FROM cases WHERE status = 'new'").all() as Array<{ id: string }>;
  let scoredCount = 0;
  for (const item of pending) {
    await scoreSingleCase(item.id, req.user!);
    scoredCount++;
  }
  res.json({ ok: true, scoredCount });
});

function parseCsvPayload(req: { file?: Express.Multer.File; body?: { csvText?: string } }) {
  const rawText = req.file ? req.file.buffer.toString('utf8') : req.body?.csvText || '';
  if (!rawText.trim()) {
    throw new Error('CSV file or text is empty');
  }

  const records = parse(rawText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Array<Record<string, string>>;

  if (records.length > 500) {
    throw new Error('CSV upload exceeds maximum limit of 500 rows per batch');
  }

  const headers = records.length > 0 ? Object.keys(records[0]) : [];
  const missingColumns = REQUIRED_CSV_COLUMNS.filter((col) => !headers.includes(col));

  const existingAccounts = new Set(
    (db.prepare('SELECT account_id FROM cases').all() as Array<{ account_id: string }>).map((r) =>
      r.account_id.toUpperCase()
    )
  );
  const seenInFile = new Set<string>();

  const validRows: Array<z.infer<typeof csvRowSchema>> = [];
  const errors: Array<{ row: number; account_id: string; reason: string }> = [];

  records.forEach((rec, index) => {
    const rowNum = index + 2; // 1-indexed + header
    const parsed = csvRowSchema.safeParse(rec);
    if (!parsed.success) {
      errors.push({
        row: rowNum,
        account_id: rec.account_id || '—',
        reason: parsed.error.issues.map((i) => i.message).join('; '),
      });
      return;
    }
    const accUpper = parsed.data.account_id.toUpperCase();
    if (existingAccounts.has(accUpper)) {
      errors.push({ row: rowNum, account_id: parsed.data.account_id, reason: 'Duplicate account_id already in system' });
      return;
    }
    if (seenInFile.has(accUpper)) {
      errors.push({ row: rowNum, account_id: parsed.data.account_id, reason: 'Duplicate account_id within CSV' });
      return;
    }
    seenInFile.add(accUpper);
    validRows.push(parsed.data);
  });

  return {
    totalRows: records.length,
    headers,
    missingColumns,
    previewRows: records.slice(0, 10),
    validCount: validRows.length,
    errorCount: errors.length,
    errors,
    validRows,
  };
}

casesRouter.post('/upload/preview', requireRole('l1_manager'), upload.single('file'), (req, res) => {
  try {
    const report = parseCsvPayload(req);
    res.json({
      totalRows: report.totalRows,
      headers: report.headers,
      missingColumns: report.missingColumns,
      previewRows: report.previewRows,
      validCount: report.validCount,
      errorCount: report.errorCount,
      errors: report.errors,
    });
  } catch (err) {
    res.status(400).json({ error: { code: 'CSV_PARSE_ERROR', message: err instanceof Error ? err.message : 'Invalid CSV' } });
  }
});

casesRouter.post('/upload/confirm', requireRole('l1_manager'), upload.single('file'), (req, res) => {
  try {
    const report = parseCsvPayload(req);
    if (report.missingColumns.length > 0) {
      res.status(400).json({
        error: { code: 'MISSING_COLUMNS', message: `Missing columns: ${report.missingColumns.join(', ')}` },
      });
      return;
    }
    if (report.validRows.length === 0) {
      res.status(400).json({ error: { code: 'NO_VALID_ROWS', message: 'No valid rows to import' } });
      return;
    }

    const now = new Date().toISOString();
    const actor = req.user!;

    const insertBorrower = db.prepare(
      `INSERT INTO borrowers (id, full_name, phone, address, pincode, city, state, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertCase = db.prepare(
      `INSERT INTO cases (id, account_id, borrower_id, loan_type, principal_amount, overdue_amount, days_overdue, missed_emis, broken_promises_count, bucket, pincode, status, is_default_flagged, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'new', 0, ?, ?)`
    );
    const findPin = db.prepare('SELECT city, state FROM pincode_table WHERE pincode = ?');

    const createdIds: string[] = [];

    db.transaction(() => {
      for (const row of report.validRows) {
        const pinMeta = findPin.get(row.pincode) as { city: string; state: string } | undefined;
        const borrowerId = crypto.randomUUID();
        const caseId = crypto.randomUUID();

        insertBorrower.run(
          borrowerId,
          row.borrower_name.trim(),
          row.phone.trim(),
          row.address.trim(),
          row.pincode,
          pinMeta?.city || 'Mumbai',
          pinMeta?.state || 'Maharashtra',
          now
        );

        insertCase.run(
          caseId,
          row.account_id.trim(),
          borrowerId,
          row.loan_type.trim(),
          row.principal_amount,
          row.overdue_amount,
          row.days_overdue,
          row.missed_emis,
          computeBucket(row.days_overdue),
          row.pincode,
          now,
          now
        );
        createdIds.push(caseId);
      }

      writeAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: 'CSV_IMPORT_CONFIRMED',
        entityType: 'system',
        entityId: 'csv_upload',
        after: { importedCount: createdIds.length, rejectedCount: report.errorCount },
      });
    })();

    res.status(201).json({
      ok: true,
      importedCount: createdIds.length,
      rejectedCount: report.errorCount,
      caseIds: createdIds,
    });
  } catch (err) {
    res.status(400).json({ error: { code: 'IMPORT_ERROR', message: err instanceof Error ? err.message : 'Import failed' } });
  }
});
