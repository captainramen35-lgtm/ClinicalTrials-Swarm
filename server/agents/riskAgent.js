import { callGroq, safeParseJSON } from '../utils/groq.js';

const SYSTEM_PROMPT = `You are a clinical trial safety officer and risk assessor.
Assess the risk profile of clinical trials for patients.
Consider: trial phase (Phase 1 = highest risk), sponsor credibility, study design, known adverse events.
ALWAYS respond with valid JSON only.
Output format: { "riskLevel": "LOW"|"MEDIUM"|"HIGH", "riskScore": 0-100, "flags": ["flag1", "flag2"], "sponsorCredibility": "VERIFIED"|"UNKNOWN"|"CAUTION" }
Phase 1 = riskScore 60-90, Phase 2 = 30-60, Phase 3 = 10-40, Phase 4 = 5-20.
Industry sponsors (pharma companies) = VERIFIED. Government = VERIFIED. Unknown = CAUTION.`;

/**
 * RISK AGENT
 * Assesses safety risk for each top trial.
 * Runs in parallel.
 */
export async function runRiskAgent(topTrials, conditionType, onProgress) {
  // Graceful handling if onProgress was passed in place of conditionType
  if (typeof conditionType === 'function') {
    onProgress = conditionType;
    conditionType = 'other';
  }

  if (!topTrials || topTrials.length === 0) {
    onProgress({ agent: 'risk', status: 'No trials to assess', progress: 85 });
    return [];
  }

  onProgress({
    agent: 'risk',
    status: `Assessing risk profiles for ${topTrials.length} trials (${conditionType})...`,
    progress: 72,
  });

  const riskPromises = topTrials.map(async (trialData) => {
    const { trial } = trialData;
    const userPrompt = buildRiskPrompt(trial);
    try {
      const response = await callGroq(SYSTEM_PROMPT, userPrompt);
      const result = safeParseJSON(response, {
        riskLevel: 'MEDIUM',
        riskScore: 50,
        flags: ['Risk data unavailable'],
        sponsorCredibility: 'UNKNOWN',
      });
      return {
        ...trialData,
        risk: {
          riskLevel: result.riskLevel || 'MEDIUM',
          riskScore: result.riskScore || 50,
          flags: result.flags || [],
          sponsorCredibility: result.sponsorCredibility || 'UNKNOWN',
        },
      };
    } catch (err) {
      console.warn(`[Risk] Error for ${trial.nctId}:`, err.message);
      return {
        ...trialData,
        risk: { riskLevel: 'MEDIUM', riskScore: 50, flags: ['Risk assessment error'], sponsorCredibility: 'UNKNOWN' },
      };
    }
  });

  const assessedTrials = await Promise.all(riskPromises);

  onProgress({
    agent: 'risk',
    status: `Risk profiles complete — ${assessedTrials.filter((t) => t.risk.riskLevel === 'LOW').length} LOW, ${assessedTrials.filter((t) => t.risk.riskLevel === 'MEDIUM').length} MEDIUM, ${assessedTrials.filter((t) => t.risk.riskLevel === 'HIGH').length} HIGH`,
    progress: 85,
  });

  return assessedTrials;
}

function buildRiskPrompt(trial) {
  return `
TRIAL TO ASSESS:
- NCT ID: ${trial.nctId}
- Title: ${trial.briefTitle}
- Phase: ${trial.phase}
- Study Type: ${trial.studyType}
- Lead Sponsor: ${trial.leadSponsor}
- Sponsor Class: ${trial.sponsorClass}
- Conditions: ${trial.conditions?.join(', ')}
- Keywords: ${trial.keywords?.join(', ')}
- Start Date: ${trial.startDate}
- Expected Completion: ${trial.completionDate}

Brief Description: ${trial.description?.substring(0, 400) || 'Not provided'}

Assess the risk of this trial for a patient. 
Flag any concerns about: experimental nature (Phase 1), unproven combinations, sponsor credibility, study design risks.
`.trim();
}
