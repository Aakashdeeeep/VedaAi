import mongoose, { Document, Schema } from 'mongoose';

export interface IQuestionConfig {
  type: string;
  count: number;
  marksPerQuestion: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
}

export interface IAssignment extends Document {
  title: string;
  subject: string;
  grade: string;
  topic: string;
  dueDate: Date;
  questionConfigs: IQuestionConfig[];
  additionalInstructions?: string;
  fileContent?: string;
  totalMarks: number;
  duration?: number;
  status: 'draft' | 'processing' | 'completed' | 'failed';
  paperId?: mongoose.Types.ObjectId;
  jobId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const QuestionConfigSchema = new Schema<IQuestionConfig>({
  type: { type: String, required: true },
  count: { type: Number, required: true, min: 1, max: 50 },
  marksPerQuestion: { type: Number, required: true, min: 0.5, max: 100 },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'mixed' },
});

const AssignmentSchema = new Schema<IAssignment>(
  {
    title: { type: String, required: true },
    subject: { type: String, required: true },
    grade: { type: String, required: true },
    topic: { type: String, required: true },
    dueDate: { type: Date, required: true },
    questionConfigs: { type: [QuestionConfigSchema], required: true },
    additionalInstructions: { type: String },
    fileContent: { type: String },
    totalMarks: { type: Number, required: true },
    duration: { type: Number },
    status: {
      type: String,
      enum: ['draft', 'processing', 'completed', 'failed'],
      default: 'draft',
    },
    paperId: { type: Schema.Types.ObjectId, ref: 'Paper' },
    jobId: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IAssignment>('Assignment', AssignmentSchema);
