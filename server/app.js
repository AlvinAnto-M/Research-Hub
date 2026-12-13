import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const text = (max) => z.string().trim().min(1).max(max);
const schemas = {
  'search-papers': z.object({ query: text(500).min(3) }),
  'summarize-paper': z.object({ paperId: text(300), title: text(2000) }),
  'generate-bookmark-report': z.object({ paperId: text(300) }),
  'generate-report-from-pdf': z.object({ pdfDataUri: z.string().max(14_000_000).regex(/^data:application\/pdf;base64,[A-Za-z0-9+/]+={0,2}$/).refine(value => {
    const buffer = Buffer.from(value.split(',')[1] || '', 'base64');
    return buffer.length <= 10 * 1024 * 1024 && buffer.subarray(0, 5).toString() === '%PDF-';
  }, 'Upload a valid PDF no larger than 10 MB.') }),
  'research-mentor-chat': z.object({ reportContext: text(100000), userQuery: text(8000), history: z.array(z.object({ role: z.enum(['user', 'model']), content: text(20000) })).max(100).optional() }),
};

export function createApp({ verifyToken, actions, distDir = fileURLToPath(new URL('../dist', import.meta.url)), limit = 30 }) {
  const app = express();
  if (process.env.VERCEL === '1') app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api', rateLimit({ windowMs: 60000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please try again shortly.' } }));
  app.use('/api', async (req, res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });
    try { req.user = await verifyToken(token); next(); }
    catch { res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' }); }
  });
  app.use('/api', express.json({ limit: '15mb' }));
  for (const [route, schema] of Object.entries(schemas)) {
    app.post(`/api/${route}`, async (req, res) => {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid input: ' + parsed.error.issues.map(i => i.message).join(' ') });
      const result = await actions[route](parsed.data);
      res.status(result.error ? 502 : 200).json(result);
    });
  }
  app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  app.use(express.static(distDir));
  app.get('/{*path}', (req, res, next) => {
    if (path.extname(req.path)) return res.status(404).end();
    res.sendFile(path.join(distDir, 'index.html'), error => error && next(error));
  });
  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Upload a PDF no larger than 10 MB.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request.' });
    console.error('Request failed:', error.message);
    res.status(500).json({ error: 'The server could not complete this request. Please try again.' });
  });
  return app;
}
