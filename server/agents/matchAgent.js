import { callGroq, safeParseJSON } from '../utils/groq.js';

const SYSTEM_PROMPT = `You are a clinical trial match scorer.
Score how well this trial fits the patient: 0-100.

CALIBRATION GUIDE:
- Trial targets exact condition + patient qualifies: 70-90
- Trial targets related condition + patient qualifies: 50-70
- Trial is in patient's country or region: +10 bonus
- Trial phase matches patient preference: +5 bonus
- Patient has completed required prior treatments: +10 bonus

NEVER score below 40 for a trial that passed eligibility.
A trial that passed eligibility screening is already a
reasonable match — minimum score is 40.

Output JSON only:
{
  "score": number between 40-95,
  "topReasons": ["2-3 strings explaining the score"]
}`;

/**
 * MATCH AGENT
 * Scores each eligible trial 0-100 for patient compatibility.
 * Returns top 5 sorted by score.
 */
export async function runMatchAgent(eligibleTrials, patientProfile, conditionType, onProgress) {
  // Graceful handling if onProgress was passed in place of conditionType
  if (typeof conditionType === 'function') {
    onProgress = conditionType;
    conditionType = 'other';
  }

  if (!eligibleTrials || eligibleTrials.length === 0) {
    onProgress({ agent: 'match', status: 'No eligible trials to score', progress: 70 });
    return [];
  }

  onProgress({
    agent: 'match',
    status: `Scoring compatibility for ${eligibleTrials.length} eligible trials (${conditionType})...`,
    progress: 52,
  });

  const scoringPromises = eligibleTrials.map(async ({ trial, eligibility }) => {
    const userPrompt = buildMatchPrompt(trial, patientProfile, eligibility);
    try {
      const response = await callGroq(SYSTEM_PROMPT, userPrompt);
      const result = safeParseJSON(response, { score: 50, topReasons: ['Match score unavailable'] });
      let score = result.score || 50;
      if (score < 40) score = 40;
      if (score > 95) score = 95;
      return { trial, eligibility, matchScore: score, matchReasons: result.topReasons || [] };
    } catch (err) {
      console.warn(`[Match] Error scoring ${trial.nctId}:`, err.message);
      return { trial, eligibility, matchScore: 50, matchReasons: ['Scoring error — estimated match'] };
    }
  });

  const scoredTrials = await Promise.all(scoringPromises);

  // Sort by score descending and take top 5
  scoredTrials.sort((a, b) => b.matchScore - a.matchScore);
  const top5 = scoredTrials.slice(0, 5);

  onProgress({
    agent: 'match',
    status: `Ranked top ${top5.length} trials by compatibility`,
    progress: 70,
  });

  return top5;
}

function buildMatchPrompt(trial, patient, eligibility) {
  const trialLocations = trial.locations?.map((l) => `${l.city}, ${l.country}`).join(' | ') || 'Not specified';
  return `
PATIENT:
- Age: ${patient.age}, Gender: ${patient.gender}
- Condition: ${patient.condition}
- Location: ${patient.location}
- Prior Treatments: ${patient.priorTreatments || 'None'}
- Max Travel: ${patient.maxTravelKm || 500}km
- Phase Preference: ${patient.phasePreference || 'Any'}

TRIAL:
- ID: ${trial.nctId}
- Title: ${trial.briefTitle}
- Phase: ${trial.phase}
- Study Type: ${trial.studyType}
- Conditions: ${trial.conditions?.join(', ')}
- Keywords: ${trial.keywords?.join(', ')}
- Locations: ${trialLocations}
- Lead Sponsor: ${trial.leadSponsor} (${trial.sponsorClass})

ELIGIBILITY REASONS (why patient qualifies): ${eligibility?.reasons?.join('; ')}
ELIGIBILITY CONFIDENCE: ${eligibility?.confidence || 'unknown'}%

Score this trial's fit for the patient 0-100. Weight location heavily if patient has travel constraints.
`.trim();
}
