import { motion } from 'framer-motion';
import { useState } from 'react';
import RiskBadge from './RiskBadge.jsx';

function ScoreRing({ score, size = 60 }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? 'var(--accent-cyan)' : score >= 60 ? 'var(--accent-amber)' : 'var(--accent-red)';

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size}>
        {/* Background ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="4"
        />
        {/* Score ring */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
          style={{ transform: 'rotate(-90deg)', transformOrigin: 'center', filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      {/* Score number */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <motion.span
          className="font-mono"
          style={{ fontSize: '13px', fontWeight: 700, color, lineHeight: 1 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          {score}
        </motion.span>
        <span className="font-mono" style={{ fontSize: '7px', color: 'var(--text-muted)', marginTop: '1px' }}>
          /100
        </span>
      </div>
    </div>
  );
}

function PhaseBadge({ phase }) {
  const cleaned = phase?.replace('PHASE', '')?.trim() || 'N/A';
  const className =
    cleaned === '1' ? 'phase-1' :
    cleaned === '2' ? 'phase-2' :
    cleaned === '3' ? 'phase-3' :
    cleaned === '4' ? 'phase-4' : 'phase-na';

  return (
    <span
      className={`font-mono ${className}`}
      style={{
        padding: '3px 8px',
        borderRadius: '4px',
        fontSize: '10px',
        fontWeight: 600,
        border: '1px solid',
        letterSpacing: '0.5px',
      }}
    >
      PHASE {cleaned}
    </span>
  );
}

export default function TrialCard({ trialData, index = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const { trial, matchScore = 0, eligibility = {}, risk = {} } = trialData;

  if (!trial) return null;

  const location = trial.locations?.[0];
  const locationStr = location
    ? `${location.facility ? location.facility + ', ' : ''}${location.city || ''}, ${location.country || ''}`
    : 'Location not specified';

  const reasons = eligibility?.reasons || [];
  const matchReasons = trialData.matchReasons || [];

  return (
    <motion.div
      className="trial-card"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.12, ease: 'easeOut' }}
      layout
    >
      {/* Top Row: NCT ID + Phase + Score */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
        {/* Score Ring */}
        <ScoreRing score={matchScore} size={58} />

        {/* Trial info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
            <span
              className="font-mono"
              style={{ fontSize: '10px', color: 'var(--accent-cyan)', letterSpacing: '1px' }}
            >
              {trial.nctId}
            </span>
            <PhaseBadge phase={trial.phase} />
            {trial.isLocalTrial && (
              <span
                className="font-mono"
                style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontSize: '9px',
                  fontWeight: 700,
                  border: '1px solid rgba(0, 212, 255, 0.3)',
                  background: 'rgba(0, 212, 255, 0.08)',
                  color: 'var(--accent-cyan)',
                  letterSpacing: '0.5px',
                }}
              >
                🇮🇳 India Trial
              </span>
            )}
            <span
              className="font-mono animate-pulse"
              style={{
                padding: '2px 8px',
                borderRadius: '4px',
                fontSize: '9px',
                fontWeight: 700,
                border: '1px solid',
                letterSpacing: '0.5px',
                color: eligibility.isFallback ? 'var(--accent-amber)' : 'var(--accent-green)',
                borderColor: eligibility.isFallback ? 'rgba(255, 184, 0, 0.3)' : 'rgba(0, 255, 136, 0.3)',
                background: eligibility.isFallback ? 'rgba(255, 184, 0, 0.08)' : 'rgba(0, 255, 136, 0.08)',
              }}
            >
              {eligibility.isFallback ? 'MANUAL REVIEW RECOMMENDED' : 'ELIGIBLE'}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              {trial.studyType === 'INTERVENTIONAL' ? 'Interventional' : trial.studyType}
            </span>
          </div>
          <h3
            className="font-sora"
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              lineHeight: '1.4',
              display: '-webkit-box',
              WebkitLineClamp: expanded ? 'unset' : 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {trial.briefTitle}
          </h3>
        </div>
      </div>

      {/* Match Rank */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
        <span
          className="font-mono"
          style={{
            fontSize: '10px',
            color: matchScore >= 80 ? 'var(--accent-cyan)' : matchScore >= 60 ? 'var(--accent-amber)' : 'var(--text-secondary)',
          }}
        >
          {matchScore >= 80 ? '● EXCELLENT MATCH' : matchScore >= 60 ? '● GOOD MATCH' : '● MODERATE MATCH'}
        </span>
      </div>

      {/* Eligibility reasons */}
      {reasons.slice(0, 2).map((r, i) => (
        <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '4px', alignItems: 'flex-start' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2.5" strokeLinecap="round" style={{ flexShrink: 0, marginTop: '2px' }}>
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{r}</span>
        </div>
      ))}

      {/* Location + Sponsor */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginTop: '12px',
          paddingTop: '10px',
          borderTop: '1px solid var(--border)',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{locationStr}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeLinecap="round">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
          </svg>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {trial.leadSponsor}
          </span>
        </div>
      </div>

      {/* Risk Badge */}
      <div style={{ marginTop: '10px' }}>
        <RiskBadge
          riskLevel={risk?.riskLevel || 'MEDIUM'}
          sponsorCredibility={risk?.sponsorCredibility || 'UNKNOWN'}
        />
      </div>

      {/* Risk Flags */}
      {risk?.flags?.length > 0 && (
        <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {risk.flags.slice(0, 2).map((flag, i) => (
            <span
              key={i}
              style={{
                fontSize: '10px',
                color: 'var(--accent-amber)',
                background: 'rgba(255,184,0,0.08)',
                border: '1px solid rgba(255,184,0,0.2)',
                borderRadius: '4px',
                padding: '2px 6px',
                fontFamily: '"IBM Plex Mono", monospace',
              }}
            >
              ⚠ {flag}
            </span>
          ))}
        </div>
      )}

      {/* CTA */}
      <div style={{ marginTop: '14px', display: 'flex', gap: '8px' }}>
        <a
          href={trial.clinicalTrialsUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '8px 14px',
            background: 'rgba(0,212,255,0.08)',
            border: '1px solid var(--border-active)',
            borderRadius: '6px',
            color: 'var(--accent-cyan)',
            fontSize: '11px',
            fontFamily: '"IBM Plex Mono", monospace',
            fontWeight: 500,
            textDecoration: 'none',
            transition: 'all 0.2s',
            letterSpacing: '0.5px',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(0,212,255,0.15)';
            e.currentTarget.style.boxShadow = '0 0 12px rgba(0,212,255,0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(0,212,255,0.08)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          VIEW FULL TRIAL
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>

        <button
          onClick={() => setExpanded((v) => !v)}
          style={{
            padding: '8px 12px',
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            color: 'var(--text-secondary)',
            fontSize: '11px',
            fontFamily: '"IBM Plex Mono", monospace',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-active)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          {expanded ? '▲' : '▼'}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}
        >
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '10px' }}>
            {trial.description}
          </p>
          {trial.conditions?.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {trial.conditions.slice(0, 4).map((c, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid var(--border)',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    fontFamily: '"IBM Plex Mono", monospace',
                  }}
                >
                  {c}
                </span>
              ))}
            </div>
          )}
          {trial.locations?.length > 1 && (
            <div style={{ marginTop: '10px' }}>
              <p className="font-mono" style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '6px', letterSpacing: '1px' }}>
                ALL LOCATIONS:
              </p>
              {trial.locations.map((loc, i) => (
                <p key={i} style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '2px' }}>
                  • {loc.facility}, {loc.city}, {loc.country}
                </p>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
