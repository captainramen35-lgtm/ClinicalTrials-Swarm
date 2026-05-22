import { useState, useEffect, useRef, useCallback } from 'react';
import { startSwarm } from '../utils/api.js';

const AGENTS = ['scout', 'eligibility', 'match', 'risk', 'summary'];

const initialAgentStatuses = {
  scout: { state: 'pending', status: 'Waiting to activate...', progress: 0 },
  eligibility: { state: 'pending', status: 'Waiting to activate...', progress: 0 },
  match: { state: 'pending', status: 'Waiting to activate...', progress: 0 },
  risk: { state: 'pending', status: 'Waiting to activate...', progress: 0 },
  summary: { state: 'pending', status: 'Waiting to activate...', progress: 0 },
};

/**
 * useSwarm — manages SSE connection to the backend swarm.
 *
 * @param {Object|null} patientProfile — pass null to not start immediately
 * @returns {{ agentStatuses, results, isLoading, isComplete, error, globalProgress, startSwarmRun }}
 */
export function useSwarm() {
  const [agentStatuses, setAgentStatuses] = useState(initialAgentStatuses);
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState(null);
  const [globalProgress, setGlobalProgress] = useState(0);
  const controllerRef = useRef(null);

  const startSwarmRun = useCallback((patientProfile) => {
    // Reset state
    setAgentStatuses(initialAgentStatuses);
    setResults(null);
    setIsLoading(true);
    setIsComplete(false);
    setError(null);
    setGlobalProgress(0);

    // Cancel previous request if any
    if (controllerRef.current) {
      controllerRef.current.abort();
    }

    const agentProgressTracker = {};

    controllerRef.current = startSwarm(patientProfile, {
      onProgress: (event) => {
        const { agent, status, progress } = event;

        if (agent === 'orchestrator') {
          setGlobalProgress(progress);
          return;
        }

        if (!AGENTS.includes(agent)) return;

        // Determine agent state from progress
        let state = 'active';
        if (progress >= 100 || (agentProgressTracker[agent] !== undefined && progress === agentProgressTracker[agent + '_done'])) {
          state = 'active';
        }

        // Track completion based on progress milestones
        const completionMap = {
          scout: 20,
          eligibility: 50,
          match: 70,
          risk: 85,
          summary: 100,
        };

        if (progress >= completionMap[agent]) {
          state = 'complete';
        }

        agentProgressTracker[agent] = progress;

        setAgentStatuses((prev) => ({
          ...prev,
          [agent]: { state, status, progress },
        }));

        setGlobalProgress(progress);
      },

      onComplete: (result) => {
        setResults(result);
        setIsLoading(false);
        setIsComplete(true);
        setGlobalProgress(100);

        // Mark all agents complete
        setAgentStatuses((prev) => {
          const updated = { ...prev };
          AGENTS.forEach((a) => {
            if (updated[a].state !== 'error') {
              updated[a] = { ...updated[a], state: 'complete' };
            }
          });
          return updated;
        });
      },

      onError: (message, hint) => {
        setError({ message, hint });
        setIsLoading(false);
        setGlobalProgress(0);

        // Mark active agents as error
        setAgentStatuses((prev) => {
          const updated = { ...prev };
          AGENTS.forEach((a) => {
            if (updated[a].state === 'active') {
              updated[a] = { ...updated[a], state: 'error', status: 'Error occurred' };
            }
          });
          return updated;
        });
      },
    });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
    };
  }, []);

  return {
    agentStatuses,
    results,
    isLoading,
    isComplete,
    error,
    globalProgress,
    startSwarmRun,
  };
}
