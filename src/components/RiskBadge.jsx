export default function RiskBadge({ riskLevel = 'MEDIUM', sponsorCredibility = 'UNKNOWN', compact = false }) {
  const config = {
    LOW: {
      label: 'LOW RISK',
      bg: 'rgba(0, 255, 136, 0.1)',
      border: 'rgba(0, 255, 136, 0.3)',
      color: 'var(--accent-green)',
      icon: (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ),
    },
    MEDIUM: {
      label: 'MED RISK',
      bg: 'rgba(255, 184, 0, 0.1)',
      border: 'rgba(255, 184, 0, 0.3)',
      color: 'var(--accent-amber)',
      icon: (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      ),
    },
    HIGH: {
      label: 'HIGH RISK',
      bg: 'rgba(255, 68, 85, 0.1)',
      border: 'rgba(255, 68, 85, 0.3)',
      color: 'var(--accent-red)',
      icon: (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      ),
    },
  };

  const credConfig = {
    VERIFIED: { label: 'VERIFIED SPONSOR', color: 'var(--accent-green)' },
    UNKNOWN: { label: 'SPONSOR UNVERIFIED', color: 'var(--text-muted)' },
    CAUTION: { label: 'SPONSOR: REVIEW', color: 'var(--accent-amber)' },
  };

  const risk = config[riskLevel] || config.MEDIUM;
  const cred = credConfig[sponsorCredibility] || credConfig.UNKNOWN;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
      {/* Risk pill */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: compact ? '3px 8px' : '4px 10px',
          background: risk.bg,
          border: `1px solid ${risk.border}`,
          borderRadius: '100px',
          color: risk.color,
          fontSize: compact ? '9px' : '10px',
          fontFamily: '"IBM Plex Mono", monospace',
          fontWeight: 600,
          letterSpacing: '0.5px',
        }}
      >
        {risk.icon}
        {risk.label}
      </div>

      {/* Sponsor credibility */}
      {!compact && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 10px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border)',
            borderRadius: '100px',
            color: cred.color,
            fontSize: '10px',
            fontFamily: '"IBM Plex Mono", monospace',
            letterSpacing: '0.3px',
          }}
        >
          {sponsorCredibility === 'VERIFIED' && (
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          )}
          {cred.label}
        </div>
      )}
    </div>
  );
}
