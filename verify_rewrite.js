import { runSwarm } from './server/agents/orchestrator.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  console.log('====================================');
  console.log('RUNNING SYSTEM REWRITE TEST CASE...');
  console.log('====================================');

  const profile = {
    age: '12',
    gender: 'Male',
    condition: 'Acute Lymphoblastic Leukemia',
    location: 'Kolkata, India',
    priorTreatments: 'First round chemotherapy completed',
    phasePreference: ['Any'],
    demoMode: false // Run live search to get live ClinicalTrials.gov results!
  };

  try {
    const result = await runSwarm(profile, (progressEvent) => {
      console.log(`[PROGRESS] [${progressEvent.agent}] ${progressEvent.status} (${progressEvent.progress}%)`);
    });

    console.log('\n====================================');
    console.log('SWARM COMPLETED SUCCESSFULLY!');
    console.log(`Total Scanned: ${result.metadata.totalScanned}`);
    console.log(`Eligible: ${result.metadata.eligible}`);
    console.log(`Processing Time: ${result.metadata.processingTime}`);
    console.log('====================================');
  } catch (err) {
    console.error('SWARM RUN ENCOUNTERED ERROR:', err);
  }
}

run();
