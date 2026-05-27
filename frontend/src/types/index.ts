export interface QuestionConfig {
  type: string;
  count: number;
  marksPerQuestion: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
}

export interface Assignment {
  _id: string;
  title: string;
  subject: string;
  grade: string;
  topic: string;
  dueDate: string;
  questionConfigs: QuestionConfig[];
  additionalInstructions?: string;
  totalMarks: number;
  duration?: number;
  status: 'draft' | 'processing' | 'completed' | 'failed';
  paperId?: string;
  jobId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  text: string;
  type: 'multiple-choice' | 'short-answer' | 'long-answer' | 'true-false' | 'fill-in-the-blank' | 'essay';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  sectionId: string;
  options?: string[];
  answer: string;
}

export interface Section {
  id: string;
  title: string;
  instruction: string;
  questions: Question[];
  totalMarks: number;
}

export interface Paper {
  _id: string;
  assignmentId: string;
  title: string;
  subject: string;
  grade: string;
  topic: string;
  duration?: number;
  totalMarks: number;
  sections: Section[];
  generatedAt: string;
}

export interface JobStatus {
  jobId: string;
  assignmentId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  message: string;
  paperId?: string;
  error?: string;
}

export interface WsMessage {
  type: 'connected' | 'job:queued' | 'job:progress' | 'job:completed' | 'job:failed';
  jobId?: string;
  assignmentId?: string;
  status?: string;
  progress?: number;
  message?: string;
  paperId?: string;
  error?: string;
  clientId?: string;
}

export const QUESTION_TYPES = [
  'Multiple Choice Questions',
  'Short Questions',
  'Long Questions',
  'True/False Questions',
  'Fill in the Blanks',
  'Essay Questions',
  'Diagram/Graph-Based Questions',
  'Numerical Problems',
] as const;
