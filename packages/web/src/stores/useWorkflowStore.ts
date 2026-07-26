import { create } from 'zustand';

export type WorkflowPhase = 'idle' | 'planning' | 'writing' | 'reviewing' | 'revising' | 'complete';

export interface WorkflowStep {
  agent: string;
  action: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  timestamp?: string;
  duration?: number;
}

export interface QualityReport {
  score: number;
  dimensions?: Record<string, number>;
  issues?: string[];
  suggestions?: string[];
}

interface WorkflowState {
  phase: WorkflowPhase;
  currentAgent: string | null;
  progress: number;
  qualityScore: number | null;
  steps: WorkflowStep[];
  qualityReport: QualityReport | null;
  
  setPhase: (phase: WorkflowPhase) => void;
  setCurrentAgent: (agent: string | null) => void;
  setProgress: (progress: number) => void;
  setQualityScore: (score: number | null) => void;
  addStep: (step: WorkflowStep) => void;
  updateLastStep: (updates: Partial<WorkflowStep>) => void;
  setQualityReport: (report: QualityReport | null) => void;
  reset: () => void;
}

const initialState = {
  phase: 'idle' as WorkflowPhase,
  currentAgent: null,
  progress: 0,
  qualityScore: null,
  steps: [],
  qualityReport: null,
};

export const useWorkflowStore = create<WorkflowState>((set) => ({
  ...initialState,
  
  setPhase: (phase) => set({ phase }),
  
  setCurrentAgent: (agent) => set({ currentAgent: agent }),
  
  setProgress: (progress) => set({ progress }),
  
  setQualityScore: (score) => set({ qualityScore: score }),
  
  addStep: (step) => set((state) => ({
    steps: [...state.steps, step],
  })),
  
  updateLastStep: (updates) => set((state) => {
    const steps = [...state.steps];
    const lastStep = steps[steps.length - 1];
    if (lastStep) {
      steps[steps.length - 1] = { ...lastStep, ...updates };
    }
    return { steps };
  }),
  
  setQualityReport: (report) => set({ qualityReport: report }),
  
  reset: () => set(initialState),
}));
