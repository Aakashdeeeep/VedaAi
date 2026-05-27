import { create } from 'zustand';
import { Assignment, Paper, JobStatus, WsMessage } from '@/types';

interface AppState {
  assignments: Assignment[];
  currentAssignment: Assignment | null;
  papers: Record<string, Paper>;
  jobs: Record<string, JobStatus>;
  wsConnected: boolean;

  setAssignments: (assignments: Assignment[]) => void;
  addAssignment: (assignment: Assignment) => void;
  updateAssignment: (id: string, updates: Partial<Assignment>) => void;
  removeAssignment: (id: string) => void;
  setCurrentAssignment: (assignment: Assignment | null) => void;
  updateAssignmentStatus: (id: string, status: Assignment['status'], paperId?: string) => void;
  setPaper: (paper: Paper) => void;
  upsertJob: (job: JobStatus) => void;
  getJobForAssignment: (assignmentId: string) => JobStatus | undefined;
  setWsConnected: (connected: boolean) => void;
  handleWsMessage: (message: WsMessage) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  assignments: [],
  currentAssignment: null,
  papers: {},
  jobs: {},
  wsConnected: false,

  setAssignments: (assignments) => set({ assignments }),

  addAssignment: (assignment) =>
    set((state) => ({ assignments: [assignment, ...state.assignments] })),

  updateAssignment: (id, updates) =>
    set((state) => ({
      assignments: state.assignments.map((a) => (a._id === id ? { ...a, ...updates } : a)),
      currentAssignment:
        state.currentAssignment?._id === id
          ? { ...state.currentAssignment, ...updates }
          : state.currentAssignment,
    })),

  removeAssignment: (id) =>
    set((state) => ({ assignments: state.assignments.filter((a) => a._id !== id) })),

  setCurrentAssignment: (assignment) => set({ currentAssignment: assignment }),

  updateAssignmentStatus: (id, status, paperId) =>
    set((state) => ({
      assignments: state.assignments.map((a) =>
        a._id === id ? { ...a, status, ...(paperId ? { paperId } : {}) } : a
      ),
      currentAssignment:
        state.currentAssignment?._id === id
          ? { ...state.currentAssignment, status, ...(paperId ? { paperId } : {}) }
          : state.currentAssignment,
    })),

  setPaper: (paper) =>
    set((state) => ({ papers: { ...state.papers, [paper._id]: paper } })),

  upsertJob: (job) =>
    set((state) => ({ jobs: { ...state.jobs, [job.jobId]: job } })),

  getJobForAssignment: (assignmentId) => {
    const jobs = get().jobs;
    return Object.values(jobs).find((j) => j.assignmentId === assignmentId);
  },

  setWsConnected: (connected) => set({ wsConnected: connected }),

  handleWsMessage: (message) => {
    const { type, jobId, assignmentId, status, progress, message: msg, paperId, error } = message;

    if (type === 'job:queued' || type === 'job:progress') {
      if (jobId && assignmentId) {
        get().upsertJob({
          jobId,
          assignmentId,
          status: (status as JobStatus['status']) || 'processing',
          progress: progress || 0,
          message: msg || '',
        });
      }
    } else if (type === 'job:completed') {
      if (jobId && assignmentId) {
        get().upsertJob({
          jobId,
          assignmentId,
          status: 'completed',
          progress: 100,
          message: msg || 'Done!',
          paperId,
        });
        if (assignmentId) {
          get().updateAssignmentStatus(assignmentId, 'completed', paperId);
        }
      }
    } else if (type === 'job:failed') {
      if (jobId && assignmentId) {
        get().upsertJob({
          jobId,
          assignmentId,
          status: 'failed',
          progress: 0,
          message: msg || 'Failed',
          error,
        });
        if (assignmentId) {
          get().updateAssignmentStatus(assignmentId, 'failed');
        }
      }
    }
  },
}));
