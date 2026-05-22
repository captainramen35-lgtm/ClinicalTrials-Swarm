import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runSwarm } from './agents/orchestrator.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));

// ─── Health Check ─────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    demoMode: process.env.DEMO_MODE === 'true',
    groqConfigured: !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here',
  });
});

// ─── SSE Swarm Endpoint ───────────────────────────────────────────
app.post('/api/swarm', async (req, res) => {
  const patientProfile = req.body;

  if (!patientProfile || !patientProfile.condition) {
    return res.status(400).json({ error: 'Patient profile with condition is required.' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  // Send SSE event helper
  const sendEvent = (type, data) => {
    if (res.writableEnded) return;
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
  };

  // Heartbeat to keep SSE connection alive
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) {
      res.write(': heartbeat\n\n');
    }
  }, 15000);

  try {
    console.log(`[Swarm] Starting for patient: ${patientProfile.condition}, ${patientProfile.location}`);

    const result = await runSwarm(patientProfile, (progressEvent) => {
      sendEvent('progress', progressEvent);
    });

    sendEvent('complete', { result });
    console.log(`[Swarm] Complete. Matched ${result.trials.length} trials in ${result.metadata.processingTime}ms`);
  } catch (err) {
    console.error('[Swarm] Error:', err.message);
    sendEvent('error', {
      message: err.message || 'An unexpected error occurred in the swarm.',
      hint: err.message?.includes('GROQ_API_KEY')
        ? 'Please set your GROQ_API_KEY in the .env file.'
        : 'Try again or check server logs.',
    });
  } finally {
    clearInterval(heartbeat);
    if (!res.writableEnded) {
      res.end();
    }
  }
});

// ─── Start Server ─────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🧬 ClinicalTrials Swarm API running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);
  console.log(`   Demo Mode: ${process.env.DEMO_MODE === 'true' ? '✅ ON' : '❌ OFF'}`);
  console.log(`   Groq API: ${process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here' ? '✅ Configured' : '⚠️  NOT CONFIGURED'}\n`);
});
