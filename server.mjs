import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';

function loadEnvFile() {
  if (!existsSync('.env')) return;
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

loadEnvFile();

const port = Number(process.env.PORT || 3000);
const botToken = process.env.TELEGRAM_BOT_TOKEN || '';
const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
const apiKey = process.env.READINGS_API_KEY || '';
const allowedOrigin = process.env.ALLOWED_ORIGIN || '';
const publicAppUrl = process.env.PUBLIC_APP_URL || `http://localhost:${port}`;
const dataFile = process.env.DATA_FILE || 'data/readings.json';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function safeEqual(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

async function readStore() {
  try {
    return JSON.parse(await readFile(dataFile, 'utf8'));
  } catch {
    return {};
  }
}

async function writeStore(store) {
  await mkdir(dirname(dataFile), { recursive: true });
  await writeFile(dataFile, JSON.stringify(store, null, 2), 'utf8');
}

function parseTelegramInitData(initData) {
  if (!botToken || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  params.delete('hash');
  const checkString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculatedHash = createHmac('sha256', secret).update(checkString).digest('hex');
  if (!safeEqual(hash, calculatedHash)) return null;
  try {
    return JSON.parse(params.get('user') || '{}');
  } catch {
    return null;
  }
}

async function telegramApi(method, payload) {
  if (!botToken) return { ok: false, error: 'TELEGRAM_BOT_TOKEN is not configured' };
  const response = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) return { ok: false, error: result.description || 'Telegram API error' };
  return result;
}

async function readBody(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (allowedOrigin && origin === allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else if (!allowedOrigin && origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Readings-Api-Key');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Vary', 'Origin');
}

const server = createServer(async (req, res) => {
  setCors(req, res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'POST' && url.pathname === '/api/readings') {
    const body = await readBody(req);
    if (!body) {
      sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
      return;
    }

    const telegramUser = parseTelegramInitData(body.telegramInitData);
    const suppliedKey = req.headers['x-readings-api-key'];
    if (!telegramUser && !(apiKey && safeEqual(suppliedKey, apiKey))) {
      sendJson(res, 401, { ok: false, error: 'Telegram identity or API key is required' });
      return;
    }

    const chatId = telegramUser?.id || process.env.TELEGRAM_CHAT_ID;
    if (!chatId) {
      sendJson(res, 400, { ok: false, error: 'Telegram chat is not configured' });
      return;
    }

    const record = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      chatId: String(chatId),
      createdAt: new Date().toISOString(),
      period: body.period || '',
      date: body.date || '',
      serviceId: body.serviceId || '',
      accountNumber: body.accountNumber || '',
      meterSerial: body.meterSerial || '',
      reading: body.reading ?? null,
      nightReading: body.nightReading ?? null,
      text: body.text || '',
    };

    const store = await readStore();
    const chatKey = String(chatId);
    store[chatKey] = store[chatKey] || [];
    store[chatKey].push(record);
    store[chatKey] = store[chatKey].slice(-100);
    await writeStore(store);

    let telegramSent = false;
    if (botToken) {
      const result = await telegramApi('sendMessage', {
        chat_id: chatId,
        text: `Показники збережено:\n${record.text}`,
      });
      telegramSent = result.ok;
    }

    sendJson(res, 200, { ok: true, saved: true, telegramSent });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/telegram/webhook') {
    if (webhookSecret && req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret) {
      sendJson(res, 403, { ok: false, error: 'Forbidden' });
      return;
    }
    const update = await readBody(req);
    const message = update?.message;
    const chatId = message?.chat?.id;
    const text = message?.text?.trim();
    if (chatId && text) {
      if (text === '/start') {
        await telegramApi('sendMessage', {
          chat_id: chatId,
          text: `Вітаємо! Натисніть кнопку нижче, щоб відкрити «Південне Комфорт» і передати показники.`,
          reply_markup: {
            inline_keyboard: [[{
              text: 'Відкрити Південне Комфорт',
              web_app: { url: publicAppUrl },
            }]],
          },
        });
      } else if (text === '/readings' || text === '/latest') {
        const store = await readStore();
        const records = store[String(chatId)] || [];
        const latest = records.slice(-10);
        await telegramApi('sendMessage', {
          chat_id: chatId,
          text: latest.length
            ? latest.map((item) => `${item.date || item.createdAt.slice(0, 10)} — ${item.text}`).join('\n')
            : 'Збережених показників ще немає.',
        });
      } else if (text === '/help') {
        await telegramApi('sendMessage', {
          chat_id: chatId,
          text: '/start — відкрити застосунок\n/readings — останні збережені показники',
        });
      }
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      telegramConfigured: Boolean(botToken),
      apiKeyConfigured: Boolean(apiKey),
    });
    return;
  }

  if (req.method === 'GET') {
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const safePath = normalize(pathname).replace(/^[/\\]+/, '').replace(/^(\.\.[/\\])+/, '');
    const filePath = join(process.cwd(), 'dist', safePath);
    if (existsSync(filePath) && extname(filePath)) {
      res.writeHead(200, { 'Content-Type': mimeTypes[extname(filePath)] || 'application/octet-stream' });
      res.end(await readFile(filePath));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  sendJson(res, 405, { ok: false, error: 'Method not allowed' });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Pivdenne Komfort server listening on http://0.0.0.0:${port}`);
});
