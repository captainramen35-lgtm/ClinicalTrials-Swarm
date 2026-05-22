import { callGroq } from '../utils/groq.js';

const getSummarySystemPrompt = (conditionType, age) => {
  const ageNum = parseInt(age, 10);
  const isPediatric = !isNaN(ageNum) && ageNum < 18;

  let prompt = `You are a medical research assistant writing clinical briefs.
Condition type: ${conditionType}
Patient age: ${age}

Write a brief appropriate for this cohort:`;

  if (isPediatric) {
    prompt += `\n- Since the patient is pediatric (age < 18), address the brief to parents/guardians, and use clear non-technical language alongside clinical terms.`;
  } else if (conditionType === 'rare_disease' || conditionType === 'genetic') {
    prompt += `\n- Since this is a rare/genetic disease, acknowledge limited trial availability and emphasize the importance of each option found.`;
  } else if (conditionType === 'common_cancer') {
    prompt += `\n- Since this is a common cancer, focus on differentiating between trial options and highlight which aligns best with treatment history.`;
  } else {
    prompt += `\n- Use a standard clinical professional tone.`;
  }

  prompt += `

RULES:
1. Fix all section headers:
   - 'PATIENT PROFILE INFORMATION'
   - 'PATIENT MATCHED TRIALS' (strictly do not write 'PTIENT')
   - 'TRIAL DETAILS'
   - 'RISK ASSESSMENT'
   - 'RECOMMENDED ACTION'
2. No 'undefined', no 'null', no underscores, no markdown headers (##) — use plain text formatting with ALL-CAPS labels.
3. Keep the brief concise, direct, and professional. Structure it clearly.`;

  return prompt;
};

/**
 * SUMMARY AGENT
 * Generates a comprehensive clinical brief for all top matched trials.
 * Single Groq call with all trial data.
 */
export async function runSummaryAgent(rankedTrials, patientProfile, conditionType, onProgress) {
  // Graceful handling if onProgress was passed in place of conditionType
  if (typeof conditionType === 'function') {
    onProgress = conditionType;
    conditionType = 'other';
  }

  if (onProgress) {
    onProgress({
      agent: 'summary',
      status: 'Generating clinical brief...',
      progress: 90,
    });
  }

  if (!rankedTrials || rankedTrials.length === 0) {
    if (onProgress) {
      onProgress({ agent: 'summary', status: 'No trials matched', progress: 100 });
    }
    return 'No matching trials found for this patient profile.';
  }

  const trialsText = rankedTrials.map(t => {
    const title = t.trial?.briefTitle || "Untitled Trial";
    const nctId = t.trial?.nctId || "NCT-UNKNOWN";
    const whyQualify = t.eligibility?.reasons?.join(", ") || "Condition aligns with trial focus";
    const riskLevel = t.risk?.riskLevel || "UNKNOWN";
    return `${title}, ${nctId}, ${whyQualify}, ${riskLevel}`;
  }).join('\n');

  const systemPrompt = "You are a medical assistant writing clinical briefs for a doctor.";
  const userPrompt = `Write a concise clinical brief for a doctor.
Patient: ${patientProfile?.age || 'N/A'}, ${patientProfile?.gender || 'N/A'}, ${patientProfile?.condition || 'N/A'}, ${patientProfile?.location || 'N/A'}
Prior treatments: ${patientProfile?.priorTreatments || 'None'}

Matched trials:
${trialsText}

Format as plain readable text with clear sections.
No JSON. No markdown. No raw objects.`;

  try {
    const summaryText = await callGroq(systemPrompt, userPrompt);
    
    // Safety check to ensure we do not return raw JSON
    if (
      !summaryText ||
      summaryText.trim().startsWith('{') ||
      summaryText.includes('{"eligible":') ||
      summaryText.includes('Timeout') ||
      summaryText.includes('"reasons":')
    ) {
      throw new Error('Timeout or JSON response received instead of brief text');
    }

    const brief = summaryText
      .replace(/undefined/g, "")
      .replace(/null/g, "")
      .replace(/\s+\./g, ".")
      .trim();

    if (onProgress) {
      onProgress({
        agent: 'summary',
        status: `Clinical brief ready — ${rankedTrials.length} trials summarized`,
        progress: 100,
      });
    }

    return brief;
  } catch (err) {
    console.error('[Summary] Error calling Groq:', err.message);
    
    const fallbackBrief = `CLINICAL BRIEF FOR DOCTOR

Patient: ${patientProfile?.age || 'N/A'}, ${patientProfile?.gender || 'N/A'}, ${patientProfile?.condition || 'N/A'}, ${patientProfile?.location || 'N/A'}
Prior treatments: ${patientProfile?.priorTreatments || 'None'}

Matched trials:
${rankedTrials.map(t => `- ${t.trial?.briefTitle || 'Untitled Trial'} (${t.trial?.nctId || 'NCT-UNKNOWN'}): ${t.eligibility?.reasons?.join(', ') || 'Matches condition'}. Risk level: ${t.risk?.riskLevel || 'UNKNOWN'}.`).join('\n')}

Recommendation: Please review these trials with the patient for potential recruitment.`;

    if (onProgress) {
      onProgress({ agent: 'summary', status: 'Brief generated (fallback mode)', progress: 100 });
    }
    return fallbackBrief;
  }
}

function buildSummaryPrompt(trials, patient) {
  const trialSummaries = trials.map((t, idx) => {
    const { trial, matchScore, eligibility, risk } = t;
    
    // Apply exact null-safe fallbacks requested
    const briefTitle = trial?.briefTitle || "Untitled Trial";
    const nctId = trial?.nctId || "NCT-UNKNOWN";
    const phase = trial?.phase || "Phase Not Specified";
    const reasons = eligibility?.reasons?.join(", ") || "See trial details";
    const riskLevel = risk?.riskLevel || "UNKNOWN";
    const score = matchScore || 0;
    
    const leadSponsor = trial?.leadSponsor || "Unknown Sponsor";
    const clinicalTrialsUrl = trial?.clinicalTrialsUrl || "https://clinicaltrials.gov";
    const riskFlags = risk?.flags?.slice(0, 2).join('; ') || 'None';
    const locations = trial?.locations?.slice(0, 2).map((l) => `${l.facility || 'Facility'}, ${l.city || 'City'}`).join(' | ') || 'India';

    return `
TRIAL ${idx + 1}:
- ID: ${nctId}
- Title: ${briefTitle}
- Phase: ${phase}
- Match Score: ${score}/100
- Risk Level: ${riskLevel}
- Sponsor: ${leadSponsor}
- Locations: ${locations}
- Why Patient Qualifies: ${reasons}
- Risk Flags: ${riskFlags}
- URL: ${clinicalTrialsUrl}
`.trim();
  }).join('\n\n');

  return `
PATIENT PROFILE:
Age: ${patient?.age || 'N/A'} | Gender: ${patient?.gender || 'N/A'} | Condition: ${patient?.condition || 'N/A'}
Location: ${patient?.location || 'N/A'} | Prior Treatments: ${patient?.priorTreatments || 'None'}

MATCHED TRIALS (${trials?.length || 0} total):
${trialSummaries}

Write a concise clinical brief. For EACH trial include:
1. Trial name and ID
2. Why this specific patient qualifies (2-3 sentences)
3. Key risk or safety consideration (1 sentence)
4. Recommended next action (contact, screening, etc.)

End with a brief overall recommendation paragraph for the treating physician.
Keep the entire brief under 600 words.
`.trim();
}

function generateFallbackBrief(trials, patient, result = {}) {
  // Apply null-safe fallbacks for metadata
  const totalScanned = result?.metadata?.totalScanned || 0;
  const processingTime = result?.metadata?.processingTime || "N/A";

  const lines = [
    `PATIENT-TRIAL MATCH BRIEF`,
    `Patient: ${patient?.age || 'N/A'}y ${patient?.gender || 'N/A'}, ${patient?.condition || 'N/A'}, ${patient?.location || 'N/A'}`,
    `Generated: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`,
    `Metadata: Total Scanned: ${totalScanned} | Processing Time: ${processingTime}`,
    ``,
    `${trials?.length || 0} MATCHING TRIAL(S) IDENTIFIED:`,
    ``,
  ];

  trials?.forEach((t, i) => {
    const { trial, matchScore, risk, eligibility } = t;
    
    // Apply exact null-safe fallbacks requested
    const briefTitle = trial?.briefTitle || "Untitled Trial";
    const nctId = trial?.nctId || "NCT-UNKNOWN";
    const phase = trial?.phase || "Phase Not Specified";
    const reasons = eligibility?.reasons?.join(", ") || "See trial details";
    const riskLevel = risk?.riskLevel || "UNKNOWN";
    const score = matchScore || 0;
    
    const leadSponsor = trial?.leadSponsor || "Unknown Sponsor";
    const city = trial?.locations?.[0]?.city || 'India';
    const clinicalTrialsUrl = trial?.clinicalTrialsUrl || "https://clinicaltrials.gov";

    lines.push(`${i + 1}. ${briefTitle} (${nctId})`);
    lines.push(`   Match Score: ${score}/100 | Risk: ${riskLevel} | Phase: ${phase}`);
    lines.push(`   Sponsor: ${leadSponsor}`);
    lines.push(`   Location: ${city}`);
    lines.push(`   URL: ${clinicalTrialsUrl}`);
    lines.push(`   Why Patient Qualifies: ${reasons}`);
    lines.push(``);
  });

  lines.push(`RECOMMENDATION: Please review the above trials with the patient and arrange screening appointments as appropriate.`);
  return lines.join('\n');
}
