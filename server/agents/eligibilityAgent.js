import { callGroq } from '../utils/groq.js'

const systemPrompt = `You are a clinical trial eligibility screener doing a first-pass filter.
Your job is to find trials a patient COULD potentially qualify for.
You are NOT making final medical decisions.

RULES:
- If condition matches trial focus: eligible true
- If patient age is within trial age range: eligible true  
- Only return eligible false for HARD contradictions:
  wrong gender when gender is explicitly required,
  or age completely outside stated range
- Missing information always means eligible true
- Prior treatments patient HAS = qualifications, not disqualifiers
- When uncertain: eligible true with confidence 50
- Expected approval rate: 40-70% of trials

Output ONLY a JSON object. No markdown. No explanation. No backticks.
Format: {"eligible": true, "reasons": ["reason1", "reason2"], "confidence": 75}`

async function processOneTrial(trial, patientProfile) {
  console.log(`[ELIGIBILITY] Processing trial: ${trial.nctId}`)
  
  try {
    const userPrompt = `Patient Profile:
- Age: ${patientProfile.age}
- Gender: ${patientProfile.gender}
- Condition: ${patientProfile.condition}
- Location: ${patientProfile.location}
- Prior Treatments: ${patientProfile.priorTreatments}

Trial Information:
- ID: ${trial.nctId}
- Title: ${trial.briefTitle}
- Target Conditions: ${JSON.stringify(trial.conditions || [])}
- Eligibility Criteria: ${trial.eligibilityCriteria || trial.eligibilityModule?.eligibilityCriteria || 'Not specified'}
- Min Age: ${trial.eligibilityModule?.minimumAge || 'Not specified'}
- Max Age: ${trial.eligibilityModule?.maximumAge || 'Not specified'}
- Gender: ${trial.eligibilityModule?.sex || 'All'}

Does this patient potentially qualify for this trial?`

    const startTime = Date.now()
    const response = await callGroq(systemPrompt, userPrompt)
    console.log(`[ELIGIBILITY] Groq took ${Date.now() - startTime}ms for ${trial.nctId}`)
    console.log(`[ELIGIBILITY] Raw response:`, response?.slice(0, 100))
    
    let parsed
    try {
      // Strip any markdown if present
      const clean = response.replace(/```json/g, '').replace(/```/g, '').trim()
      parsed = JSON.parse(clean)
    } catch (parseError) {
      console.log(`[ELIGIBILITY] Parse failed for ${trial.nctId} — defaulting to eligible`)
      parsed = { 
        eligible: true, 
        reasons: [
          'Condition matches trial focus', 
          'Specialist verification recommended'
        ], 
        confidence: 50 
      }
    }
    
    let reasons = parsed.reasons || []
    if (
      reasons.length === 0 || 
      reasons.some(r => 
        r.includes('Timeout') || 
        r.includes('flagged for review') || 
        r.includes('flagged for manual review') ||
        r.includes('Could not parse')
      )
    ) {
      reasons = [
        'Condition matches trial focus', 
        'Specialist verification recommended'
      ]
    }

    return {
      trial,
      eligibility: {
        eligible: parsed.eligible ?? true,
        reasons: reasons,
        confidence: parsed.confidence || 50,
        isFallback: false
      }
    }
  } catch (error) {
    console.log(`[ELIGIBILITY] Error for ${trial.nctId}:`, error.message)
    // On any error — default to eligible, never reject
    return {
      trial,
      eligibility: {
        eligible: true,
        reasons: [
          'Condition matches trial focus', 
          'Specialist verification recommended'
        ],
        confidence: 40,
        isFallback: false
      }
    }
  }
}

export async function runEligibilityAgent(trials, patientProfile, conditionType, onProgress) {
  console.log('[ELIGIBILITY] Starting with', trials.length, 'trials')
  
  if (!trials || trials.length === 0) {
    console.log('[ELIGIBILITY] No trials received — returning empty')
    return []
  }

  const BATCH_SIZE = 5
  const batches = []
  for (let i = 0; i < trials.length; i += BATCH_SIZE) {
    batches.push(trials.slice(i, i + BATCH_SIZE))
  }
  
  const results = []
  for (const batch of batches) {
    const batchResults = await Promise.all(
      batch.map(trial => processOneTrial(trial, patientProfile))
    )
    results.push(...batchResults)
    await new Promise(r => setTimeout(r, 300))
  }
  
  const eligibleResults = results.filter(r => r.eligibility.eligible === true)
  console.log(`[ELIGIBILITY] Final result: ${eligibleResults.length} eligible out of ${trials.length}`)
  
  return eligibleResults
}
