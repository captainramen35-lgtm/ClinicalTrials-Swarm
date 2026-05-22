import axios from 'axios';

const BASE_URL = 'https://clinicaltrials.gov/api/v2/studies';

/**
 * Extract structured data from a raw ClinicalTrials.gov trial object.
 */
function extractTrialData(rawStudy) {
  const s = rawStudy?.protocolSection || {};
  const id = s.identificationModule || {};
  const status = s.statusModule || {};
  const conditions = s.conditionsModule || {};
  const eligibility = s.eligibilityModule || {};
  const contacts = s.contactsLocationsModule || {};
  const description = s.descriptionModule || {};
  const design = s.designModule || {};
  const sponsor = s.sponsorCollaboratorsModule || {};

  // Extract locations
  const locations = (contacts.locations || []).map((loc) => ({
    facility: loc.facility,
    city: loc.city,
    country: loc.country,
    state: loc.state,
  }));

  // Extract primary contacts
  const centralContacts = (contacts.centralContacts || []).map((c) => ({
    name: c.name,
    role: c.role,
    phone: c.phone,
    email: c.email,
  }));

  return {
    nctId: id.nctId,
    briefTitle: id.briefTitle,
    officialTitle: id.officialTitle,
    overallStatus: status.overallStatus,
    startDate: status.startDateStruct?.date,
    completionDate: status.primaryCompletionDateStruct?.date,
    conditions: conditions.conditions || [],
    keywords: conditions.keywords || [],
    phase: design.phases?.[0] || 'N/A',
    studyType: design.studyType,
    eligibilityCriteria: eligibility.eligibilityCriteria || '',
    gender: eligibility.sex || 'ALL',
    minAge: eligibility.minimumAge || '0 Years',
    maxAge: eligibility.maximumAge || '999 Years',
    description: description.briefSummary || '',
    locations,
    centralContacts,
    leadSponsor: sponsor.leadSponsor?.name || 'Unknown',
    sponsorClass: sponsor.leadSponsor?.class || 'UNKNOWN',
    clinicalTrialsUrl: `https://clinicaltrials.gov/study/${id.nctId}`,
  };
}

/**
 * Fetch trials from ClinicalTrials.gov v2 API.
 * Runs parallel Global and India-focused queries, merges, and deduplicates.
 * @param {string} query - Search term
 * @param {string} condition - Medical condition filter
 * @param {string} country - Country filter (ignored inside fetch as we run global + India explicitly)
 * @param {number} pageSize - Limit per query
 * @param {string} statuses - Comma-separated overallStatus filter
 * @param {boolean} isPediatric - Filter by pediatric cohorts
 * @returns {Promise<Array>} Array of structured trial objects
 */
export async function fetchTrialsFromClinicalGov(query, condition = '', country = '', pageSize = 30, statuses = 'RECRUITING', isPediatric = false) {
  // Global search parameters
  const globalParams = {
    'query.term': query,
    'filter.overallStatus': statuses,
    pageSize: pageSize,
    format: 'json',
  };
  if (condition) globalParams['query.cond'] = condition;
  if (isPediatric) globalParams['filter.advanced'] = 'AREA[StdAge]CHILD';

  // India-specific search parameters
  const indiaParams = {
    'query.term': query,
    'filter.overallStatus': statuses,
    'query.locn': 'India',
    pageSize: pageSize,
    format: 'json',
  };
  if (condition) indiaParams['query.cond'] = condition;
  if (isPediatric) indiaParams['filter.advanced'] = 'AREA[StdAge]CHILD';

  console.log(`[FETCH] Executing parallel search for query "${query}" (Statuses: ${statuses}, Pediatric: ${isPediatric})`);

  try {
    const [globalRes, indiaRes] = await Promise.all([
      axios.get(BASE_URL, {
        params: globalParams,
        timeout: 15000,
        headers: {
          'User-Agent': 'ClinicalTrialsSwarm/1.0 (hackathon; contact@example.com)',
        },
      }).catch((err) => {
        console.warn(`[FETCH] Global search failed for "${query}":`, err.message);
        return { data: { studies: [] } };
      }),
      axios.get(BASE_URL, {
        params: indiaParams,
        timeout: 15000,
        headers: {
          'User-Agent': 'ClinicalTrialsSwarm/1.0 (hackathon; contact@example.com)',
        },
      }).catch((err) => {
        console.warn(`[FETCH] India search failed for "${query}":`, err.message);
        return { data: { studies: [] } };
      }),
    ]);

    const globalStudies = globalRes.data?.studies || [];
    const indiaStudies = indiaRes.data?.studies || [];

    const mappedGlobal = globalStudies.map(extractTrialData);
    const mappedIndia = indiaStudies.map(extractTrialData).map((trial) => {
      trial.isLocalTrial = true;
      return trial;
    });

    // Mark any global trial that contains India in its location as local too
    mappedGlobal.forEach((trial) => {
      const hasIndia = trial.locations?.some(
        (loc) =>
          loc.country?.toLowerCase() === 'india' ||
          loc.facility?.toLowerCase().includes('india') ||
          loc.city?.toLowerCase().includes('india')
      );
      if (hasIndia) {
        trial.isLocalTrial = true;
      }
    });

    // Merge and deduplicate by nctId
    const merged = [...mappedIndia, ...mappedGlobal];
    const seen = new Set();
    const uniqueTrials = merged.filter((trial) => {
      if (!trial.nctId) return false;
      if (seen.has(trial.nctId)) return false;
      seen.add(trial.nctId);
      return true;
    });

    console.log(`[FETCH] Merged and deduplicated to ${uniqueTrials.length} trials for query "${query}"`);
    return uniqueTrials;
  } catch (err) {
    console.error(`[FETCH] Parallel fetch error for "${query}":`, err.message);
    return [];
  }
}
