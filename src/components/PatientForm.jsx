import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { db } from '../firebase.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const PHASE_OPTIONS = ['Phase 1', 'Phase 2', 'Phase 3', 'Any'];

export default function PatientForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    age: '',
    gender: 'Female',
    condition: '',
    location: '',
    priorTreatments: '',
    phasePreference: ['Any'],
    maxTravelKm: 300,
    demoMode: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGender = (g) => setForm((f) => ({ ...f, gender: g }));

  const togglePhase = (phase) => {
    setForm((f) => {
      if (phase === 'Any') return { ...f, phasePreference: ['Any'] };
      const filtered = f.phasePreference.filter((p) => p !== 'Any');
      if (filtered.includes(phase)) {
        const removed = filtered.filter((p) => p !== phase);
        return { ...f, phasePreference: removed.length ? removed : ['Any'] };
      }
      return { ...f, phasePreference: [...filtered, phase] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.condition.trim() || !form.age) return;
    setIsSubmitting(true);

    // Save to Firestore if configured
    try {
      if (db) {
        await addDoc(collection(db, 'searches'), {
          ...form,
          timestamp: serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn('[Firebase] Could not save search:', err.message);
    }

    // Navigate to results with patient profile in state
    navigate('/results', { state: { patientProfile: form } });
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="glass-card h-full flex flex-col"
      style={{ padding: '28px', overflow: 'auto' }}
    >
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <p className="font-mono" style={{ fontSize: '11px', color: 'var(--accent-cyan)', letterSpacing: '2px', marginBottom: '6px' }}>
          PATIENT PROFILE
        </p>
        <h2 className="font-display" style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Configure Search Parameters
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Enter patient details to deploy the agent swarm
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px', flex: 1 }}>
        {/* Age + Gender */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div>
            <label className="form-label">Patient Age</label>
            <input
              id="patient-age"
              type="number"
              min="1"
              max="100"
              placeholder="e.g. 34"
              className="form-input"
              value={form.age}
              onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="form-label">Gender</label>
            <div className="seg-control">
              {['Male', 'Female', 'Other'].map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`seg-option ${form.gender === g ? 'active' : ''}`}
                  onClick={() => handleGender(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Condition */}
        <div>
          <label className="form-label">Primary Condition</label>
          <input
            id="patient-condition"
            type="text"
            placeholder="e.g. Stage 2 Breast Cancer"
            className="form-input"
            value={form.condition}
            onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value }))}
            required
          />
        </div>

        {/* Location */}
        <div>
          <label className="form-label">Patient Location</label>
          <input
            id="patient-location"
            type="text"
            placeholder="e.g. Mumbai, India"
            className="form-input"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          />
        </div>

        {/* Prior Treatments */}
        <div>
          <label className="form-label">Prior Treatments</label>
          <textarea
            id="patient-prior-treatments"
            placeholder="e.g. Completed chemotherapy, surgery in Jan 2024"
            className="form-input"
            rows={3}
            value={form.priorTreatments}
            onChange={(e) => setForm((f) => ({ ...f, priorTreatments: e.target.value }))}
            style={{ resize: 'vertical', minHeight: '70px' }}
          />
        </div>

        {/* Phase Preference */}
        <div>
          <label className="form-label">Trial Phase Preference</label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '2px' }}>
            {PHASE_OPTIONS.map((phase) => (
              <button
                key={phase}
                type="button"
                className={`phase-pill ${form.phasePreference.includes(phase) ? 'selected' : ''}`}
                onClick={() => togglePhase(phase)}
              >
                {phase}
              </button>
            ))}
          </div>
        </div>

        {/* Travel Distance */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <label className="form-label" style={{ margin: 0 }}>Max Travel Distance</label>
            <span className="font-mono" style={{ fontSize: '12px', color: 'var(--accent-cyan)' }}>
              {form.maxTravelKm === 500 ? 'Unlimited' : `${form.maxTravelKm} km`}
            </span>
          </div>
          <input
            id="patient-travel"
            type="range"
            min="0"
            max="500"
            step="25"
            value={form.maxTravelKm}
            onChange={(e) => setForm((f) => ({ ...f, maxTravelKm: parseInt(e.target.value) }))}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Local only</span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Anywhere</span>
          </div>
        </div>

        {/* Bottom Row: Demo Switch + Deploy Button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginTop: 'auto' }}>
          {/* Demo Mode Toggle */}
          <div
            id="demo-mode-toggle"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}
            onClick={() => setForm(f => ({ ...f, demoMode: !f.demoMode }))}
          >
            <div style={{
              width: '36px',
              height: '20px',
              borderRadius: '10px',
              background: form.demoMode ? 'rgba(0, 212, 255, 0.2)' : 'rgba(255, 255, 255, 0.08)',
              border: form.demoMode ? '1px solid var(--accent-cyan)' : '1px solid var(--border)',
              position: 'relative',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              padding: '0 2px'
            }}>
              <div style={{
                width: '14px',
                height: '14px',
                borderRadius: '50%',
                background: form.demoMode ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                position: 'absolute',
                left: form.demoMode ? '18px' : '3px',
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: form.demoMode ? '0 0 8px var(--accent-cyan)' : 'none'
              }} />
            </div>
            <span className="font-sora" style={{ fontSize: '12px', fontWeight: 600, color: form.demoMode ? 'var(--accent-cyan)' : 'var(--text-secondary)', letterSpacing: '0.5px' }}>
              ⚡ Demo Mode
            </span>
          </div>

          <button
            id="deploy-swarm-btn"
            type="submit"
            className="btn-primary"
            disabled={isSubmitting || !form.condition || !form.age}
            style={{ margin: 0, flex: 1 }}
          >
            {isSubmitting ? (
              <>
                <div className="spinner" style={{ width: 16, height: 16 }} />
                INITIALIZING...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
                DEPLOY SWARM →
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
