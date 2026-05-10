// index.js
/* -------------------------------------------------------------
   Browser ⇆ Deepgram Voice-Agent bridge
   – Listens on ws://localhost:5005
   – Attendee bot connects to ws://localhost:5005 (default path)
   – Browser UI connects to ws://localhost:5005/events for live updates
   – GET /status → health check for frontend
----------------------------------------------------------------*/
require("dotenv").config();
const { WebSocketServer } = require("ws");
const { createClient, AgentEvents } = require("@deepgram/sdk");
const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");
const { parse } = require("querystring");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "http://localhost:5173",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Browser clients listening for live transcript/event updates
const browserClients = new Set();

function broadcast(event) {
  if (browserClients.size === 0) return;
  const msg = JSON.stringify(event);
  for (const ws of browserClients) {
    if (ws.readyState === ws.OPEN) ws.send(msg);
  }
}

const PORT = process.env.PORT || 5005;
const SAMPLE_RATE = 16_000;
const ATTENDEE_API_BASE_URL = process.env.ATTENDEE_API_BASE_URL || 'app.attendee.dev';

// Store agent configuration from form submission
let agentConfig = {
  prompt: "You are a super duper helpful assistant",
  greeting: "Hello! I'm your voice assistant. How can I help you today?",
  model: "aura-2-thalia-en"
};

// -----------------------------------------------------------------------------
// Sanity-check API keys
// -----------------------------------------------------------------------------
const DG_KEY = process.env.DEEPGRAM_API_KEY;
if (!DG_KEY) {
  console.error("❌  Set DEEPGRAM_API_KEY in your environment");
  process.exit(1);
}

const ATTENDEE_API_KEY = process.env.ATTENDEE_API_KEY;
if (!ATTENDEE_API_KEY) {
  console.error("❌  Set ATTENDEE_API_KEY in your environment");
  process.exit(1);
}

// -----------------------------------------------------------------------------
// Helper: spin up a fresh Deepgram agent connection
// -----------------------------------------------------------------------------
function createAgent(onAudio) {
  const deepgram = createClient(DG_KEY);
  const agent = deepgram.agent();

  agent.on(AgentEvents.Open, () => {
    console.log("🟢  Deepgram agent WebSocket opened");

    // Configure once the socket is up
    agent.configure({
      audio: {
        input:  { encoding: "linear16", sample_rate: SAMPLE_RATE },
        output: { encoding: "linear16", sample_rate: SAMPLE_RATE, container: "none" },
      },
      agent: {
        listen: { provider: { type: "deepgram", model: "nova-3" } },
        think:  {
          provider: { type: "open_ai", model: "gpt-4o" },
          prompt: agentConfig.prompt,
        },
        speak:  { provider: { type: "deepgram",  model: agentConfig.model } },
        greeting: agentConfig.greeting,
      },
    });
  });

  // Pass raw audio bytes back to the caller
  agent.on(AgentEvents.Audio, raw => onAudio(Buffer.from(raw)));
  agent.on(AgentEvents.Error,  err => console.error("Deepgram error:", err));
  agent.on(AgentEvents.Close,      () => console.log("Deepgram agent closed"));

  agent.on(AgentEvents.Welcome,   w => console.log("🙌  [DG] Welcome:", w));
  agent.on(AgentEvents.ConversationText, m => {
    console.log(`💬  [DG] ${m.role}:`, m.content);
    broadcast({ type: "transcript", speaker: m.role, text: m.content, ts: new Date().toISOString() });
  });
  agent.on(AgentEvents.AgentThinking, t => {
    console.log("🤔  [DG] Agent thinking…", t);
    broadcast({ type: "agent_thinking", data: t });
  });
  agent.on(AgentEvents.AgentStartedSpeaking, s => {
    console.log("🗣️  [DG] Agent started speaking:", s);
    broadcast({ type: "agent_speaking", data: s });
  });
  agent.on(AgentEvents.UserStartedSpeaking, u => {
    console.log("🎙️  [DG] User started speaking:", u);
    broadcast({ type: "user_speaking", data: u });
  });
  agent.on(AgentEvents.AgentAudioDone, d => {
    console.log("✅  [DG] Agent audio done:", d);
    broadcast({ type: "agent_done", data: d });
  });

  // Keep the socket alive
  const keepAlive = setInterval(() => agent.keepAlive?.(), 8_000);
  agent.once(AgentEvents.Close, () => clearInterval(keepAlive));

  return agent;
}

// -----------------------------------------------------------------------------
// HTTP and WebSocket server
// -----------------------------------------------------------------------------
const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/status") {
    res.writeHead(200, { ...CORS_HEADERS, "Content-Type": "application/json" });
    res.end(JSON.stringify({ running: true, version: "1.0.0", browserClients: browserClients.size }));
    return;
  }

  if (req.method === "GET" && req.url === "/") {
    fs.readFile(path.join(__dirname, "public", "index.html"), (err, data) => {
      if (err) {
        res.writeHead(500, { ...CORS_HEADERS, "Content-Type": "text/plain" });
        res.end("Error loading index.html");
        return;
      }
      res.writeHead(200, { ...CORS_HEADERS, "Content-Type": "text/html" });
      res.end(data);
    });
  } else if (req.method === "POST" && req.url === "/join-meeting") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      const formData = parse(body);
      
      // Store agent configuration from form
      agentConfig.prompt = formData.prompt || agentConfig.prompt;
      agentConfig.greeting = formData.greeting || agentConfig.greeting;
      agentConfig.model = formData.model || agentConfig.model;

      console.log("Meeting URL:", formData.meetingUrl);
      console.log("WebSocket Tunnel URL:", formData.wsUrl);
      console.log("Agent Prompt:", agentConfig.prompt);
      console.log("Agent Greeting:", agentConfig.greeting);
      console.log("Agent Model:", agentConfig.model);

      // Make API request to attendee
      const attendeeData = JSON.stringify({
        meeting_url: formData.meetingUrl,
        bot_name: "Attendee Voice Agent",
        websocket_settings: {
          audio: {
            url: formData.wsUrl,
            sample_rate: 16000
          }
        }
      });

      const options = {
        hostname: ATTENDEE_API_BASE_URL,
        port: 443,
        path: '/api/v1/bots',
        method: 'POST',
        headers: {
          'Authorization': `Token ${ATTENDEE_API_KEY}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(attendeeData)
        }
      };

      const attendeeReq = https.request(options, (attendeeRes) => {
        let responseData = '';
        
        attendeeRes.on('data', (chunk) => {
          responseData += chunk;
        });
        
        attendeeRes.on('end', () => {
          if (attendeeRes.statusCode >= 200 && attendeeRes.statusCode < 300) {
            console.log('✅ Bot launch successful:', responseData);
            res.writeHead(200, { ...CORS_HEADERS, "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true, message: "Bot launching. It will join the meeting shortly." }));
          } else {
            console.error('❌ Bot launch failed:', attendeeRes.statusCode, responseData);
            res.writeHead(500, { ...CORS_HEADERS, "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: `${attendeeRes.statusCode} - ${responseData}` }));
          }
        });
      });

      attendeeReq.on('error', (error) => {
        console.error('❌ API request error:', error);
        res.writeHead(500, { ...CORS_HEADERS, "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, error: error.message }));
      });

      attendeeReq.write(attendeeData);
      attendeeReq.end();
    });
  } else {
    res.writeHead(404, CORS_HEADERS);
    res.end();
  }
});

const wss = new WebSocketServer({ noServer: true });
const wssBot = new WebSocketServer({ noServer: true });

server.listen(PORT, () => {
  console.log(`🚀  HTTP and Voice bridge running on http://localhost:${PORT}`);
});

// Route WebSocket upgrades by path
server.on("upgrade", (req, socket, head) => {
  if (req.url === "/events") {
    wss.handleUpgrade(req, socket, head, ws => wss.emit("connection", ws, req));
  } else {
    wssBot.handleUpgrade(req, socket, head, ws => wssBot.emit("connection", ws, req));
  }
});

// Browser UI clients — receive live transcript and status events
wss.on("connection", (client, req) => {
  console.log(`🖥️  Browser UI connected from ${req.socket.remoteAddress}`);
  browserClients.add(client);
  client.send(JSON.stringify({ type: "connected", message: "Voice agent bridge connected" }));

  client.on("close", () => {
    browserClients.delete(client);
    console.log("🖥️  Browser UI disconnected");
  });
});

// Attendee bot clients — relay audio to/from Deepgram agent
wssBot.on("connection", (client, req) => {
  console.log(`⇦  Attendee bot connected from ${req.socket.remoteAddress}`);

  const agent = createAgent(buffer => {
    const payload = {
      trigger: "realtime_audio.bot_output",
      data:    { chunk: buffer.toString("base64"), sample_rate: SAMPLE_RATE },
    };
    client.send(JSON.stringify(payload));
  });

  client.on("message", msg => {
    try {
      const parsed = JSON.parse(msg.toString());

      if (parsed.trigger === "realtime_audio.mixed" && parsed?.data?.chunk) {
        const audio = Buffer.from(parsed.data.chunk, "base64");
        agent.send(audio);
      } else {
        console.log("Received non-audio message:", parsed);
      }
    } catch (err) {
      console.error("Bad WS message:", err);
    }
  });

  client.on("close", () => {
    console.log("⇨  Attendee bot disconnected");
    agent.finish?.();
  });
});
