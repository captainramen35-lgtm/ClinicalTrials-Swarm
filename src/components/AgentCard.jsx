import { motion, AnimatePresence } from 'framer-motion';

// SVG Icons for each agent
const AgentIcons = {
  scout: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
      <path d="M11 8v6M8 11h6" />
    </svg>
  ),
  eligibility: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 12l2 2 4-4" />
      <path d="M21 12c0 4.97-4.03 9-9 9S3 16.97 3 12 7.03 3 12 3s9 4.03 9 9z" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2" />
    </svg>
  ),
  match: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      <path d="M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12" />
    </svg>
  ),
  risk: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  summary: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
};

const AGENT_NAMES = {
  scout: 'SCOUT AGENT',
  eligibility: 'ELIGIBILITY AGENT',
  match: 'MATCH AGENT',
  risk: 'RISK AGENT',
  summary: 'SUMMARY AGENT',
};

const AGENT_DESCRIPTIONS = {
  scout: 'Searching trial registries',
  eligibility: 'Parsing inclusion/exclusion criteria',
  match: 'Scoring compatibility',
  risk: 'Assessing safety profiles',
  summary: 'Generating clinical brief',
};

export default function AgentCard({ agentKey, name, status, progress, state }) {
  const displayName = AGENT_NAMES[agentKey] || name;
  const defaultDesc = AGENT_DESCRIPTIONS[agentKey] || '';
  const icon = AgentIcons[agentKey];

  const cardClass = `glass-card agent-card-${state}`;

  const iconBg = {
    pending: 'rgba(72, 79, 88, 0.2)',
    active: 'rgba(0, 212, 255, 0.15)',
    complete: 'rgba(0, 255, 136, 0.12)',
    error: 'rgba(255, 68, 85, 0.15)',
  }[state];

  const iconColor = {
    pending: 'var(--text-muted)',
    active: 'var(--accent-cyan)',
    complete: 'var(--accent-green)',
    error: 'var(--accent-red)',
  }[state];

  return (
    <motion.div
      className={cardClass}
      style={{ padding: '14px 16px', position: 'relative', overflow: 'hidden' }}
      layout
      animate={{
        opacity: state === 'pending' ? 0.45 : 1,
      }}
      transition={{ duration: 0.3 }}
    >
      {/* Active sweep animation */}
      {state === 'active' && (
        <motion.div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.04), transparent)',
            borderRadius: 'inherit',
          }}
          animate={{ x: ['-100%', '200%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Icon */}
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '8px',
            background: iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: iconColor,
            flexShrink: 0,
            transition: 'all 0.3s ease',
          }}
          className={state === 'active' ? 'icon-pulse' : ''}
        >
          {state === 'complete' ? (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </motion.div>
          ) : state === 'error' ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          ) : (
            icon
          )}
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
            <span
              className="font-mono"
              style={{ fontSize: '11px', fontWeight: 600, color: iconColor, letterSpacing: '1px' }}
            >
              {displayName}
            </span>
            {state === 'active' && (
              <span className="status-dot status-dot-active" />
            )}
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={status}
              className="font-mono"
              style={{
                fontSize: '10px',
                color: state === 'pending' ? 'var(--text-muted)' : 'var(--text-secondary)',
                lineHeight: '1.4',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
            >
              {status || defaultDesc}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Spinner or progress */}
        <div style={{ flexShrink: 0 }}>
          {state === 'active' && (
            <div
              className="spinner"
              style={{ width: 16, height: 16 }}
            />
          )}
          {state !== 'active' && state !== 'pending' && (
            <span
              className="font-mono"
              style={{ fontSize: '10px', color: iconColor }}
            >
              {state === 'complete' ? '✓' : '✗'}
            </span>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {state !== 'pending' && (
        <div
          style={{
            marginTop: '10px',
            height: '2px',
            background: 'var(--border)',
            borderRadius: '1px',
            overflow: 'hidden',
          }}
        >
          <motion.div
            style={{
              height: '100%',
              background: state === 'complete'
                ? 'var(--accent-green)'
                : state === 'error'
                ? 'var(--accent-red)'
                : 'linear-gradient(90deg, var(--accent-cyan), var(--accent-teal))',
              borderRadius: '1px',
            }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(progress, 100)}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      )}
    </motion.div>
  );
}
