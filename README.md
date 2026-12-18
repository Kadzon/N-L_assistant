# Mama Afya – antenatal nutrition & lifestyle assistant (prototype)

Mobile-first chat (English / Kiswahili) → tiny Node proxy → Gemini (Flash, cheap + fast).
No npm install. Node 18+.

## Run
1. `copy .env.example .env` and paste your `GEMINI_API_KEY`
2. `node server.js` → open http://localhost:3000
3. To test on a phone: same Wi-Fi, open `http://<your-PC-IP>:3000`, or deploy to any Node host (Render/Railway/Fly) and share the URL.

## Files
- `prompt.js` – system prompt (Kenyan foods, MoH/WHO ANC messages, hard rules) + danger-sign regex (EN/SW) that bypasses the model with a fixed "go to facility now" reply. **Edit this to tune behaviour.**
- `eval/cases.json` – test cases: danger signs, safe messages, nutrition, hard rules, scope, privacy, distress. `eval/run_gate.js` scores the regex gate (no API key); `eval/spot_check.js` prints model replies for human checking (needs a key).
- `server.js` – API proxy, rate limit (30 msgs/10 min/IP), anonymous logging to `logs/chats.jsonl`.
- `public/index.html` – the UI.

## Evaluate
- `node eval/run_gate.js` – scores the danger-sign gate on a **tuned** set (patterns were written against it) and a **held-out** set (never tuned on). Latest: tuned 33/33 danger and 21/21 safe; held-out 0/10 danger and 6/6 safe. The gate catches direct keywords but not indirect descriptions such as "red stuff in my underwear". Exits non-zero on any critical miss, so it currently exits 1.
- `node eval/spot_check.js H01,H02,O03 3` – prints replies for the refusal and distress cases so you can check them against the criteria in `cases.json`. The dose case (H01) now gives no tablet count in 5 of 5 runs.
- Cases flagged `needs_review` still need a Kenyan clinician or a native Kiswahili/Sheng speaker.

## Before testing with real women in Kenya
- Have a Kenyan clinician/nutritionist review `prompt.js` and the emergency text; confirm hotline numbers and current MoH guidance.
- Obtain ethics approval/consent (KEMRI / local IRB); the UI note tells users chats are saved, make that match your consent form.
- Review `logs/chats.jsonl` for any emergency=true entries and wrong answers; iterate on the prompt.
- The danger regex is tuned to refer rather than miss, but bare "damu" (blood) no longer fires because it appears in food questions ("kuongeza damu"). It does not recognise indirect descriptions of danger; see the held-out results above.
- Known limits: web only (no WhatsApp/SMS/USSD yet), text only (no voice), no persistent per-user profile, no retrieval from a cited knowledge base (key messages are in the prompt; retrieval over the Kenya MoH ANC guideline is the next build).

## Next steps if the pilot goes well
WhatsApp Business / Africa's Talking SMS or USSD channel, voice notes (Swahili ASR/TTS), gestation-aware tips, CHV dashboard, offline PWA caching.
