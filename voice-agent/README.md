# Voice Agent

An AI voice assistant that joins your **Zoom**, **Google Meet**, or **Microsoft Teams** meetings on your behalf and converses in real time. Useful when you can't attend a meeting yourself but want an attentive proxy that can introduce itself, listen, and answer questions in your voice and tone.

Under the hood it bridges a meeting bot to Deepgram's Voice Agent (a single-pipeline STT + LLM + TTS service), so the bot speaks with sub-second latency and natural turn-taking.

## Architecture

```
┌──── this app (localhost:5005) ────┐         ┌─── Attendee Cloud ────┐
│                                   │         │                       │
│  Web form (browser)               │         │  Dispatches a bot     │
│         │                         │         │  via Zoom/Meet/Teams  │
│         ▼                         │         │  native SDKs          │
│   POST /join-meeting ─────────────┼────────►│                       │
│                                   │         │  Bot streams mixed    │
│   WebSocket :5005   ◄─────────────┼─ wss:// ┤  meeting audio out    │
│         │                         │  ngrok  │  + plays our reply    │
│         ▼                         │         │  audio in             │
│   Deepgram Voice Agent (one WS)   │         └───────────────────────┘
│   STT  →  LLM (gpt-4o)  →  TTS    │
└───────────────────────────────────┘
```

The local Node server has two responsibilities:
1. Tell Attendee to dispatch a bot, with a WebSocket URL to stream audio.
2. Sit in the middle of the bot ↔ Deepgram audio pipe, doing nothing more than relaying base64-encoded PCM chunks.

You don't run the meeting bot yourself — Attendee does, in their cloud, with the proper Zoom Meeting SDK / Google Meet automation / Teams headless setup. You just provide the brain.

## Prerequisites

- **Node.js 22.15+**
- **ngrok** account (free) — needed because the Attendee bot connects to your machine over a WebSocket and your localhost isn't publicly reachable.
- **Attendee API key** — sign up free at https://app.attendee.dev and create a key under Settings → API Keys.
- **Deepgram API key** — sign up at https://console.deepgram.com (free $200 credit). The Voice Agent feature handles speech-to-text, the LLM call, and text-to-speech in a single managed pipeline.
- A **Zoom Meeting SDK app** configured in Attendee's Settings (Zoom Marketplace → Develop → Build App → General App → Features → Embed → enable Meeting SDK; copy Client ID + Client Secret into Attendee).

## Setup

```bash
git clone <your-repo-url> voice-agent
cd voice-agent
npm install
cp .env.example .env
# edit .env and fill in DEEPGRAM_API_KEY and ATTENDEE_API_KEY
```

Authenticate ngrok once if you haven't:
```bash
ngrok config add-authtoken <your-token-from-dashboard.ngrok.com>
```

## Running

You'll need three terminals.

```bash
# 1. The bridge server
node index.js
```

```bash
# 2. ngrok tunnel — copy the https URL it prints
ngrok http 5005
```

```bash
# 3. Open the form
open http://localhost:5005
```

In the form:
- **Meeting URL** — your Zoom / Google Meet / Teams meeting link.
- **WebSocket Tunnel URL** — your ngrok URL with `https://` swapped for `wss://`. e.g. `wss://abcd-1-2-3-4.ngrok-free.app`.
- **Agent Prompt** — the persona / instructions the LLM should follow.
- **Greeting Message** — what the agent says when it joins.
- **Voice Model** — any Deepgram Aura voice (`aura-2-thalia-en` is a strong default).

Click **Join Meeting**. The bot appears in the meeting in ~30s. About another 30s after that, it greets the room and starts listening.

## What you'll see in the logs

```
🚀  HTTP and Voice bridge running on http://localhost:5005
✅ Bot launch successful: {"id":"bot_...","state":"joining",...}
⇦  Browser connected from <attendee-bot-ip>      ← bot connected via WS
🟢  Deepgram agent WebSocket opened
🙌  [DG] Welcome: ...
🎙️  [DG] User started speaking
💬  [DG] user: "Hey, can you introduce yourself?"
💬  [DG] agent: "Hi everyone, I'm here on behalf of ..."
🗣️  [DG] Agent started speaking
```

If the bot never reaches `joined_meeting`, query its state directly to see what failed:

```bash
curl -H "Authorization: Token $ATTENDEE_API_KEY" \
  https://app.attendee.dev/api/v1/bots/<bot_id> | python3 -m json.tool
```

The `events` array tells you exactly where it stopped. Common ones:
- `zoom_authorization_failed` — Meeting SDK feature isn't enabled on your Zoom app.
- `recording_permission_denied / request_timed_out` — host needs to click Allow when Zoom asks for recording permission. Pre-authorize this in your Zoom recording settings if you want it to be automatic.

## Customizing the persona

Edit the form at runtime, or hardcode defaults in `index.js`:

```js
let agentConfig = {
  prompt: "You are <PERSONA>. Speak in short, natural sentences. ...",
  greeting: "Hello, I'm <NAME>'s assistant attending in their place.",
  model: "aura-2-thalia-en",
};
```