import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';

const app = express();
const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';
const rootDir = isProduction ? path.resolve(process.cwd(), 'dist') : process.cwd();

app.disable('x-powered-by');
app.set('trust proxy', 1);

const allowedOrigins = new Set<string>();
if (process.env['APP_URL']) {
  try {
    allowedOrigins.add(new URL(process.env['APP_URL']).origin);
  } catch {
    // Ignore malformed APP_URL
  }
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function makeRateLimiter(windowMs: number, maxRequests: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${windowMs}:${maxRequests}`;
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 1, resetAt: now + windowMs };
      rateBuckets.set(key, bucket);
      if (rateBuckets.size > 5000) {
        for (const [k, v] of rateBuckets) {
          if (now >= v.resetAt) rateBuckets.delete(k);
        }
      }
    } else {
      bucket.count += 1;
    }

    res.setHeader('RateLimit-Limit', String(maxRequests));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, maxRequests - bucket.count)));

    if (bucket.count > maxRequests) {
      res.status(429).json({ error: 'Demasiadas peticiones. Espera un momento e inténtalo de nuevo.' });
      return;
    }
    next();
  };
}

// Security headers applied to all responses
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      'upgrade-insecure-requests',
    ].join('; ')
  );

  if (isProduction || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Enforce HTTPS redirect strictly in production behind a reverse proxy
  if (isProduction && req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
    const host = req.headers.host || '';
    if (host) {
      res.redirect(301, `https://${host}${req.originalUrl}`);
      return;
    }
  }

  next();
});

// Restricted CORS for API routes (never wildcard)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const hostOrigin = req.headers.host ? `${req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http'}://${req.headers.host}` : '';
  if (origin && (origin === hostOrigin || allowedOrigins.has(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Block private files, dotfiles, source files, and database schemas
const blockedPrefixRegex = /^\/(\.|supabase|src|node_modules|server\.ts|vite\.config|tsconfig|package\.json|bun\.lock|firebase-applet-config|netlify\.toml|metadata\.json)/i;
app.use((req: Request, res: Response, next: NextFunction) => {
  let decodedPath = req.path;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    res.status(400).end();
    return;
  }
  if (decodedPath.includes('..') || blockedPrefixRegex.test(decodedPath)) {
    res.status(404).send('No encontrado');
    return;
  }
  next();
});

app.use('/api', makeRateLimiter(60_000, 30));
app.use(makeRateLimiter(60_000, 180));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.use('/css', express.static(path.join(rootDir, 'css'), { dotfiles: 'ignore' }));
app.use('/js', express.static(path.join(rootDir, 'js'), { dotfiles: 'ignore' }));
app.use('/assets', express.static(path.join(rootDir, 'assets'), { dotfiles: 'ignore' }));

app.get(['/admin', '/admin.html'], (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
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
  console.log(`Appex Studio listening on port ${PORT}`);
});
