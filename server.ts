import dotenv from 'dotenv';
import express from 'express';
import path from 'path';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

app.use(express.json({ limit: '256kb' }));

const fonnteRateWindow = new Map<string, number[]>();
const FONNTE_WINDOW_MS = 10 * 60 * 1000;
const FONNTE_MAX_REQUESTS = 30;

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const prev = (fonnteRateWindow.get(clientKey) || []).filter((ts) => now - ts < FONNTE_WINDOW_MS);
  if (prev.length >= FONNTE_MAX_REQUESTS) {
    fonnteRateWindow.set(clientKey, prev);
    return true;
  }
  prev.push(now);
  fonnteRateWindow.set(clientKey, prev);
  if (fonnteRateWindow.size > 1000) {
    for (const [key, timestamps] of fonnteRateWindow.entries()) {
      if (timestamps.every((ts) => now - ts >= FONNTE_WINDOW_MS)) {
        fonnteRateWindow.delete(key);
      }
    }
  }
  return false;
}

/**
 * Server-side Fonnte WhatsApp Notification Proxy
 * Ensures FONNTE_API_TOKEN is never exposed in frontend code.
 */
app.post('/api/fonnte/send', async (req, res) => {
  const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      ok: false,
      error: 'Terlalu banyak permintaan notifikasi. Silakan coba beberapa menit lagi.',
    });
    return;
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawTarget = typeof body.target === 'string' ? body.target.trim() : '';
  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';

  if (!rawTarget || !/^[0-9+\-\s]{8,24}$/.test(rawTarget)) {
    res.status(400).json({ ok: false, error: 'Nomor WhatsApp tujuan tidak valid.' });
    return;
  }
  if (!rawMessage || rawMessage.length > 2000) {
    res.status(400).json({ ok: false, error: 'Pesan WhatsApp wajib 1–2000 karakter.' });
    return;
  }

  const sanitizedTarget = rawTarget.replace(/[^0-9+]/g, '');

  const token = process.env.FONNTE_API_TOKEN;
  if (!token || token === 'YOUR_FONNTE_DEVICE_TOKEN_HERE') {
    res.json({
      ok: true,
      simulated: true,
      notice: 'FONNTE_API_TOKEN belum dikonfigurasi di environment server. Pesan dicatat di Audit Log.',
    });
    return;
  }

  try {
    const response = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ target: sanitizedTarget, message: rawMessage }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      res.status(502).json({
        ok: false,
        error: 'Gateway WhatsApp mengembalikan status gagal.',
      });
      return;
    }
    const data = await response.json();
    res.json({ ok: true, simulated: false, data });
  } catch {
    res.status(502).json({
      ok: false,
      error: 'Gagal menghubungi gateway WhatsApp. Periksa koneksi jaringan server.',
    });
  }
});

const distPath = path.resolve(process.cwd(), 'dist');
app.use(express.static(distPath));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MTs NU NURUSSALAM KUDUS server listening on port ${PORT}`);
});
