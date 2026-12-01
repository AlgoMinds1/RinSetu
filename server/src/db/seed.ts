import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './index.js';
import { initSchema } from './schema.js';
import { maskPhone } from '../utils/masking.js';

const PINCODES = [
  { pincode: '400001', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 18.9388, lng: 72.8354 },
  { pincode: '400004', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 18.9548, lng: 72.8152 },
  { pincode: '400012', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 19.0005, lng: 72.8427 },
  { pincode: '400014', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 19.0178, lng: 72.8478 },
  { pincode: '400022', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 19.0434, lng: 72.8634 },
  { pincode: '400028', city: 'Mumbai', district: 'Mumbai City', state: 'Maharashtra', lat: 19.0213, lng: 72.8424 },
  { pincode: '400050', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.0596, lng: 72.8295 },
  { pincode: '400053', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1297, lng: 72.8312 },
  { pincode: '400058', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1197, lng: 72.8464 },
  { pincode: '400064', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1864, lng: 72.8342 },
  { pincode: '400067', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.2094, lng: 72.8364 },
  { pincode: '400072', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1136, lng: 72.8856 },
  { pincode: '400076', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1176, lng: 72.9060 },
  { pincode: '400080', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.1726, lng: 72.9565 },
  { pincode: '400086', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.0860, lng: 72.9090 },
  { pincode: '400092', city: 'Mumbai', district: 'Mumbai Suburban', state: 'Maharashtra', lat: 19.2307, lng: 72.8567 },
  { pincode: '400601', city: 'Thane', district: 'Thane', state: 'Maharashtra', lat: 19.1972, lng: 72.9722 },
  { pincode: '400602', city: 'Thane', district: 'Thane', state: 'Maharashtra', lat: 19.1860, lng: 72.9634 },
  { pincode: '400604', city: 'Thane', district: 'Thane', state: 'Maharashtra', lat: 19.1943, lng: 72.9482 },
  { pincode: '400607', city: 'Thane', district: 'Thane', state: 'Maharashtra', lat: 19.2345, lng: 72.9781 },
  { pincode: '400610', city: 'Thane', district: 'Thane', state: 'Maharashtra', lat: 19.2614, lng: 72.9675 },
  { pincode: '400703', city: 'Navi Mumbai', district: 'Thane', state: 'Maharashtra', lat: 19.0771, lng: 72.9986 },
  { pincode: '400705', city: 'Navi Mumbai', district: 'Thane', state: 'Maharashtra', lat: 19.0607, lng: 73.0169 },
  { pincode: '400706', city: 'Navi Mumbai', district: 'Thane', state: 'Maharashtra', lat: 19.0330, lng: 73.0297 },
  { pincode: '421201', city: 'Dombivli', district: 'Thane', state: 'Maharashtra', lat: 19.2183, lng: 73.0867 },
  { pincode: '421301', city: 'Kalyan', district: 'Thane', state: 'Maharashtra', lat: 19.2403, lng: 73.1305 },
  { pincode: '410206', city: 'Panvel', district: 'Raigad', state: 'Maharashtra', lat: 18.9894, lng: 73.1175 },
  { pincode: '410210', city: 'Kharghar', district: 'Raigad', state: 'Maharashtra', lat: 19.0473, lng: 73.0699 },
  { pincode: '402201', city: 'Alibag', district: 'Raigad', state: 'Maharashtra', lat: 18.6414, lng: 72.8722 },
  { pincode: '402107', city: 'Pen', district: 'Raigad', state: 'Maharashtra', lat: 18.7376, lng: 73.0962 },
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Rohan', 'Siddharth', 'Karan', 'Vikram', 'Nikhil',
  'Priya', 'Ananya', 'Sneha', 'Pooja', 'Neha', 'Kavita', 'Meera', 'Sunita',
  'Rajesh', 'Suresh', 'Mahesh', 'Deepak', 'Prakash', 'Ganesh', 'Amol', 'Tushar',
];

const LAST_NAMES = [
  'Sharma', 'Patil', 'Deshmukh', 'Kulkarni', 'Joshi', 'Nair', 'Gupta', 'Verma',
  'Sawant', 'Pawar', 'Shinde', 'More', 'Rao', 'Iyer', 'Shetty', 'Chavan',
];

const LOAN_TYPES = ['Personal Loan', 'Two-Wheeler Loan', 'MSME Working Capital', 'Consumer Durable', 'Home Equity'];

const STATUS_DISTRIBUTION: Array<{ status: string; count: number }> = [
  { status: 'new', count: 8 },
  { status: 'scored', count: 14 },
  { status: 'assigned', count: 24 },
  { status: 'visited', count: 12 },
  { status: 'noted', count: 10 },
  { status: 'verified', count: 12 },
  { status: 'unconfirmed', count: 6 },
  { status: 'paused', count: 6 },
  { status: 'promised', count: 12 },
  { status: 'paid', count: 10 },
  { status: 'escalated', count: 4 },
  { status: 'closed', count: 2 },
];

function computeBucket(daysOverdue: number): string {
  if (daysOverdue <= 30) return '1-30';
  if (daysOverdue <= 60) return '31-60';
  if (daysOverdue <= 90) return '61-90';
  return '90+';
}

export function seedDatabase() {
  const passwordHash = bcrypt.hashSync('Password123!', 10);
  const now = new Date().toISOString();

  db.transaction(() => {
    // Reset schema cleanly so seed always matches latest schema.ts
    db.exec(`
      DROP TABLE IF EXISTS audit_log;
      DROP TABLE IF EXISTS messages_simulated;
      DROP TABLE IF EXISTS disputes;
      DROP TABLE IF EXISTS receipts;
      DROP TABLE IF EXISTS payments;
      DROP TABLE IF EXISTS promises;
      DROP TABLE IF EXISTS verifications;
      DROP TABLE IF EXISTS notes;
      DROP TABLE IF EXISTS visits;
      DROP TABLE IF EXISTS assignments;
      DROP TABLE IF EXISTS cases;
      DROP TABLE IF EXISTS borrowers;
      DROP TABLE IF EXISTS rules_config;
      DROP TABLE IF EXISTS pincode_table;
      DROP TABLE IF EXISTS users;
    `);
    initSchema(db);

    // 1. Pincodes
    const insertPin = db.prepare(
      'INSERT INTO pincode_table (pincode, city, district, state, lat, lng) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const p of PINCODES) {
      insertPin.run(p.pincode, p.city, p.district, p.state, p.lat, p.lng);
    }

    // 2. Users: 1 L1, 2 L2, 6 Agents, 1 Executive, 1 Pending
    const users = [
      { id: 'usr-l1-1', name: 'Anjali Deshmukh', email: 'l1@recoveriq.in', phone: '9820110001', role: 'l1_manager', status: 'active', pin: '400001' },
      { id: 'usr-l2-1', name: 'Rohan Kulkarni', email: 'l2@recoveriq.in', phone: '9820110002', role: 'l2_manager', status: 'active', pin: '400050' },
      { id: 'usr-l2-2', name: 'Meera Nair', email: 'l2.thane@recoveriq.in', phone: '9820110003', role: 'l2_manager', status: 'active', pin: '400601' },
      { id: 'usr-exec-1', name: 'Vikramaditya Rao', email: 'exec@recoveriq.in', phone: '9820110004', role: 'executive', status: 'active', pin: '400001' },
      { id: 'usr-ag-1', name: 'Suresh Patil', email: 'agent1@recoveriq.in', phone: '9820220001', role: 'agent', status: 'active', pin: '400050' },
      { id: 'usr-ag-2', name: 'Priya Sawant', email: 'agent2@recoveriq.in', phone: '9820220002', role: 'agent', status: 'active', pin: '400014' },
      { id: 'usr-ag-3', name: 'Ganesh Shinde', email: 'agent3@recoveriq.in', phone: '9820220003', role: 'agent', status: 'active', pin: '400601' },
      { id: 'usr-ag-4', name: 'Kavita More', email: 'agent4@recoveriq.in', phone: '9820220004', role: 'agent', status: 'active', pin: '400703' },
      { id: 'usr-ag-5', name: 'Amol Pawar', email: 'agent5@recoveriq.in', phone: '9820220005', role: 'agent', status: 'active', pin: '421201' },
      { id: 'usr-ag-6', name: 'Neha Joshi', email: 'agent6@recoveriq.in', phone: '9820220006', role: 'agent', status: 'active', pin: '410206' },
      { id: 'usr-pend-1', name: 'Tushar Verma', email: 'pending@recoveriq.in', phone: '9820330001', role: 'pending', status: 'pending', pin: '400053' },
    ];

    const insertUser = db.prepare(
      `INSERT INTO users (id, name, email, phone, password_hash, role, status, home_pincode, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const u of users) {
      insertUser.run(u.id, u.name, u.email, u.phone, passwordHash, u.role, u.status, u.pin, now, now);
    }

    // 3. Rules config v1
    db.prepare(
      `INSERT INTO rules_config (id, version, weight_days_overdue, weight_overdue_amount, weight_missed_emis, weight_broken_promises, field_threshold, default_missed_emis_threshold, contact_start_hour, contact_end_hour, updated_by, created_at)
       VALUES (?, 1, 0.35, 0.25, 0.25, 0.15, 55, 3, 8, 19, 'usr-l1-1', ?)`
    ).run('rules-v1', now);

    // 4. 120 realistic cases
    const agents = users.filter((u) => u.role === 'agent');
    const insertBorrower = db.prepare(
      `INSERT INTO borrowers (id, full_name, phone, address, pincode, city, state, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertCase = db.prepare(
      `INSERT INTO cases (id, account_id, borrower_id, loan_type, principal_amount, overdue_amount, days_overdue, missed_emis, broken_promises_count, bucket, pincode, status, risk_score, risk_reasons_json, channel, assigned_agent_id, is_default_flagged, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const statusQueue: string[] = [];
    for (const item of STATUS_DISTRIBUTION) {
      for (let i = 0; i < item.count; i++) statusQueue.push(item.status);
    }

    for (let idx = 0; idx < statusQueue.length; idx++) {
      const status = statusQueue[idx];
      const pinObj = PINCODES[idx % PINCODES.length];
      const firstName = FIRST_NAMES[idx % FIRST_NAMES.length];
      const lastName = LAST_NAMES[(idx * 3) % LAST_NAMES.length];
      const borrowerId = `bor-${String(idx + 1).padStart(3, '0')}`;
      const caseId = `case-${String(idx + 1).padStart(3, '0')}`;
      const accountId = `LN${20260001 + idx}`;
      const phone = `98${String(10000000 + idx * 7919).slice(0, 8)}`;

      insertBorrower.run(
        borrowerId,
        `${firstName} ${lastName}`,
        phone,
        `Flat ${(idx % 12) + 101}, Sector ${(idx % 8) + 1}, ${pinObj.city}`,
        pinObj.pincode,
        pinObj.city,
        pinObj.state,
        now
      );

      const daysOverdue = 12 + ((idx * 17) % 135);
      const missedEmis = Math.max(1, Math.floor(daysOverdue / 28));
      const brokenPromises = idx % 5 === 0 ? 1 : idx % 11 === 0 ? 2 : 0;
      const principalAmount = 50000 + ((idx * 25000) % 450000);
      const overdueAmount = 4500 + ((idx * 3700) % 85000);
      const bucket = computeBucket(daysOverdue);

      const isScored = status !== 'new';
      const rawScore = Math.min(
        98,
        Math.max(
          15,
          Math.round(
            (Math.min(daysOverdue, 120) / 120) * 35 +
              (Math.min(overdueAmount, 100000) / 100000) * 25 +
              (Math.min(missedEmis, 5) / 5) * 25 +
              (Math.min(brokenPromises, 3) / 3) * 15
          )
        )
      );
      const riskReasons: string[] = [];
      if (daysOverdue >= 60) riskReasons.push(`${daysOverdue} days overdue`);
      if (overdueAmount >= 25000) riskReasons.push(`High overdue ₹${overdueAmount.toLocaleString('en-IN')}`);
      if (missedEmis >= 3) riskReasons.push(`${missedEmis} missed EMIs`);
      if (brokenPromises > 0) riskReasons.push(`${brokenPromises} broken promise(s)`);
      if (riskReasons.length === 0) riskReasons.push(`${daysOverdue} days overdue (${bucket} bucket)`);

      const channel = isScored ? (rawScore >= 55 ? 'field' : 'digital') : null;
      const needsAgent = !['new', 'scored'].includes(status);
      const assignedAgent = needsAgent ? agents[idx % agents.length] : null;
      const createdAt = new Date(Date.now() - ((idx % 20) + 1) * 86400_000).toISOString();

      insertCase.run(
        caseId,
        accountId,
        borrowerId,
        LOAN_TYPES[idx % LOAN_TYPES.length],
        principalAmount,
        overdueAmount,
        daysOverdue,
        missedEmis,
        brokenPromises,
        bucket,
        pinObj.pincode,
        status,
        isScored ? rawScore : null,
        isScored ? JSON.stringify(riskReasons) : null,
        channel,
        assignedAgent ? assignedAgent.id : null,
        missedEmis >= 3 ? 1 : 0,
        createdAt,
        now
      );

      if (assignedAgent) {
        db.prepare(
          `INSERT INTO assignments (id, case_id, agent_id, assigned_by, reason, active, created_at)
           VALUES (?, ?, ?, 'usr-l2-1', 'Seeded PIN-matched allocation', 1, ?)`
        ).run(crypto.randomUUID(), caseId, assignedAgent.id, createdAt);
      }

      // Add visits, notes, verifications, promises, payments, disputes for downstream statuses
      if (['visited', 'noted', 'verified', 'unconfirmed', 'paused', 'promised', 'paid', 'escalated', 'closed'].includes(status) && assignedAgent) {
        const visitId = `vis-${idx + 1}`;
        db.prepare(
          `INSERT INTO visits (id, case_id, agent_id, lat, lng, checked_in_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(visitId, caseId, assignedAgent.id, pinObj.lat + (idx % 5) * 0.002, pinObj.lng + (idx % 4) * 0.002, now);

        if (['noted', 'verified', 'unconfirmed', 'paused', 'promised', 'paid', 'escalated', 'closed'].includes(status)) {
          const noteId = `note-${idx + 1}`;
          const outcome = status === 'paid' ? 'paid_cash' : 'met';
          const promiseDate = status === 'promised' ? new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10) : null;
          const isConfirmed = status === 'verified' || status === 'paid' ? 1 : 0;
          db.prepare(
            `INSERT INTO notes (id, case_id, visit_id, agent_id, note_text, outcome, promise_date, confirmed_for_learning, eligible_for_learning, eligible_for_sentiment, eligible_for_ranking, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            noteId,
            caseId,
            visitId,
            assignedAgent.id,
            `Met borrower ${firstName} ${lastName} at residence. Discussed overdue EMI of ₹${overdueAmount.toLocaleString('en-IN')}.`,
            outcome,
            promiseDate,
            isConfirmed,
            isConfirmed,
            isConfirmed,
            isConfirmed,
            now
          );

          if (status === 'noted') {
            const demoToken = idx === 58 ? 'demo-verify-1' : idx === 59 ? 'demo-verify-2' : `tok-${idx + 1}`;
            const demoOtp = idx === 58 ? '123456' : idx === 59 ? '654321' : '482910';
            db.prepare(
              `INSERT INTO verifications (id, case_id, note_id, token, otp_code, otp_verified, attempts, status, expires_at, created_at)
               VALUES (?, ?, ?, ?, ?, 0, 0, 'pending', ?, ?)`
            ).run(`ver-${idx + 1}`, caseId, noteId, demoToken, demoOtp, new Date(Date.now() + 48 * 3600_000).toISOString(), now);

            db.prepare(
              `INSERT INTO messages_simulated (id, case_id, channel, type, recipient_masked, body, verification_token, otp_code, status, created_at)
               VALUES (?, ?, 'sms', 'verification', ?, ?, ?, ?, 'sent', ?)`
            ).run(
              `msg-ver-${idx + 1}`,
              caseId,
              maskPhone(phone),
              `Verify visit note for ${accountId}: open /b/${demoToken} and enter OTP ${demoOtp}.`,
              demoToken,
              demoOtp,
              now
            );
          }

          if (['verified', 'unconfirmed', 'paused'].includes(status)) {
            const verId = `ver-${idx + 1}`;
            const verStatus = status === 'verified' ? 'confirmed' : status === 'unconfirmed' ? 'unconfirmed' : 'corrected';
            db.prepare(
              `INSERT INTO verifications (id, case_id, note_id, token, otp_code, otp_verified, status, borrower_comment, expires_at, responded_at, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
              verId,
              caseId,
              noteId,
              `demo-token-${idx + 1}`,
              '482910',
              status === 'verified' || status === 'paused' ? 1 : 0,
              verStatus,
              status === 'paused' ? 'I promised ₹5,000 next Friday, not the full amount.' : null,
              new Date(Date.now() + 48 * 3600_000).toISOString(),
              status !== 'unconfirmed' ? now : null,
              now
            );

            if (status === 'paused') {
              db.prepare(
                `INSERT INTO disputes (id, case_id, verification_id, mismatch_type, reason, borrower_statement, status, created_at)
                 VALUES (?, ?, ?, 'corrected', 'corrected', 'I promised ₹5,000 next Friday, not the full amount.', 'open', ?)`
              ).run(`disp-${idx + 1}`, caseId, verId, now);
            }
          }
        }
      }

      if (status === 'promised' && assignedAgent) {
        db.prepare(
          `INSERT INTO promises (id, case_id, agent_id, promised_amount, due_date, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          `prom-${idx + 1}`,
          caseId,
          assignedAgent.id,
          Math.round(overdueAmount * 0.5),
          new Date(Date.now() + ((idx % 4) - 1) * 86400_000).toISOString().slice(0, 10),
          idx % 3 === 0 ? 'broken' : 'due',
          now,
          now
        );
      }

      if (status === 'paid') {
        const payId = `pay-${idx + 1}`;
        const receiptNo = `RCP-${10000 + idx}`;
        db.prepare(
          `INSERT INTO payments (id, case_id, idempotency_key, amount, method, status, receipt_no, confirmed_at, created_at)
           VALUES (?, ?, ?, ?, 'link', 'paid', ?, ?, ?)`
        ).run(payId, caseId, `seed-idem-${idx + 1}`, overdueAmount, receiptNo, now, now);

        db.prepare(
          `INSERT INTO receipts (id, payment_id, case_id, receipt_no, amount, masked_account, issued_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(`rcp-${idx + 1}`, payId, caseId, receiptNo, overdueAmount, `LN****${accountId.slice(-4)}`, now);
      }

      if (channel === 'digital') {
        db.prepare(
          `INSERT INTO messages_simulated (id, case_id, channel, recipient_masked, body, status, created_at)
           VALUES (?, ?, 'whatsapp', ?, ?, 'sent', ?)`
        ).run(
          `msg-${idx + 1}`,
          caseId,
          maskPhone(phone),
          `Reminder: Your loan ${accountId} has ₹${overdueAmount.toLocaleString('en-IN')} overdue. Pay securely via RecoverIQ link.`,
          now
        );
      }
    }

    db.prepare(
      `INSERT INTO audit_log (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, after_json, created_at)
       VALUES (?, 'usr-l1-1', 'Anjali Deshmukh', 'l1_manager', 'SEED_DATABASE', 'system', 'seed', ?, ?)`
    ).run(crypto.randomUUID(), JSON.stringify({ cases: statusQueue.length, pincodes: PINCODES.length }), now);
  })();

  console.log('Seeded RecoverIQ database successfully.');
  console.log('Demo staff accounts (password: Password123!):');
  console.log('  L1 Manager : l1@recoveriq.in');
  console.log('  L2 Manager : l2@recoveriq.in');
  console.log('  Agent 1    : agent1@recoveriq.in');
  console.log('  Executive  : exec@recoveriq.in');
  console.log('  Pending    : pending@recoveriq.in');
  console.log('Demo borrower verification links:');
  console.log('  /b/demo-verify-1 (OTP: 123456)');
  console.log('  /b/demo-verify-2 (OTP: 654321)');
}

const isDirectRun = process.argv[1]?.replace(/\\/g, '/').endsWith('/seed.ts') || process.argv[1]?.replace(/\\/g, '/').endsWith('/seed.js');
if (isDirectRun) {
  seedDatabase();
}
