import { motion } from 'framer-motion';
import AgentCard from './AgentCard.jsx';

const AGENT_ORDER = ['scout', 'eligibility', 'match', 'risk', 'summary'];

function ConnectorLine({ fromState, toState }) {
  const isActive = fromState === 'complete' || fromState === 'active';
  const isDone = fromState === 'complete';

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        padding: '2px 0',
      }}
    >
      <div
        style={{
          width: '2px',
          height: '20px',
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--border)',
          borderRadius: '1px',
        }}
      >
        <motion.div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            background: isDone
              ? 'var(--accent-green)'
              : isActive
              ? 'linear-gradient(to bottom, var(--accent-cyan), var(--accent-teal))'
              : 'transparent',
            boxShadow: isDone
              ? '0 0 6px rgba(0,255,136,0.5)'
              : isActive
              ? '0 0 6px rgba(0,212,255,0.4)'
              : 'none',
          }}
          initial={{ height: '0%' }}
          animate={{ height: isActive ? '100%' : '0%' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

export default function SwarmVisualizer({ agentStatuses, isLoading, isComplete, globalProgress }) {
  const allComplete = AGENT_ORDER.every((a) => agentStatuses[a]?.state === 'complete');
  const anyActive = AGENT_ORDER.some((a) => agentStatuses[a]?.state === 'active');

  return (
    <div
      className="glass-card scanline-overlay"
      style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '0px', height: '100%' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
        <span
          className={`status-dot ${allComplete ? 'status-dot-active' : anyActive ? 'status-dot-active' : 'status-dot-idle'}`}
        />
        <span className="font-mono" style={{ fontSize: '11px', letterSpacing: '2px', color: 'var(--text-secondary)' }}>
          SWARM STATUS
        </span>
        <div style={{ marginLeft: 'auto' }}>
          {isComplete && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="font-mono"
              style={{ fontSize: '10px', color: 'var(--accent-green)' }}
            >
              ● COMPLETE
            </motion.span>
          )}
          {isLoading && !isComplete && (
            <span className="font-mono" style={{ fontSize: '10px', color: 'var(--accent-cyan)' }}>
              ● ACTIVE
            </span>
          )}
          {!isLoading && !isComplete && (
            <span className="font-mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              ○ STANDBY
            </span>
          )}
        </div>
      </div>

      {/* Global Progress Bar */}
      <div
        style={{
          height: '3px',
          background: 'var(--border)',
          borderRadius: '2px',
          marginBottom: '18px',
          overflow: 'hidden',
        }}
      >
        <motion.div
          style={{
            height: '100%',
            background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-teal), var(--accent-green))',
            borderRadius: '2px',
          }}
          initial={{ width: '0%' }}
          animate={{ width: `${globalProgress}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>

      {/* Agent Cards + Connectors */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0', flex: 1 }}>
        {AGENT_ORDER.map((agentKey, idx) => {
          const status = agentStatuses[agentKey] || { state: 'pending', status: '', progress: 0 };
          const prevState = idx > 0 ? agentStatuses[AGENT_ORDER[idx - 1]]?.state : null;

          return (
            <div key={agentKey}>
              {idx > 0 && (
                <ConnectorLine fromState={agentStatuses[AGENT_ORDER[idx - 1]]?.state} toState={status.state} />
              )}
              <AgentCard
                agentKey={agentKey}
                name={agentKey}
                status={status.status}
                progress={status.progress}
                state={status.state}
              />
            </div>
          );
        })}
      </div>

      {/* Footer stat */}
      <div
        style={{
          marginTop: '18px',
          paddingTop: '14px',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span className="font-mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
          5 SPECIALIZED AGENTS
        </span>
        <span className="font-mono" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
          {Math.round(globalProgress)}% COMPLETE
        </span>
      </div>
    </div>
  );
}
