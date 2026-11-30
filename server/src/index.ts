import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { config } from './config.js';
import { agentRouter } from './routes/agent.js';
import { allocationRouter } from './routes/allocation.js';
import { authRouter } from './routes/auth.js';
import { casesRouter } from './routes/cases.js';
import { messagesRouter } from './routes/messages.js';
import { usersRouter } from './routes/users.js';

const app = express();

app.use(helmet());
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

app.use((_req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

app.listen(config.port, () => {
  console.log(`RecoverIQ server listening on http://localhost:${config.port}`);
});
