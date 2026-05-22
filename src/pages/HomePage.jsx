import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import PatientForm from '../components/PatientForm.jsx';
import { db } from '../firebase.js';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';

// Animated hexagonal swarm icon
function SwarmIcon() {
  return (
    <motion.div
      style={{ position: 'relative', width: '90px', height: '90px', margin: '0 auto 32px' }}
      animate={{ rotate: [0, 5, -5, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Center hex */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '28px',
          height: '28px',
          background: 'rgba(0,212,255,0.15)',
          border: '1px solid rgba(0,212,255,0.5)',
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: '10px', height: '10px', background: 'var(--accent-cyan)', borderRadius: '2px' }} />
      </div>

      {/* 5 orbiting dots */}
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i * 72 - 90) * (Math.PI / 180);
        const r = 36;
        const x = 45 + r * Math.cos(angle);
        const y = 45 + r * Math.sin(angle);
        const colors = ['#00d4ff', '#00ff88', '#ffb800', '#ff4455', '#00c9a7'];
        return (
          <motion.div
            key={i}
            style={{
              position: 'absolute',
              left: x - 6,
              top: y - 6,
              width: '12px',
              height: '12px',
              background: colors[i] + '22',
              border: `1px solid ${colors[i]}88`,
              borderRadius: '3px',
            }}
            animate={{
              boxShadow: [
                `0 0 4px ${colors[i]}44`,
                `0 0 10px ${colors[i]}88`,
                `0 0 4px ${colors[i]}44`,
              ],
            }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
          />
        );
      })}

      {/* Connecting lines (SVG) */}
      <svg
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.3 }}
        viewBox="0 0 90 90"
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i * 72 - 90) * (Math.PI / 180);
          const r = 36;
          const x = 45 + r * Math.cos(angle);
          const y = 45 + r * Math.sin(angle);
          return <line key={i} x1="45" y1="45" x2={x} y2={y} stroke="#00d4ff" strokeWidth="0.8" strokeDasharray="3,3" />;
        })}
      </svg>
    </motion.div>
  );
}

// Live search counter from Firestore
function LiveCounter() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    if (!db) return;
    try {
      const q = query(collection(db, 'searches'));
      const unsub = onSnapshot(q, (snap) => setCount(snap.size), () => {});
      return () => unsub();
    } catch {
      return undefined;
    }
  }, []);

  if (count === null) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        background: 'rgba(0,255,136,0.06)',
        border: '1px solid rgba(0,255,136,0.2)',
        borderRadius: '100px',
        marginTop: '28px',
      }}
    >
      <span className="status-dot status-dot-active" />
      <span className="font-mono" style={{ fontSize: '12px', color: 'var(--accent-green)' }}>
        {count.toLocaleString()} searches run
      </span>
    </motion.div>
  );
}

export default function HomePage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Animated grid background */}
      <div
        className="bg-grid"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Radial glow — left */}
      <div
        style={{
          position: 'fixed',
          top: '20%',
          left: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(0,212,255,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Radial glow — right */}
      <div
        style={{
          position: 'fixed',
          bottom: '10%',
          right: '-10%',
          width: '400px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(0,201,167,0.05) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* ─── LEFT: HERO ─────────────────────────────────────────────── */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '60px 56px',
          borderRight: '1px solid var(--border)',
        }}
      >
        <SwarmIcon />

        {/* Tag */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          style={{ marginBottom: '20px' }}
        >
          <span
            className="font-mono"
            style={{
              fontSize: '11px',
              color: 'var(--accent-cyan)',
              letterSpacing: '3px',
              padding: '5px 14px',
              border: '1px solid var(--border-active)',
              borderRadius: '100px',
              background: 'rgba(0,212,255,0.06)',
            }}
          >
            AI AGENT SWARM · CLINICAL TRIAL MATCHING
          </span>
        </motion.div>

        {/* Main title */}
        <motion.h1
          className="font-display"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            fontSize: 'clamp(36px, 4vw, 56px)',
            fontWeight: 700,
            lineHeight: 1.05,
            marginBottom: '20px',
            letterSpacing: '-1px',
          }}
        >
          <span style={{ color: 'var(--text-primary)' }}>CLINICAL</span>
          <br />
          <span
            style={{
              background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-teal) 60%, var(--accent-green) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            TRIAL MATCH
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          className="font-mono"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '32px', lineHeight: 1.7 }}
        >
          5 agents. 1 patient. The right trial.
        </motion.p>

        {/* Feature pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '24px' }}
        >
          {[
            { icon: '🔭', text: 'Scout', desc: 'ClinicalTrials.gov' },
            { icon: '🧬', text: 'Eligibility', desc: 'Medical NLP' },
            { icon: '🎯', text: 'Match', desc: '0–100 Scoring' },
            { icon: '⚠️', text: 'Risk', desc: 'Safety Assessment' },
            { icon: '📋', text: 'Summary', desc: 'Doctor Brief' },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.08 }}
              style={{
                padding: '8px 14px',
                background: 'rgba(22,27,34,0.8)',
                border: '1px solid var(--border)',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '14px' }}>{item.icon}</span>
              <div>
                <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: 600 }}>
                  {item.text}
                </span>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '6px' }}>
                  {item.desc}
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          style={{ display: 'flex', gap: '32px', marginBottom: '24px' }}
        >
          {[
            { value: '470K+', label: 'Trials Indexed' },
            { value: '<60s', label: 'Per Analysis' },
            { value: '5', label: 'Specialized Agents' },
          ].map((stat, i) => (
            <div key={i}>
              <div className="font-display" style={{ fontSize: '22px', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>

        <LiveCounter />

        {/* Bottom label */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          style={{ marginTop: '24px', fontSize: '11px', color: 'var(--text-muted)' }}
        >
          Built for oncologists, specialists &amp; patients with serious diagnoses.<br />
          Powered by Groq LLaMA 3.3-70B + ClinicalTrials.gov API.
        </motion.p>
      </div>

      {/* ─── RIGHT: FORM ─────────────────────────────────────────────── */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'stretch',
          padding: '40px',
        }}
      >
        <div style={{ width: '100%', maxWidth: '480px', margin: '0 auto' }}>
          <PatientForm />
        </div>
      </div>
    </div>
  );
}
