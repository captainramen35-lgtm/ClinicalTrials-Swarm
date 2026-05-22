import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function TypewriterText({ text, speed = 8 }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  const idxRef = useRef(0);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    idxRef.current = 0;

    if (!text) return;

    const interval = setInterval(() => {
      if (idxRef.current < text.length) {
        setDisplayed((prev) => prev + text[idxRef.current]);
        idxRef.current++;
      } else {
        clearInterval(interval);
        setDone(true);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <pre className="brief-text" style={{ overflowX: 'auto' }}>
      {displayed}
      {!done && <span className="status-dot status-dot-active" style={{ display: 'inline-block', marginLeft: '2px', verticalAlign: 'middle' }} />}
    </pre>
  );
}

export default function BriefPanel({ brief, isLoading, isComplete, metadata }) {
  const [copied, setCopied] = useState(false);

  // Extract and clean the brief, ensuring it is a plain text string even if it is passed as an object or a JSON string.
  let briefText = '';
  if (typeof brief === 'object' && brief !== null) {
    if (brief.brief) {
      briefText = brief.brief;
    } else if (brief.reasons) {
      const confidence = brief.confidence;
      briefText = `Eligibility Status: ${brief.eligible ? 'Eligible' : 'Ineligible'}\nReasons:\n${brief.reasons.map(r => `- ${r}`).join('\n')}\nConfidence: ${confidence !== undefined && confidence !== null ? confidence : ''}%`;
    } else {
      briefText = JSON.stringify(brief, null, 2);
    }
  } else if (typeof brief === 'string') {
    const trimmed = brief.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.reasons) {
          const confidence = parsed.confidence;
          briefText = `Eligibility Status: ${parsed.eligible ? 'Eligible' : 'Ineligible'}\nReasons:\n${parsed.reasons.map(r => `- ${r}`).join('\n')}\nConfidence: ${confidence !== undefined && confidence !== null ? confidence : ''}%`;
        } else if (parsed.brief) {
          briefText = parsed.brief;
        } else {
          briefText = JSON.stringify(parsed, null, 2);
        }
      } catch (e) {
        briefText = brief;
      }
    } else {
      briefText = brief;
    }
  } else {
    briefText = brief || '';
  }

  const safeBrief = briefText.replace(/undefined/g, "").replace(/null/g, "");

  const handleCopy = () => {
    if (safeBrief) {
      navigator.clipboard.writeText(safeBrief).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Clinical Trial Match Brief</title>
          <style>
            body { font-family: 'IBM Plex Mono', monospace; padding: 40px; max-width: 800px; margin: 0 auto; color: #1a1a2e; }
            pre { white-space: pre-wrap; word-wrap: break-word; line-height: 1.8; font-size: 13px; }
            h1 { font-size: 18px; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
            .meta { font-size: 11px; color: #666; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <h1>CLINICAL TRIAL MATCH BRIEF</h1>
          <div class="meta">
            Trials Scanned: ${metadata?.totalScanned || '—'} | 
            Eligible: ${metadata?.eligible || '—'} | 
            Matched: ${metadata?.matched || '—'} | 
            Processing: ${(() => {
              const rawPt = metadata?.processingTime;
              const processingTime = typeof rawPt === 'string' ? parseFloat(rawPt) : (typeof rawPt === 'number' ? rawPt / 1000 : NaN);
              return isNaN(processingTime) ? '—' : processingTime + 's';
            })()}
          </div>
          <pre>${safeBrief.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div
      className="glass-card scanline-overlay"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div>
          <p className="font-mono" style={{ fontSize: '11px', color: 'var(--accent-cyan)', letterSpacing: '2px' }}>
            CLINICAL BRIEF
          </p>
          {metadata && isComplete && (
            <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', fontFamily: '"IBM Plex Mono", monospace' }}>
              {metadata.matched} matched · {metadata.totalScanned} scanned · {(() => {
                const rawPt = metadata?.processingTime;
                const processingTime = typeof rawPt === 'string' ? parseFloat(rawPt) : (typeof rawPt === 'number' ? rawPt / 1000 : NaN);
                return isNaN(processingTime) ? '—' : processingTime + 's';
              })()}
            </p>
          )}
        </div>

        {isComplete && safeBrief && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button className="btn-secondary" onClick={handleCopy}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
              {copied ? 'COPIED!' : 'COPY'}
            </button>
            <button className="btn-secondary" onClick={handlePrint}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              PRINT
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div
        style={{
          flex: 1,
          padding: '20px',
          overflowY: 'auto',
          position: 'relative',
          zIndex: 2,
        }}
      >
        {/* Loading state */}
        {isLoading && !safeBrief && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div className="spinner" style={{ width: 14, height: 14 }} />
              <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Swarm processing...
              </span>
            </div>
            {/* Skeleton lines */}
            {Array.from({ length: 8 }).map((_, i) => (
              <motion.div
                key={i}
                style={{
                  height: '10px',
                  background: 'var(--border)',
                  borderRadius: '4px',
                  width: i % 3 === 2 ? '70%' : '100%',
                }}
                animate={{ opacity: [0.3, 0.7, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
              />
            ))}
          </div>
        )}

        {/* Brief content */}
        {safeBrief && (
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
            >
              <TypewriterText text={safeBrief} speed={6} />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Empty + complete state */}
        {!safeBrief && isComplete && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              No brief generated — no matching trials found.
            </p>
          </div>
        )}

        {/* Idle state */}
        {!safeBrief && !isLoading && !isComplete && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '200px',
              gap: '12px',
            }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <p className="font-mono" style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
              Clinical brief will appear<br />after swarm completes
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
