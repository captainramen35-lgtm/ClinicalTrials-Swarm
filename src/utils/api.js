/**
 * API utility for connecting to the backend swarm endpoint.
 * Uses Server-Sent Events (SSE) for real-time progress streaming.
 */

const API_BASE = import.meta.env.VITE_API_BASE || 'https://clinicaltrials-swarm-production.up.railway.app/api';

/**
 * Start the swarm with a patient profile.
 * Returns an EventSource-like object with event handlers.
 *
 * Because EventSource doesn't support POST, we use fetch + ReadableStream.
 *
 * @param {Object} patientProfile
 * @param {Object} handlers - { onProgress, onComplete, onError }
 * @returns {AbortController} - call .abort() to cancel
 */
export function startSwarm(patientProfile, { onProgress, onComplete, onError }) {
  const controller = new AbortController();

  (async () => {
    try {
      const response = await fetch(`${API_BASE}/swarm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientProfile),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        onError?.(errData.error || `Server error: ${response.status}`);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep incomplete line in buffer

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(':')) continue; // Skip heartbeats and empty lines
          if (!trimmed.startsWith('data: ')) continue;

          const jsonStr = trimmed.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const event = JSON.parse(jsonStr);
            if (event.type === 'progress') {
              onProgress?.(event);
            } else if (event.type === 'complete') {
              onComplete?.(event.result);
            } else if (event.type === 'error') {
              onError?.(event.message, event.hint);
            }
          } catch (parseErr) {
            // Ignore malformed SSE lines
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return; // Cancelled intentionally
      onError?.(err.message || 'Connection failed');
    }
  })();

  return controller;
}

/**
 * Check if the backend is running.
 */
export async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
