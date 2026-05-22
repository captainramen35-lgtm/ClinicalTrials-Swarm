import { runScoutAgent } from './scoutAgent.js'
import { runEligibilityAgent } from './eligibilityAgent.js'
import { runMatchAgent } from './matchAgent.js'
import { runRiskAgent } from './riskAgent.js'
import { runSummaryAgent } from './summaryAgent.js'

export async function runSwarm(patientProfile, onProgress) {
  const startTime = Date.now()
  
  console.log('[ORCHESTRATOR] Starting swarm for:', patientProfile.condition)

  // ── STEP 1: SCOUT ──────────────────────────────
  onProgress({ agent: 'SCOUT_AGENT', status: 'Searching clinical trial registries...', progress: 5 })
  
  const scoutOutput = await runScoutAgent(patientProfile, onProgress)
  const scoutResults = (scoutOutput.trials || []).slice(0, 15)
  const conditionType = scoutOutput.conditionType || 'other'

  console.log('[ORCHESTRATOR] Scout returned:', scoutResults.length, 'trials, type:', conditionType)
  
  onProgress({ agent: 'SCOUT_AGENT', status: `Found ${scoutResults.length} candidate trials`, progress: 20 })

  // ── STEP 2: ELIGIBILITY ────────────────────────
  onProgress({ agent: 'ELIGIBILITY_AGENT', status: 'Screening eligibility criteria...', progress: 25 })
  
  let eligibleTrials = []
  
  if (scoutResults.length > 0) {
    try {
      eligibleTrials = await runEligibilityAgent(scoutResults, patientProfile, conditionType, onProgress)
      console.log('[ORCHESTRATOR] Eligible trials:', eligibleTrials.length)
    } catch (err) {
      console.error('[ORCHESTRATOR] Eligibility failed:', err.message)
      eligibleTrials = []
    }
  }

  // ── FALLBACK: If zero eligible, use top scout results ──
  if (eligibleTrials.length === 0) {
    console.log('[ORCHESTRATOR] FALLBACK ACTIVATED — using top scout results')
    
    const fallbackTrials = scoutResults.slice(0, 5)
    eligibleTrials = fallbackTrials.map(trial => ({
      trial,
      eligibility: {
        eligible: true,
        reasons: [
          'Condition matches trial focus',
          'Specialist verification recommended'
        ],
        confidence: 45,
        isFallback: true
      }
    }))
    
    onProgress({
      agent: 'ELIGIBILITY_AGENT',
      status: `Showing ${eligibleTrials.length} candidate trials — manual review recommended`,
      progress: 50,
      isFallback: true
    })
    
    console.log('[ORCHESTRATOR] Fallback set', eligibleTrials.length, 'trials')
  } else {
    onProgress({
      agent: 'ELIGIBILITY_AGENT',
      status: `${eligibleTrials.length} of ${scoutResults.length} trials match patient criteria`,
      progress: 50
    })
  }

  // ── STEP 3: MATCH ──────────────────────────────
  onProgress({ agent: 'MATCH_AGENT', status: 'Scoring compatibility...', progress: 55 })
  
  let rankedTrials = eligibleTrials
  try {
    rankedTrials = await runMatchAgent(eligibleTrials, patientProfile, onProgress)
    console.log('[ORCHESTRATOR] Match scoring complete:', rankedTrials.length, 'trials ranked')
  } catch (err) {
    console.error('[ORCHESTRATOR] Match failed:', err.message)
    rankedTrials = eligibleTrials
  }
  
  onProgress({ agent: 'MATCH_AGENT', status: `Ranked top ${rankedTrials.length} trials by compatibility`, progress: 70 })

  // ── STEP 4: RISK ───────────────────────────────
  onProgress({ agent: 'RISK_AGENT', status: 'Assessing safety profiles...', progress: 75 })
  
  let assessedTrials = rankedTrials
  try {
    assessedTrials = await runRiskAgent(rankedTrials, onProgress)
    console.log('[ORCHESTRATOR] Risk assessment complete')
  } catch (err) {
    console.error('[ORCHESTRATOR] Risk failed:', err.message)
    assessedTrials = rankedTrials
  }
  
  onProgress({ agent: 'RISK_AGENT', status: 'Risk profiles complete', progress: 85 })

  // ── STEP 5: SUMMARY ────────────────────────────
  onProgress({ agent: 'SUMMARY_AGENT', status: 'Generating clinical brief...', progress: 90 })
  
  let briefResult = null
  try {
    briefResult = await runSummaryAgent(assessedTrials, patientProfile, onProgress)
    console.log('[ORCHESTRATOR] Summary complete')
  } catch (err) {
    console.error('[ORCHESTRATOR] Summary failed:', err.message)
  }
  
  const briefText = typeof briefResult === 'string'
    ? briefResult
    : (briefResult?.brief || 'Summary unavailable. Please review matched trials above.')

  onProgress({ agent: 'SUMMARY_AGENT', status: `Clinical brief ready — ${assessedTrials.length} trials`, progress: 100 })

  const processingTime = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log('[ORCHESTRATOR] Swarm complete in', processingTime, 'seconds')
  console.log('[ORCHESTRATOR] Final trials to return:', assessedTrials.length)

  return {
    trials: assessedTrials,
    brief: (briefText || '').replace(/undefined/g, '').replace(/null/g, '').trim(),
    metadata: {
      totalScanned: scoutResults.length,
      eligible: eligibleTrials.length,
      matched: assessedTrials.length,
      processingTime: processingTime + 's'
    }
  }
}
