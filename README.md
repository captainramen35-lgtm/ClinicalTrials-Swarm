# 🧬 ClinicalTrials Swarm
## demo link : https://clinical-trials-swarm.vercel.app/

> **5 specialized AI agents. 1 patient profile. The ultimate clinical trial matchmaking pipeline in <60 seconds.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/react-%3E%3D18.0.0-cyan.svg)](https://react.dev/)
[![LLM Platform](https://img.shields.io/badge/LLM-Groq%20LLaMA%203.3-orange.svg)](https://groq.com/)

ClinicalTrials Swarm is a state-of-the-art, glassmorphic AI-powered patient-to-trial matching platform. By deploying a concurrent, synchronized multi-agent swarm, the system retrieves, screens, scores, assesses, and summarizes registry trials in real-time. It eliminates the traditional, tedious manual screening process for clinical trials using high-velocity LLM orchestration.

---

## 🗺️ Swarm Execution Flow

```mermaid
graph TD
    A[Patient Profile] --> B[Scout Agent]
    B -->|Synonym Expansion & API v2 Search| C[Registry & Database Trials]
    C -->|Top 15 Candidate Trials| D[Eligibility Agent]
    D -->|Parallel Screening Batch of 5| E{Eligible Trials Found?}
    E -->|Yes| F[Match Agent]
    E -->|No: Zero-Results Fallback| G[Scout Fallback + Manual Review Badge]
    G --> F
    F -->|Calibrated 40-95 Scoring| H[Risk Agent]
    H -->|Safety & Sponsor Class Review| I[Summary Agent]
    I -->|Pediatric Lay Summaries & Clinical briefs| J[Beautiful Glassmorphic Brief Panel]
```

---

## 🤖 The 5-Agent Swarm Architecture

| Agent | Core Algorithm & Mechanics | Input → Output |
| :--- | :--- | :--- |
| **Scout** | Generates dynamic synonyms & biomarkers, runs broad queries, and falls back to regional databases when needed. | Patient Profile → Deduplicated candidate trials |
| **Eligibility** | Performs NLP screening in parallel batches of 5. Uses dynamic criteria leniency to prevent false negatives. | Raw Candidate Trials → Verified eligible subset |
| **Match** | Applies calibrated 40–95 compatibility scores based on condition proximity, location constraints, and phases. | Eligible Trials → Top 5 highly-matched trials |
| **Risk** | Examines trial phases, sponsor class (industry/government vs unknown), and flags design anomalies. | Scored Top 5 Trials → Safety & risk profiles |
| **Summary** | Generates bespoke physician briefs, adapting tones (e.g., pediatric lay summary for parents). | Top 5 + Risk Profiles → Physician Clinical Brief |

---

## ⚡ Key Architectural Upgrades

### 1. 🔍 Dynamic Synonyms & Biomarker Expansion (Scout Agent)
Rather than executing naive keyword searches, the **Scout Agent** utilizes LLaMA 3.3 to classify the patient's medical condition into major clinical classes (e.g., `common_cancer`, `rare_disease`, `neurological`) and extracts:
* **Common Synonyms**: Used programmatically across clinical registries to capture varied study labels.
* **MeSH Database Terms**: Standardized Medical Subject Headings for precise registry matching.
* **Relevant Biomarkers**: Receptors, genes, and proteins (e.g., HER2, BRCA, EGFR) linked to the condition.
* **Search Strategy Selection**: Adapts API page sizes, statuses, and fallback parameters dynamically based on condition severity.

### 2. 🛡️ Dynamic Criteria Leniency (Eligibility Agent)
Clinical trial eligibility guidelines are notoriously strict and complex. The **Eligibility Agent** acts as a first-pass clinical filter, executing with a resilient, high-speed architecture:
* **Parallel Batch Processing**: Groups candidate trials into batches of 5, executing concurrent LLM calls to reduce network overhead.
* **Leniency Mode**: Configured to ONLY mark trials as ineligible when a *hard, indisputable contradiction* is detected (e.g., wrong biological sex, or age completely out of bounds).
* **Null-Safety Defaults**: Missing parameters or uncertain criteria automatically default to `eligible: true` with a calibrated baseline confidence of 50%, ensuring promising options are never missed.
* **API Resiliency**: Integrates a strict 6-second timeout fallback that marks trials as "flagged for review" under the reasons `["Condition matches trial focus", "Specialist verification recommended"]`.

### 3. 🎯 Calibrated 40–95 Match Scoring (Match Agent)
Match scores are strictly calibrated to provide doctors with realistic, clinical compatibility expectations:
* **Baseline Score**: A trial that successfully passes the eligibility screening is already considered a viable match; thus, the score is mathematically floored at `40`.
* **Max Cap**: To represent the inherent uncertainty of clinical trials, the maximum match score is capped at `95`.
* **Weighted Scoring Parameters**: Integrates geographic distance constraints, prior treatment relevance, phase preferences, and sponsor credibility to yield precise compatibility metrics.

### 4. ⚠️ Zero-Results Permissibility Fallback
If the Eligibility Agent returns zero eligible matches (a common scenario for rare diseases or pediatric trials with strict criteria), the system triggers an automatic, graceful recovery:
* **Broad Scout Fallback**: Orchestrator immediately captures the top scout registry trials.
* **Manual Review Badge**: Seamlessly appends a `isFallback: true` flag to the metadata.
* **Dynamic Warning Alert**: The UI automatically displays a soft, ambient glassmorphic warning alert advising the clinician that a manual verification is recommended.

### 5. 🍼 Child-Cohort Pediatric Lay Summaries (Summary Agent)
The **Summary Agent** automatically inspects the patient’s age profile to adapt its clinical communications:
* **Pediatric Adaptive Tone**: If the patient's age is under 18, the agent shifts from a sterile medical-jargon style to an empathetic lay summary tailored directly to parents/guardians, explaining the science simply while maintaining core clinical precision.
* **Standard Medical Briefs**: Retains a high-density, structured clinical layout for adult cohorts.
* **Validation Guards**: Prevents raw JSON leakages or token truncation by verifying output formats before delivery.

---

## 🛠️ Technical Stack

* **Frontend**: React (18+) + Vite + TailwindCSS + Framer Motion (premium glassmorphic dashboard design, tailored HSL color system)
* **Backend**: Node.js + Express + Server-Sent Events (SSE) for real-time agent updates
* **AI Orchestration**: Groq SDK (LLaMA 3.3-70B & LLaMA 3.1-8B-Instant models) with robust fallback handling on 429 Rate Limits
* **Database**: Firebase Firestore (for storing history and total scan metrics)

---

## ⚡ Quick Start & Development

### 1. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your Groq API key:
```bash
cp .env.example .env
```

```env
# Server Configuration
PORT=3001
GROQ_API_KEY=gsk_your_key_here

# Demo Mode (Bypasses live API requests to use cached high-fidelity clinical trials)
DEMO_MODE=false

# Optional: Firebase Config
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
```

> [!TIP]
> You can acquire a free, high-speed API key at the [Groq Console](https://console.groq.com).

### 2. Install Dependencies
```bash
npm install
```

### 3. Run Locally
To spin up both the React frontend and the Node.js SSE agent server in development mode:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build for Production
To compile and optimize the production-ready assets:
```bash
npm run build
```

---

## 📂 Project Architecture

```
├── dist/                     # Optimized production static assets
├── server/
│   ├── index.js              # Express API & Server-Sent Events (SSE) server
│   ├── agents/               # 5 specialized agents + Orchestrator Swarm
│   │   ├── orchestrator.js   # Swarm Orchestrator & fallback supervisor
│   │   ├── scoutAgent.js     # Synonym classifier & registry query generator
│   │   ├── eligibilityAgent.js# Parallel batch screening (LLM + manual timeouts)
│   │   ├── matchAgent.js     # 40-95 calibrated scorer
│   │   ├── riskAgent.js      # Phase & sponsor credibility evaluator
│   │   └── summaryAgent.js   # Cohort-specific medical clinical briefer
│   ├── utils/                # Groq API helper and ClinicalTrials.gov fetcher
│   └── mockData/             # High-fidelity mock trials for demo runs
└── src/
    ├── pages/                # HomePage, Dashboard and SwarmResults
    ├── components/           # SwarmVisualizer, TrialCard, BriefPanel...
    ├── hooks/useSwarm.js     # Custom React hook for streaming agent logs
    └── utils/api.js          # API client for real-time SSE streams
```

---

## 🔬 Automated Case Verification

To verify agent swarm logic across complex cohorts (e.g., pediatric rare diseases or adult neurological profiles), run the custom test suite:
```bash
node verify_cases.js
```

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
