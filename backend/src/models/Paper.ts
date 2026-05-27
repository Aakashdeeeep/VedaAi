import mongoose, { Document, Schema } from 'mongoose';

export interface IQuestion {
  id: string;
  text: string;
  type: 'multiple-choice' | 'short-answer' | 'long-answer' | 'true-false' | 'fill-in-the-blank' | 'essay';
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  sectionId: string;
  options?: string[];
  answer: string;
}

export interface ISection {
  id: string;
  title: string;
  instruction: string;
  questions: IQuestion[];
  totalMarks: number;
}

export interface IPaper extends Document {
  assignmentId: mongoose.Types.ObjectId;
  title: string;
  subject: string;
  grade: string;
  topic: string;
  duration?: number;
  totalMarks: number;
  sections: ISection[];
  generatedAt: Date;
}

const QuestionSchema = new Schema<IQuestion>({
  id: { type: String, required: true },
  text: { type: String, required: true },
  type: {
    type: String,
    enum: ['multiple-choice', 'short-answer', 'long-answer', 'true-false', 'fill-in-the-blank', 'essay'],
    required: true,
  },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true },
  marks: { type: Number, required: true },
  sectionId: { type: String, required: true },
  options: [{ type: String }],
  answer: { type: String, required: true },
});

const SectionSchema = new Schema<ISection>({
  id: { type: String, required: true },
  title: { type: String, required: true },
  instruction: { type: String, required: true },
  questions: [QuestionSchema],
  totalMarks: { type: Number, required: true },
});

const PaperSchema = new Schema<IPaper>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
    title: { type: String, required: true },
    subject: { type: String, required: true },
    grade: { type: String, required: true },
    topic: { type: String, required: true },
    duration: { type: Number },
    totalMarks: { type: Number, required: true },
    sections: [SectionSchema],
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model<IPaper>('Paper', PaperSchema);
