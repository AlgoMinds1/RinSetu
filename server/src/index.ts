import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { db } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import { agentRouter } from './routes/agent.js';
import { allocationRouter } from './routes/allocation.js';
import { analyticsRouter } from './routes/analytics.js';
import { auditRouter } from './routes/audit.js';
import { authRouter } from './routes/auth.js';
import { borrowerRouter } from './routes/borrower.js';
import { casesRouter } from './routes/cases.js';
import { disputesRouter } from './routes/disputes.js';
import { messagesRouter } from './routes/messages.js';
import { paymentsRouter } from './routes/payments.js';
import { promisesRouter } from './routes/promises.js';
import { rulesRouter } from './routes/rules.js';
import { usersRouter } from './routes/users.js';

// Auto-seed on fresh boot if database has no users (e.g. ephemeral deploy disk)
const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }).count;
if (userCount === 0) {
  seedDatabase();
}

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true, service: 'recoveriq-server' });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/cases', casesRouter);
app.use('/api/v1/allocation', allocationRouter);
app.use('/api/v1/agent', agentRouter);
app.use('/api/v1/messages', messagesRouter);
app.use('/api/v1/b', borrowerRouter);
app.use('/api/v1/payments', paymentsRouter);
app.use('/api/v1/promises', promisesRouter);
app.use('/api/v1/disputes', disputesRouter);
app.use('/api/v1/rules', rulesRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/audit', auditRouter);

// Serve built React SPA in single-origin production deployments (e.g. Render / Railway)
const clientDistCandidates = [
  path.resolve(process.cwd(), '../client/dist'),
  path.resolve(process.cwd(), 'client/dist'),
];
const clientDist = clientDistCandidates.find((p) => fs.existsSync(path.join(p, 'index.html')));

if (clientDist) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  void _next;
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
});

app.listen(config.port, () => {
  console.log(`RecoverIQ server listening on http://localhost:${config.port}`);
});
