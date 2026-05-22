import { runSwarm } from './server/agents/orchestrator.js';
import dotenv from 'dotenv';
dotenv.config();

async function runTestCase(name, profile) {
  console.log(`\n==================================================`);
  console.log(`RUNNING TEST CASE: ${name}`);
  console.log(`Condition: ${profile.condition} | Location: ${profile.location}`);
  console.log(`Demo Mode: ${profile.demoMode ? 'ON' : 'OFF'}`);
  console.log(`==================================================`);

  const startTime = Date.now();
  
  try {
    const result = await runSwarm(profile, (progressEvent) => {
      console.log(`[Progress] [${progressEvent.agent}] ${progressEvent.status} (${progressEvent.progress}%)`);
    });

    console.log(`\n--------------------------------------------------`);
    console.log(`TEST CASE RESULT: ${name}`);
    console.log(`Status: SUCCESS`);
    console.log(`Processing Time: ${(Date.now() - startTime) / 1000}s`);
    console.log(`Scanned: ${result.metadata.totalScanned}`);
    console.log(`Eligible: ${result.metadata.eligible}`);
    console.log(`Matched: ${result.metadata.matched}`);
    console.log(`--------------------------------------------------`);
    
    if (result.trials.length > 0) {
      console.log(`Top Matched Trial:`);
      const top = result.trials[0];
      console.log(`- NCT ID: ${top.trial.nctId}`);
      console.log(`- Title: ${top.trial.briefTitle}`);
      console.log(`- Phase: ${top.trial.phase}`);
      console.log(`- Match Score: ${top.matchScore}`);
      console.log(`- Eligibility Reason: ${top.eligibility.reasons.join(', ')}`);
      console.log(`- Risk Level: ${top.risk.riskLevel}`);
    } else {
      console.log(`⚠️ No matched trials found.`);
    }

    console.log(`\nClinical Brief (Excerpt):`);
    console.log(result.brief ? result.brief.substring(0, 400) + '...' : 'No brief generated.');
    
    return { success: true, result };
  } catch (err) {
    console.error(`\n❌ TEST CASE FAILED: ${name}`);
    console.error(err);
    return { success: false, error: err };
  }
}

async function runAll() {
  // Test Case 1: Stage 2 Breast Cancer in Mumbai, India
  const case1 = await runTestCase('Breast Cancer (Mumbai)', {
    age: '34',
    gender: 'Female',
    condition: 'Stage 2 Breast Cancer',
    location: 'Mumbai, India',
    priorTreatments: 'Completed chemotherapy, surgery in Jan 2024',
    phasePreference: ['Any'],
    demoMode: true
  });

  // Test Case 2: Duchenne Muscular Dystrophy in Delhi, India
  const case2 = await runTestCase('Duchenne Muscular Dystrophy (Delhi)', {
    age: '12',
    gender: 'Male',
    condition: 'Duchenne Muscular Dystrophy',
    location: 'Delhi, India',
    priorTreatments: 'Deflazacort',
    phasePreference: ['Any'],
    demoMode: true
  });

  // Test Case 3: Parkinson\'s Disease in Bangalore, India
  const case3 = await runTestCase('Parkinson\'s Disease (Bangalore)', {
    age: '65',
    gender: 'Male',
    condition: "Parkinson's Disease",
    location: 'Bangalore, India',
    priorTreatments: 'Levodopa',
    phasePreference: ['Any'],
    demoMode: true
  });

  console.log(`\n==================================================`);
  console.log(`ALL VERIFICATION TASKS COMPLETED`);
  console.log(`==================================================`);
}

runAll();
