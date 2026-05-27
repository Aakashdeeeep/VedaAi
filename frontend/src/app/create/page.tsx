'use client';
import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { useAppStore } from '@/store/useAppStore';
import { useWebSocket } from '@/hooks/useWebSocket';
import { api } from '@/lib/api';
import { QUESTION_TYPES, QuestionConfig } from '@/types';
import clsx from 'clsx';

interface FormErrors {
  title?: string;
  subject?: string;
  grade?: string;
  topic?: string;
  dueDate?: string;
  questionConfigs?: string;
}

const DEFAULT_CONFIGS: QuestionConfig[] = [
  { type: 'Multiple Choice Questions', count: 4, marksPerQuestion: 1, difficulty: 'mixed' },
  { type: 'Short Questions', count: 3, marksPerQuestion: 2, difficulty: 'mixed' },
];

export default function CreatePage() {
  const router = useRouter();
  const { addAssignment, upsertJob } = useAppStore();
  const { subscribe } = useWebSocket();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDateVal] = useState('');
  const [duration, setDuration] = useState('60');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [configs, setConfigs] = useState<QuestionConfig[]>(DEFAULT_CONFIGS);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalQuestions = configs.reduce((s, c) => s + c.count, 0);
  const totalMarks = configs.reduce((s, c) => s + c.count * c.marksPerQuestion, 0);

  const validate = (): boolean => {
    const errs: FormErrors = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (!subject.trim()) errs.subject = 'Subject is required';
    if (!grade.trim()) errs.grade = 'Grade is required';
    if (!topic.trim()) errs.topic = 'Topic is required';
    if (!dueDate) {
      errs.dueDate = 'Due date is required';
    } else {
      const d = new Date(dueDate.split('-').reverse().join('-'));
      if (d <= new Date()) errs.dueDate = 'Due date must be in the future';
    }
    if (configs.length === 0) errs.questionConfigs = 'At least one question type is required';
    for (const c of configs) {
      if (c.count < 1 || c.count > 50) { errs.questionConfigs = 'Question count must be 1–50'; break; }
      if (c.marksPerQuestion < 0.5 || c.marksPerQuestion > 100) { errs.questionConfigs = 'Marks must be 0.5–100'; break; }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  }, []);

  const addConfig = () => {
    const used = new Set(configs.map((c) => c.type));
    const next = QUESTION_TYPES.find((t) => !used.has(t));
    if (next) setConfigs([...configs, { type: next, count: 5, marksPerQuestion: 5, difficulty: 'mixed' }]);
  };

  const removeConfig = (i: number) => setConfigs(configs.filter((_, idx) => idx !== i));

  const updateConfig = (i: number, field: keyof QuestionConfig, value: any) => {
    setConfigs(configs.map((c, idx) => (idx === i ? { ...c, [field]: value } : c)));
  };

  const clampCount = (i: number, delta: number) => {
    const next = Math.min(50, Math.max(1, configs[i].count + delta));
    updateConfig(i, 'count', next);
  };

  const clampMarks = (i: number, delta: number) => {
    const next = Math.min(100, Math.max(0.5, configs[i].marksPerQuestion + delta));
    updateConfig(i, 'marksPerQuestion', Math.round(next * 2) / 2);
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('subject', subject);
      fd.append('grade', grade);
      fd.append('topic', topic);
      const [dd, mm, yyyy] = dueDate.split('-');
      fd.append('dueDate', `${yyyy}-${mm}-${dd}`);
      fd.append('duration', duration);
      fd.append('questionConfigs', JSON.stringify(configs));
      if (additionalInstructions) fd.append('additionalInstructions', additionalInstructions);
      if (file) fd.append('file', file);

      const { assignment, jobId } = await api.assignments.create(fd);
      addAssignment(assignment);
      upsertJob({ jobId, assignmentId: assignment._id, status: 'queued', progress: 0, message: 'Job queued' });
      subscribe(assignment._id);
      router.push(`/assignments/${assignment._id}`);
    } catch (err: any) {
      alert('Failed to create assignment: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f5f5f5]">
      <Sidebar />
      <div className="flex-1 ml-[280px] flex flex-col min-h-screen">
        <Header title="Assignment" />

        <main className="flex-1 flex flex-col">
          {/* Stepper */}
          <div className="px-8 pt-6 pb-0">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="text-xl font-bold text-gray-900">Create Assignment</h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">Set up a new assignment for your students</p>
            <div className="relative h-1.5 bg-gray-200 rounded-full overflow-hidden mb-8">
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-500"
                style={{ width: step === 0 ? '50%' : '100%', background: 'linear-gradient(90deg, #1a1a1a, #4a4a4a)' }}
              />
            </div>
          </div>

          <div className="px-8 pb-24 flex-1">
            {step === 0 ? (
              /* Step 1: Basic Info */
              <div className="bg-white rounded-2xl p-8 max-w-2xl">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Basic Information</h3>
                <p className="text-sm text-gray-500 mb-6">Enter the basic details of your assignment</p>

                <div className="space-y-5">
                  <Field label="Assignment Title" error={errors.title} required>
                    <input
                      type="text"
                      placeholder="e.g. Quiz on Electricity"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className={inputCls(!!errors.title)}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Subject" error={errors.subject} required>
                      <input
                        type="text"
                        placeholder="e.g. Science"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className={inputCls(!!errors.subject)}
                      />
                    </Field>
                    <Field label="Grade / Class" error={errors.grade} required>
                      <input
                        type="text"
                        placeholder="e.g. Grade 8 / Class 8th"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className={inputCls(!!errors.grade)}
                      />
                    </Field>
                  </div>
                  <Field label="Topic" error={errors.topic} required>
                    <input
                      type="text"
                      placeholder="e.g. Chemical Effects of Electric Current"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className={inputCls(!!errors.topic)}
                    />
                  </Field>
                  <Field label="Duration (minutes)">
                    <input
                      type="number"
                      placeholder="60"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      className={inputCls(false)}
                      min={5}
                      max={300}
                    />
                  </Field>
                </div>
              </div>
            ) : (
              /* Step 2: Assignment Details */
              <div className="bg-white rounded-2xl p-8 max-w-2xl">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Assignment Details</h3>
                <p className="text-sm text-gray-500 mb-6">Basic information about your assignment</p>

                {/* File Upload */}
                <div
                  className={clsx(
                    'border-2 border-dashed rounded-xl p-8 text-center mb-6 cursor-pointer transition-colors',
                    dragOver ? 'border-[#E8471E] bg-orange-50' : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
                  )}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
                  />
                  <div className="flex justify-center mb-3">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="16 16 12 12 8 16" />
                      <line x1="12" y1="12" x2="12" y2="21" />
                      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                    </svg>
                  </div>
                  {file ? (
                    <p className="text-sm font-medium text-gray-700">{file.name}</p>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 font-medium mb-1">Choose a file or drag & drop it here</p>
                      <p className="text-xs text-gray-400">JPEG, PNG, upto 10MB</p>
                    </>
                  )}
                  <button
                    type="button"
                    className="mt-3 px-4 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                    onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                  >
                    Browse Files
                  </button>
                </div>
                <p className="text-xs text-gray-400 text-center mb-6 -mt-4">Upload images of your preferred document/image</p>

                {/* Due Date */}
                <Field label="Due Date" error={errors.dueDate} required>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="DD-MM-YYYY"
                      value={dueDate}
                      onChange={(e) => {
                        let v = e.target.value.replace(/\D/g, '');
                        if (v.length > 2) v = v.slice(0, 2) + '-' + v.slice(2);
                        if (v.length > 5) v = v.slice(0, 5) + '-' + v.slice(5);
                        setDueDateVal(v.slice(0, 10));
                      }}
                      className={clsx('pr-10', inputCls(!!errors.dueDate))}
                      maxLength={10}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </span>
                  </div>
                </Field>

                {/* Question Types */}
                <div className="mt-6">
                  <div className="flex items-center gap-2 mb-3">
                    <p className="text-sm font-semibold text-gray-800 flex-1">Question Type</p>
                    <p className="text-xs font-semibold text-gray-500 w-32 text-center">No. of Questions</p>
                    <p className="text-xs font-semibold text-gray-500 w-32 text-center">Marks</p>
                  </div>

                  {errors.questionConfigs && (
                    <p className="text-xs text-red-500 mb-2">{errors.questionConfigs}</p>
                  )}

                  <div className="space-y-3">
                    {configs.map((config, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="flex-1 relative">
                          <select
                            value={config.type}
                            onChange={(e) => updateConfig(i, 'type', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 appearance-none pr-8"
                          >
                            {QUESTION_TYPES.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </div>

                        <button
                          onClick={() => removeConfig(i)}
                          className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors shrink-0"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>

                        {/* Count stepper */}
                        <div className="flex items-center gap-1 w-28">
                          <button onClick={() => clampCount(i, -1)} className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold">−</button>
                          <span className="flex-1 text-center text-sm font-medium text-gray-800">{config.count}</span>
                          <button onClick={() => clampCount(i, 1)} className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold">+</button>
                        </div>

                        {/* Marks stepper */}
                        <div className="flex items-center gap-1 w-28">
                          <button onClick={() => clampMarks(i, -0.5)} className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold">−</button>
                          <span className="flex-1 text-center text-sm font-medium text-gray-800">{config.marksPerQuestion}</span>
                          <button onClick={() => clampMarks(i, 0.5)} className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-100 text-sm font-bold">+</button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add button */}
                  <button
                    onClick={addConfig}
                    disabled={configs.length >= QUESTION_TYPES.length}
                    className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-40"
                  >
                    <div className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center text-white">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </div>
                    Add Question Type
                  </button>

                  {/* Summary */}
                  <div className="mt-4 text-right space-y-0.5">
                    <p className="text-sm text-gray-700">Total Questions : <span className="font-semibold">{totalQuestions}</span></p>
                    <p className="text-sm text-gray-700">Total Marks : <span className="font-semibold">{totalMarks}</span></p>
                  </div>
                </div>

                {/* Additional Info */}
                <div className="mt-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Additional Information <span className="font-normal text-gray-400">(For better output)</span>
                  </label>
                  <div className="relative">
                    <textarea
                      placeholder="e.g Generate a question paper for 3 hour exam duration..."
                      value={additionalInstructions}
                      onChange={(e) => setAdditionalInstructions(e.target.value)}
                      rows={4}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 resize-none bg-gray-50/50 pr-10"
                    />
                    <button className="absolute bottom-3 right-3 text-gray-400 hover:text-gray-600 transition-colors">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                        <line x1="12" y1="19" x2="12" y2="23" />
                        <line x1="8" y1="23" x2="16" y2="23" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Nav */}
          <div className="fixed bottom-0 left-[280px] right-0 bg-white border-t border-gray-100 px-8 py-4 flex items-center justify-between">
            <button
              onClick={() => step > 0 ? setStep(0) : router.push('/')}
              className="flex items-center gap-2 px-6 py-2.5 border border-gray-200 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              Previous
            </button>

            {step === 0 ? (
              <button
                onClick={() => {
                  const errs: FormErrors = {};
                  if (!title.trim()) errs.title = 'Required';
                  if (!subject.trim()) errs.subject = 'Required';
                  if (!grade.trim()) errs.grade = 'Required';
                  if (!topic.trim()) errs.topic = 'Required';
                  setErrors(errs);
                  if (Object.keys(errs).length === 0) setStep(1);
                }}
                className="flex items-center gap-2 px-6 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-full text-sm font-medium transition-colors"
              >
                Next
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-2 px-6 py-2.5 bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white rounded-full text-sm font-medium transition-colors"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    Creating...
                  </>
                ) : (
                  <>
                    Generate
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </>
                )}
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function Field({ label, children, error, required }: { label: string; children: React.ReactNode; error?: string; required?: boolean }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

function inputCls(hasError: boolean) {
  return clsx(
    'w-full px-4 py-2.5 rounded-xl border text-sm text-gray-700 focus:outline-none focus:ring-2 transition-colors bg-white',
    hasError
      ? 'border-red-300 focus:ring-red-500/20 focus:border-red-500'
      : 'border-gray-200 focus:ring-orange-500/20 focus:border-orange-500'
  );
}
