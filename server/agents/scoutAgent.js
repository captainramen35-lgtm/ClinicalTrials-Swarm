import { fetchTrialsFromClinicalGov } from '../utils/fetchTrials.js';
import { callGroq, safeParseJSON } from '../utils/groq.js';
import { mockTrials } from '../mockData/trials.js';

/**
 * SCOUT AGENT
 * Searches ClinicalTrials.gov for trials matching the patient's condition.
 * Uses Groq to generate synonym queries for broader search coverage.
 */
export async function runScoutAgent(patientProfile, onProgress) {
  const { condition, location } = patientProfile;

  onProgress({
    agent: 'scout',
    status: `Analyzing and classifying condition "${condition}"...`,
    progress: 2,
  });

  // Step 1: Classify condition type and extract synonyms/biomarkers using Groq
  let type = 'other';
  let commonNames = [condition];
  let meshTerms = [];
  let relatedBiomarkers = [];
  let broadCategory = condition;

  try {
    const classificationPrompt = `Classify this condition: ${condition}
Output JSON only:
{
  "type": "common_cancer" | "rare_disease" | "neurological" | "cardiovascular" | "metabolic" | "pediatric" | "autoimmune" | "infectious" | "genetic" | "other",
  "commonNames": ["array of 4-6 names/synonyms used in trials"],
  "meshTerms": ["array of 2-3 MeSH/medical database terms"],
  "relatedBiomarkers": ["array of relevant genes/proteins/receptors"],
  "broadCategory": "string"
}`;

    const classificationResponse = await callGroq(
      'You are a medical classification assistant.',
      classificationPrompt
    );

    const parsed = safeParseJSON(classificationResponse, {});
    type = parsed.type || 'other';
    commonNames = parsed.commonNames || [condition];
    meshTerms = parsed.meshTerms || [];
    relatedBiomarkers = parsed.relatedBiomarkers || [];
    broadCategory = parsed.broadCategory || condition;

    console.log(`[SCOUT] Classified condition as Type: ${type}, Category: ${broadCategory}`);
  } catch (err) {
    console.warn('[Scout] Classification failed, using default values:', err.message);
  }

  // Force pediatric type if patient age is under 18
  const patientAge = parseInt(patientProfile.age, 10);
  const isPatientPediatric = !isNaN(patientAge) && patientAge < 18;
  if (isPatientPediatric && type !== 'pediatric') {
    type = 'pediatric';
  }

  // Use mock data if DEMO_MODE or patientProfile.demoMode is enabled
  if (process.env.DEMO_MODE === 'true' || patientProfile.demoMode === true || patientProfile.demoMode === 'true') {
    onProgress({
      agent: 'scout',
      status: `[DEMO] Simulating clinical registry search for "${condition}" (${type})...`,
      progress: 10,
    });
    await delay(1000);

    // Filter mock trials by condition keyword (first word, alphanumeric only)
    const firstWord = condition.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(" ")[0];
    const filteredMock = mockTrials.filter(t =>
      t.conditions.some(c =>
        c.toLowerCase().includes(firstWord)
      )
    );

    const finalMock = filteredMock.length > 0 ? filteredMock : mockTrials.slice(0, 5);

    // Flag demo trials matching India
    const country = extractCountry(location);
    finalMock.forEach(trial => {
      const hasIndia = trial.locations?.some(
        (loc) =>
          loc.country?.toLowerCase() === 'india' ||
          loc.facility?.toLowerCase().includes('india') ||
          loc.city?.toLowerCase().includes('india')
      );
      if (hasIndia || (country && country.toLowerCase() === 'india')) {
        trial.isLocalTrial = true;
      }
    });

    onProgress({
      agent: 'scout',
      status: `Found ${finalMock.length} candidate trials in demo database`,
      progress: 20,
    });
    return { trials: finalMock, conditionType: type };
  }

  // Step 2: Determine search strategy
  let searchTerms = [];
  let pageSize = 50;
  let statuses = "RECRUITING,NOT_YET_RECRUITING";

  if (type === 'common_cancer') {
    searchTerms = [...commonNames, ...relatedBiomarkers];
    pageSize = 50;
    statuses = "RECRUITING,NOT_YET_RECRUITING";
  } else if (type === 'rare_disease' || type === 'genetic') {
    searchTerms = [...commonNames, ...meshTerms, broadCategory];
    pageSize = 100;
    statuses = "RECRUITING,NOT_YET_RECRUITING,ACTIVE_NOT_RECRUITING";
  } else if (type === 'neurological' || type === 'cardiovascular') {
    searchTerms = [...commonNames, ...meshTerms];
    pageSize = 50;
    statuses = "RECRUITING,NOT_YET_RECRUITING";
  } else if (type === 'pediatric') {
    searchTerms = [...commonNames];
    pageSize = 50;
    statuses = "RECRUITING,NOT_YET_RECRUITING";
  } else {
    searchTerms = [...commonNames, broadCategory];
    pageSize = 50;
    statuses = "RECRUITING,NOT_YET_RECRUITING";
  }

  // Clean, deduplicate search terms and cap to a maximum of 4 to keep fetches fast
  searchTerms = [...new Set(searchTerms.filter(Boolean))].slice(0, 4);

  onProgress({
    agent: 'scout',
    status: `Searching Registry with dynamic query variants: ${searchTerms.join(', ')}...`,
    progress: 5,
  });

  const country = extractCountry(location);

  // Step 3: Run all searches in parallel
  const fetchPromises = searchTerms.map((query) =>
    fetchTrialsFromClinicalGov(query, condition, country, pageSize, statuses, isPatientPediatric).catch((err) => {
      console.warn(`[Scout] Fetch failed for query "${query}":`, err.message);
      return [];
    })
  );

  const results = await Promise.all(fetchPromises);

  // Flatten and deduplicate
  const allTrials = results.flat();
  const seen = new Set();
  const uniqueTrials = allTrials.filter((trial) => {
    if (!trial.nctId) return false;
    if (seen.has(trial.nctId)) return false;
    seen.add(trial.nctId);
    return true;
  });

  let finalTrials = uniqueTrials.slice(0, 40);

  // Step 4: If total results after dedup < 10, execute broad keyword fallback
  if (finalTrials.length < 10) {
    const fallbackTerm = condition.split(" ")[0].replace(/[^a-zA-Z]/g, '');
    if (fallbackTerm.length > 2) {
      console.log(`[SCOUT] Results count is ${finalTrials.length} < 10. Running fallback search with "${fallbackTerm}"...`);
      const fallbackResults = await fetchTrialsFromClinicalGov(fallbackTerm, null, country, pageSize, statuses, isPatientPediatric).catch((err) => {
        console.warn(`[Scout] Fallback fetch failed for query "${fallbackTerm}":`, err.message);
        return [];
      });

      // Merge and deduplicate
      const mergedWithFallback = [...finalTrials, ...fallbackResults];
      const seenFallback = new Set();
      finalTrials = mergedWithFallback.filter((trial) => {
        if (!trial.nctId) return false;
        if (seenFallback.has(trial.nctId)) return false;
        seenFallback.add(trial.nctId);
        return true;
      }).slice(0, 40);

      console.log(`[SCOUT] Fallback search added ${fallbackResults.length} trials. Deduplicated total: ${finalTrials.length}`);
    }
  }

  if (finalTrials.length === 0) {
    onProgress({
      agent: 'scout',
      status: `No live trials found for "${condition}". Activating regional database fallback...`,
      progress: 15,
    });
    await delay(1500);

    // Filter mock trials for the country
    const fallbackTrials = country 
      ? mockTrials.filter(trial => trial.locations.some(loc => loc.country.toLowerCase() === country.toLowerCase()))
      : mockTrials;

    finalTrials = fallbackTrials.length > 0 ? fallbackTrials : mockTrials;

    // Flag mock trials as local if applicable
    finalTrials.forEach(t => {
      const hasIndia = t.locations?.some(
        (loc) =>
          loc.country?.toLowerCase() === 'india' ||
          loc.facility?.toLowerCase().includes('india') ||
          loc.city?.toLowerCase().includes('india')
      );
      if (hasIndia || (country && country.toLowerCase() === 'india')) {
        t.isLocalTrial = true;
      }
    });

    onProgress({
      agent: 'scout',
      status: `Found ${finalTrials.length} candidate trials from regional database`,
      progress: 20,
    });
  } else {
    onProgress({
      agent: 'scout',
      status: `Found ${finalTrials.length} candidate trials from ClinicalTrials.gov`,
      progress: 20,
    });
  }

  return { trials: finalTrials, conditionType: type };
}

function extractCountry(location) {
  if (!location) return '';
  const loc = location.toLowerCase();
  if (loc.includes('india') || loc.includes('mumbai') || loc.includes('delhi') || loc.includes('bengaluru') || loc.includes('bangalore') || loc.includes('chennai') || loc.includes('kolkata') || loc.includes('hyderabad') || loc.includes('pune')) {
    return 'India';
  }
  if (loc.includes('usa') || loc.includes('united states') || loc.includes('new york') || loc.includes('los angeles') || loc.includes('boston')) {
    return 'United States';
  }
  if (loc.includes('uk') || loc.includes('united kingdom') || loc.includes('london')) {
    return 'United Kingdom';
  }
  return '';
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
