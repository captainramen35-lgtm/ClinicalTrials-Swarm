import { useEffect, useRef, useState, Component } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSwarm } from '../hooks/useSwarm.js';
import SwarmVisualizer from '../components/SwarmVisualizer.jsx';
import TrialCard from '../components/TrialCard.jsx';
import BriefPanel from '../components/BriefPanel.jsx';
import { db } from '../firebase.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Error Boundary
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '60px', textAlign: 'center' }}>
          <h2 className="font-mono" style={{ color: 'var(--accent-red)', marginBottom: '16px' }}>
            SWARM ENCOUNTERED AN ISSUE
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button className="btn-primary" style={{ maxWidth: '200px', margin: '0 auto' }} onClick={() => window.location.href = '/'}>
            RETRY SWARM
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Animated number counter
function AnimatedCounter({ value, suffix = '', prefix = '' }) {
  const [displayed, setDisplayed] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const start = displayed;
    const end = value || 0;
    if (start === end) return;

    const duration = 600;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value]);

  return <span>{prefix}{displayed.toLocaleString()}{suffix}</span>;
}

// Processing time counter
function ProcessingTimer({ isRunning, finalTime }) {
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (isRunning && !finalTime) {
      startRef.current = Date.now();
      const tick = () => {
        setElapsed(Date.now() - startRef.current);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafRef.current);
    }
  }, [isRunning, finalTime]);

  const ms = finalTime || elapsed;
  const processingTime = typeof ms === 'string'
    ? parseFloat(ms)
    : (typeof ms === 'number' ? Number((ms / 1000).toFixed(1)) : NaN);

  return (
    <span className="font-mono" style={{ color: 'var(--accent-amber)', fontSize: '13px' }}>
      {isNaN(processingTime) ? '—' : processingTime + 's'}
    </span>
  );
}

export default function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const patientProfile = location.state?.patientProfile;
  const [currentProfile, setCurrentProfile] = useState(patientProfile);

  const { agentStatuses, results, isLoading, isComplete, error, globalProgress, startSwarmRun } = useSwarm();

  // Start swarm on mount
  useEffect(() => {
    if (!currentProfile) {
      navigate('/');
      return;
    }
    startSwarmRun(currentProfile);
  }, []);

  // Save results to Firestore when complete
  useEffect(() => {
    if (isComplete && results && db) {
      addDoc(collection(db, 'results'), {
        patientCondition: currentProfile?.condition,
        trialsMatched: results.trials?.length || 0,
        processingTime: results.metadata?.processingTime,
        timestamp: serverTimestamp(),
      }).catch(() => {});
    }
  }, [isComplete, results]);

  const handleTryDemoMode = () => {
    const updated = { ...currentProfile, demoMode: true };
    setCurrentProfile(updated);
    startSwarmRun(updated);
  };

  const statusLabel =
    !isLoading && !isComplete ? 'READY'
    : isComplete ? 'COMPLETE'
    : globalProgress < 20 ? 'SCOUTING'
    : globalProgress < 50 ? 'ANALYZING'
    : globalProgress < 70 ? 'MATCHING'
    : globalProgress < 85 ? 'RISK ASSESSMENT'
    : 'GENERATING BRIEF';

  const statusColor =
    isComplete ? 'var(--accent-green)'
    : error ? 'var(--accent-red)'
    : 'var(--accent-cyan)';

  return (
    <ErrorBoundary>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>

        {/* Background grid */}
        <div className="bg-grid" style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} />

        {/* ─── Top Bar ────────────────────────────────────────────── */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 100,
            background: 'rgba(8,12,16,0.95)',
            backdropFilter: 'blur(16px)',
            borderBottom: '1px solid var(--border)',
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          {/* Back button */}
          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '12px',
              fontFamily: '"IBM Plex Mono", monospace',
              padding: '4px 0',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent-cyan)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            NEW SEARCH
          </button>

          <div style={{ width: '1px', height: '20px', background: 'var(--border)' }} />

          {/* Patient pill */}
          {currentProfile && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '5px 12px',
                background: 'rgba(0,212,255,0.06)',
                border: '1px solid var(--border-active)',
                borderRadius: '100px',
              }}
            >
              {currentProfile.demoMode && (
                <span
                  className="font-mono animate-pulse"
                  style={{
                    fontSize: '9px',
                    color: 'var(--accent-cyan)',
                    background: 'rgba(0,212,255,0.12)',
                    padding: '1px 6px',
                    borderRadius: '4px',
                    border: '1px solid rgba(0,212,255,0.3)',
                    fontWeight: 700,
                  }}
                >
                  ⚡ DEMO
                </span>
              )}
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {currentProfile.age}y {currentProfile.gender}
              </span>
              <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--text-muted)' }} />
              <span className="font-mono" style={{ fontSize: '11px', color: 'var(--accent-cyan)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentProfile.condition}
              </span>
              {currentProfile.location && (
                <>
                  <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--text-muted)' }} />
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {currentProfile.location}
                  </span>
                </>
              )}
            </div>
          )}

          {/* Spacer */}
          <div style={{ flex: 1 }} />

          {/* Live stats */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Trials scanned */}
            <div style={{ textAlign: 'right' }}>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                <AnimatedCounter value={results?.metadata?.totalScanned || 0} />
              </div>
              <div style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '1px', marginTop: '2px' }}>TRIALS SCANNED</div>
            </div>

            <div style={{ width: '1px', height: '28px', background: 'var(--border)' }} />

            {/* Matched */}
            <div style={{ textAlign: 'right' }}>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--accent-green)', lineHeight: 1 }}>
                <AnimatedCounter value={results?.trials?.length || 0} />
              </div>
              <div style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '1px', marginTop: '2px' }}>MATCHED</div>
            </div>

            <div style={{ width: '1px', height: '28px', background: 'var(--border)' }} />

            {/* Time */}
            <div style={{ textAlign: 'right' }}>
              <ProcessingTimer isRunning={isLoading} finalTime={results?.metadata?.processingTime} />
              <div style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '1px', marginTop: '2px' }}>PROCESSING</div>
            </div>

            <div style={{ width: '1px', height: '28px', background: 'var(--border)' }} />

            {/* Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={statusLabel}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="font-mono"
                  style={{ fontSize: '12px', color: statusColor, fontWeight: 600, letterSpacing: '1px' }}
                >
                  {statusLabel}
                </motion.span>
              </AnimatePresence>
              {isLoading && <span className="status-dot status-dot-active" />}
              {isComplete && <span className="status-dot" style={{ background: 'var(--accent-green)', animation: 'none' }} />}
            </div>
          </div>
        </div>

        {/* ─── Error Banner ────────────────────────────────────────── */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              zIndex: 99,
              padding: '12px 24px',
              background: 'rgba(255,68,85,0.1)',
              borderBottom: '1px solid rgba(255,68,85,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span className="font-mono" style={{ fontSize: '13px', color: 'var(--accent-red)', fontWeight: 600 }}>
                ⚠ SWARM ERROR:
              </span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', marginLeft: '8px' }}>
                {error.message}
              </span>
              {error.hint && (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                  — {error.hint}
                </span>
              )}
            </div>
            <button
              onClick={() => startSwarmRun(currentProfile)}
              className="btn-secondary"
              style={{ flexShrink: 0 }}
            >
              RETRY
            </button>
          </motion.div>
        )}

        {/* ─── Main 3-Column Layout ─────────────────────────────── */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '300px 1fr 320px',
            gap: '16px',
            padding: '16px 24px 24px',
            minHeight: 0,
          }}
        >
          {/* Left: Swarm Visualizer */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <SwarmVisualizer
              agentStatuses={agentStatuses}
              isLoading={isLoading}
              isComplete={isComplete}
              globalProgress={globalProgress}
            />
          </div>

          {/* Center: Trial Cards */}
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Section header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '2px' }}>
                MATCHED TRIALS
              </span>
              {results?.trials?.length > 0 && (
                <span className="font-mono" style={{ fontSize: '11px', color: 'var(--accent-green)' }}>
                  {results.trials.length} results
                </span>
              )}
            </div>

            {/* Trial cards */}
            {results?.trials?.map((trialData, i) => (
              <TrialCard key={trialData.trial?.nctId || i} trialData={trialData} index={i} />
            ))}

            {/* Loading skeleton */}
            {isLoading && !results?.trials?.length && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="trial-card animate-pulse"
                    style={{
                      padding: '24px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border)',
                      borderRadius: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    {/* Top Row: Circular Ring + Info */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      {/* Score Ring Skeleton */}
                      <div style={{ width: '58px', height: '58px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', flexShrink: 0 }} />

                      {/* Info lines */}
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '60px' }} />
                          <div style={{ height: '16px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '50px' }} />
                          <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '70px' }} />
                        </div>
                        <div style={{ height: '14px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '90%' }} />
                        <div style={{ height: '14px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '70%' }} />
                      </div>
                    </div>

                    {/* Match Rank Skeleton */}
                    <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '120px', marginTop: '4px' }} />

                    {/* Eligibility Reasons Skeleton */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(0, 255, 136, 0.15)', flexShrink: 0 }} />
                        <div style={{ height: '11px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '80%' }} />
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(0, 255, 136, 0.15)', flexShrink: 0 }} />
                        <div style={{ height: '11px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '75%' }} />
                      </div>
                    </div>

                    {/* Divider */}
                    <div style={{ borderTop: '1px solid var(--border)', marginTop: '6px', paddingTop: '10px', display: 'flex', gap: '12px' }}>
                      <div style={{ height: '11px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '100px' }} />
                      <div style={{ height: '11px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', width: '120px' }} />
                    </div>

                    {/* Risk Badge Skeleton */}
                    <div style={{ height: '24px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '6px', width: '140px', marginTop: '2px' }} />

                    {/* CTA Buttons Skeleton */}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                      <div style={{ flex: 1, height: '32px', background: 'rgba(0, 212, 255, 0.04)', border: '1px solid rgba(0, 212, 255, 0.15)', borderRadius: '6px' }} />
                      <div style={{ width: '36px', height: '32px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: '6px' }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Empty state */}
            {isComplete && !results?.trials?.length && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  textAlign: 'center',
                  padding: '48px 32px',
                  background: 'rgba(255, 255, 255, 0.01)',
                  border: '1px solid rgba(255, 68, 85, 0.15)',
                  borderRadius: '12px',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                {/* SVG */}
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" strokeWidth="1.5" style={{ filter: 'drop-shadow(0 0 8px rgba(255, 68, 85, 0.3))' }}>
                  <circle cx="11" cy="11" r="8" stroke="var(--accent-red)" strokeWidth="1.5" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="var(--accent-red)" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M8 8l6 6M14 8l-6 6" stroke="var(--accent-red)" strokeWidth="2" strokeLinecap="round" />
                </svg>

                {/* Title */}
                <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  NO MATCHING TRIALS FOUND
                </h3>

                {/* Counter & Subtitle */}
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxContent: '360px', lineHeight: '1.6', margin: '0 0 8px 0' }}>
                  The swarm scanned <span className="font-mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{results?.metadata?.totalScanned || 0}</span> trials in the clinical registries, but none successfully passed the strict eligibility screener or matched the specified patient criteria.
                </p>

                {/* Buttons row */}
                <div style={{ display: 'flex', gap: '12px', width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                  {/* Expand Search Criteria button */}
                  <button
                    onClick={() => navigate('/')}
                    className="btn-secondary font-mono"
                    style={{
                      padding: '10px 18px',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M19 12H5M12 5l-7 7 7 7" />
                    </svg>
                    EXPAND CRITERIA
                  </button>

                  {/* Try Demo Mode button */}
                  <button
                    onClick={handleTryDemoMode}
                    className="btn-primary font-mono"
                    style={{
                      padding: '10px 18px',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.5px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'rgba(0, 212, 255, 0.08)',
                      borderColor: 'var(--border-active)',
                      color: 'var(--accent-cyan)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(0, 212, 255, 0.15)';
                      e.currentTarget.style.boxShadow = '0 0 12px rgba(0, 212, 255, 0.2)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(0, 212, 255, 0.08)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    ⚡ TRY DEMO MODE
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Right: Brief Panel */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <BriefPanel
              brief={results?.brief}
              isLoading={isLoading}
              isComplete={isComplete}
              metadata={results?.metadata}
            />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
