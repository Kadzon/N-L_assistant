# Mama Afya – antenatal nutrition & lifestyle assistant (prototype)

Mobile-first chat (English / Kiswahili) → tiny Node proxy → Gemini (Flash, cheap + fast).
No npm install. Node 18+.

## Run
1. `copy .env.example .env` and paste your `GEMINI_API_KEY`
2. `node server.js` → open http://localhost:3000
3. To test on a phone: same Wi-Fi, open `http://<your-PC-IP>:3000`, or deploy to any Node host (Render/Railway/Fly) and share the URL.

## Files
- `prompt.js` – system prompt (Kenyan foods, MoH/WHO ANC messages, hard rules) + danger-sign regex (EN/SW) that bypasses the model with a fixed "go to facility now" reply. **Edit this to tune behaviour.**
- `server.js` – API proxy, rate limit (30 msgs/10 min/IP), anonymous logging to `logs/chats.jsonl`.
- `public/index.html` – the UI.

## Before testing with real women in Kenya
- Have a Kenyan clinician/nutritionist review `prompt.js` and the emergency text; confirm hotline numbers and current MoH guidance.
- Obtain ethics approval/consent (KEMRI / local IRB); the UI note tells users chats are saved, make that match your consent form.
- Review `logs/chats.jsonl` for any emergency=true entries and wrong answers; iterate on the prompt.
- Danger regex over-triggers on purpose (e.g. "damu" alone). Safer to over-refer than miss.
- Known limits: web only (no WhatsApp/SMS/USSD yet), text only (no voice), no persistent per-user profile.

## Next steps if the pilot goes well
WhatsApp Business / Africa's Talking SMS or USSD channel, voice notes (Swahili ASR/TTS), gestation-aware tips, CHV dashboard, offline PWA caching.
