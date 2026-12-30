import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';
const rootDir = isProduction ? path.resolve(process.cwd(), 'dist') : process.cwd();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, mode: 'static-html-css-js' });
});

app.use('/css', express.static(path.join(rootDir, 'css')));
app.use('/js', express.static(path.join(rootDir, 'js')));
app.use('/assets', express.static(path.join(rootDir, 'assets')));
app.use('/supabase', express.static(path.join(rootDir, 'supabase')));

app.get('/admin', (_req: Request, res: Response) => {
  res.sendFile(path.join(rootDir, 'admin.html'));
});

app.get('/admin.html', (_req: Request, res: Response) => {
  res.sendFile(path.join(rootDir, 'admin.html'));
});

app.get('/', (_req: Request, res: Response) => {
  res.sendFile(path.join(rootDir, 'index.html'));
});

app.get('*', (req: Request, res: Response) => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'Ruta API no encontrada.' });
    return;
  }
  res.sendFile(path.join(rootDir, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Appex Studio (HTML/CSS/JS) listening on http://localhost:${PORT}`);
});
