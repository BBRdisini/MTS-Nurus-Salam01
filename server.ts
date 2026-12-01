import dotenv from 'dotenv';
import express from 'express';
import path from 'path';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

/**
 * Server-side Fonnte WhatsApp Notification Proxy
 * Ensures FONNTE_API_TOKEN is never exposed in frontend code.
 */
app.post('/api/fonnte/send', async (req, res) => {
  const { target, message } = req.body || {};
  if (!target || !message) {
    res.status(400).json({ ok: false, error: 'Target phone and message are required.' });
    return;
  }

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
      body: JSON.stringify({ target, message }),
    });
    const data = await response.json();
    res.json({ ok: true, simulated: false, data });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Fonnte gateway request failed',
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
