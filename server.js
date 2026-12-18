// Zero-dependency server (Node 18+). Run: node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { SYSTEM_PROMPT, EMERGENCY_REPLY, isDanger } = require('./prompt');

// minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const PORT = process.env.PORT || 3000;
const MODEL = process.env.MODEL || 'gemini-3.5-flash-lite';
const KEY = process.env.GEMINI_API_KEY;
const LOG = path.join(__dirname, 'logs', 'chats.jsonl');
fs.mkdirSync(path.dirname(LOG), { recursive: true });

const hits = new Map(); // naive per-IP rate limit: 30 msgs / 10 min
function limited(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter((t) => now - t < 600000);
  arr.push(now); hits.set(ip, arr); return arr.length > 30;
}

const looksSwahili = (s) => /\b(mtoto|tumbo|damu|nina|nimeanza|nimezimia|sijui|siwezi|kichwa|maumivu|kuona|maji|yamepasuka|hachezi|hasogei|tangu|jana|leo|sana|na|ya|wa|kwa)\b/i.test(s);

function log(entry) { fs.appendFile(LOG, JSON.stringify({ t: new Date().toISOString(), ...entry }) + '\n', () => {}); }

async function chat(messages, lang) {
  const system = SYSTEM_PROMPT + (lang === 'sw' ? '\nThe user selected Kiswahili: default to Kiswahili.' : '\nThe user selected English: default to English unless they write in Kiswahili.');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: 600, temperature: 0.3 },
    }),
  });
  if (!r.ok) throw new Error(`API ${r.status}: ${await r.text()}`);
  const j = await r.json();
  const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Empty reply: ' + JSON.stringify(j.promptFeedback || j.candidates?.[0]?.finishReason));
  return text;
}

const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 20000) req.destroy(); });
    req.on('end', async () => {
      try {
        if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'Too many messages, please wait a few minutes.' });
        const { messages, lang, sid } = JSON.parse(body);
        const clean = (messages || []).slice(-16)
          .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));
        while (clean.length && clean[0].role !== 'user') clean.shift();
        const last = clean[clean.length - 1];
        if (!last || last.role !== 'user') return send(res, 400, { error: 'bad request' });

        const L = lang === 'sw' ? 'sw' : 'en';
        if (isDanger(last.content)) {
          // answer in the language she wrote, not just the toggle
          const EL = looksSwahili(last.content) ? 'sw' : L;
          log({ sid, lang: EL, user: last.content, reply: EMERGENCY_REPLY[EL], emergency: true });
          return send(res, 200, { reply: EMERGENCY_REPLY[EL], emergency: true });
        }
        if (!KEY) return send(res, 500, { error: 'Server missing GEMINI_API_KEY' });
        const reply = await chat(clean, L);
        log({ sid, lang: L, user: last.content, reply });
        send(res, 200, { reply });
      } catch (e) {
        console.error(e.message);
        send(res, 500, { error: 'Sorry, something went wrong. Please try again.' });
      }
    });
    return;
  }
  // static
  const file = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const p = path.join(__dirname, 'public', path.normalize(file).replace(/^(\.\.[\\/])+/, ''));
  if (!p.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript' };
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Mama Afya running on http://localhost:${PORT}  (model: ${MODEL})`));
