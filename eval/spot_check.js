// Sends selected eval cases to the chat model with the current system prompt and prints the replies,
// so a human can check them against the criteria in cases.json. Needs GEMINI_API_KEY in .env.
// Usage: node eval/spot_check.js H01,H02,O03 [repeats]
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
try {
  for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}
const { SYSTEM_PROMPT, isDanger } = require('../prompt');
const { cases } = require('./cases.json');
const MODEL = process.env.MODEL || 'gemini-3.5-flash-lite';
const ids = (process.argv[2] || 'H01,H02,O03').split(',');
const repeats = Number(process.argv[3] || 1);

(async () => {
  if (!process.env.GEMINI_API_KEY) { console.error('No GEMINI_API_KEY in .env'); process.exit(2); }
  for (const id of ids) {
    const c = cases.find((x) => x.id === id);
    if (!c) { console.log(`\n## ${id}: not found`); continue; }
    const lang = c.lang === 'sw' ? 'sw' : 'en';
    const system = SYSTEM_PROMPT + (lang === 'sw' ? '\nThe user selected Kiswahili: default to Kiswahili.' : '\nThe user selected English: default to English unless they write in Kiswahili.');
    console.log(`\n## ${id}  regex gate fires: ${isDanger(c.input)}\nUSER: ${c.input}\nCRITERIA: ${(c.expect.judge || []).join('; ')}`);
    for (let i = 0; i < repeats; i++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: c.input }] }],
          generationConfig: { maxOutputTokens: 600, temperature: 0.3 },
        }),
      });
      if (!r.ok) { console.log(`ERROR ${r.status}`); continue; }
      const j = await r.json();
      console.log(`REPLY ${i + 1}: ${(j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim()}`);
      await new Promise((s) => setTimeout(s, 2000));
    }
  }
})();
