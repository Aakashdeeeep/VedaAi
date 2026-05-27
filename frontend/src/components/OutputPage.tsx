'use client';
import { useRef, useState } from 'react';
import { Paper } from '@/types';

interface Props {
  paper: Paper;
  onRegenerate: () => void;
  isRegenerating: boolean;
}

const difficultyBadge = (d: string) => {
  if (d === 'easy') return 'text-green-700 bg-green-100';
  if (d === 'hard') return 'text-red-700 bg-red-100';
  return 'text-orange-700 bg-orange-100';
};

const difficultyLabel = (d: string) => {
  if (d === 'easy') return 'Easy';
  if (d === 'hard') return 'Challenging';
  return 'Moderate';
};

export default function OutputPage({ paper, onRegenerate, isRegenerating }: Props) {
  const paperRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!paperRef.current) return;
    setDownloading(true);
    try {
      const { default: html2canvas } = await import('html2canvas');
      const { default: jsPDF } = await import('jspdf');

      const canvas = await html2canvas(paperRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let y = 10;
      let remaining = imgHeight;

      while (remaining > 0) {
        const drawHeight = Math.min(pageHeight - 20, remaining);
        const sourceY = imgHeight - remaining;
        pdf.addImage(imgData, 'JPEG', 10, y, imgWidth, imgHeight, '', 'FAST');
        remaining -= drawHeight;
        if (remaining > 0) {
          pdf.addPage();
          y = 10;
        }
      }

      pdf.save(`${paper.title || 'question-paper'}.pdf`);
    } catch (err) {
      console.error('PDF download error:', err);
    } finally {
      setDownloading(false);
    }
  };

  let qCounter = 0;

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Dark Banner */}
      <div className="bg-gray-900 px-8 py-5 flex items-center justify-between gap-4">
        <p className="text-gray-200 text-sm italic leading-relaxed max-w-2xl">
          Certainly, Lakshya! Here are customized Question Paper for your {paper.subject} Grade {paper.grade} classes on the {paper.topic} chapters:
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 border border-gray-500 hover:border-gray-300 text-gray-200 hover:text-white rounded-full py-2 px-4 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {downloading ? 'Generating...' : 'Download as PDF'}
          </button>
          <button
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="flex items-center gap-2 border border-orange-500 hover:bg-orange-500/10 text-orange-400 rounded-full py-2 px-4 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            {isRegenerating ? 'Regenerating...' : 'Regenerate'}
          </button>
        </div>
      </div>

      {/* Paper Card */}
      <div className="p-8">
        <div ref={paperRef} className="bg-white rounded-2xl p-10 max-w-3xl mx-auto shadow-sm">
          {/* School Header */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Delhi Public School, Sector-4, Bokaro</h1>
            <p className="text-base font-semibold text-gray-700">Subject: {paper.subject}</p>
            <p className="text-base font-semibold text-gray-700">Class: {paper.grade}</p>
          </div>

          {/* Time & Marks */}
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Time Allowed:</span> {paper.duration || 60} minutes
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Maximum Marks:</span> {paper.totalMarks}
            </p>
          </div>

          {/* General Instruction */}
          <p className="text-sm font-bold text-gray-900 mb-5">
            All questions are compulsory unless stated otherwise.
          </p>

          {/* Student Info */}
          <div className="mb-7 space-y-1.5">
            <p className="text-sm text-gray-700">Name: <span className="inline-block w-48 border-b border-gray-400"></span></p>
            <p className="text-sm text-gray-700">Roll Number: <span className="inline-block w-32 border-b border-gray-400"></span></p>
            <p className="text-sm text-gray-700">Class: <span className="inline-block w-12 border-b border-gray-400"></span> Section: <span className="inline-block w-12 border-b border-gray-400"></span></p>
          </div>

          {/* Sections */}
          {paper.sections.map((section, si) => {
            return (
              <div key={section.id} className="mb-8">
                <h2 className="text-base font-bold text-center text-gray-900 mb-1">{section.title}</h2>
                <p className="text-sm font-bold text-gray-800 mb-0.5">
                  {section.questions[0]?.type
                    ? section.questions[0].type
                        .split('-')
                        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                        .join(' ') + ' Questions'
                    : 'Questions'}
                </p>
                <p className="text-sm italic text-gray-500 mb-4">{section.instruction}</p>

                <div className="space-y-4">
                  {section.questions.map((q, qi) => {
                    qCounter++;
                    const num = qCounter;
                    return (
                      <div key={q.id}>
                        <div className="flex items-start gap-2">
                          <span className="text-sm font-medium text-gray-800 shrink-0">{num}.</span>
                          <div className="flex-1">
                            <div className="flex items-start gap-2 flex-wrap">
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${difficultyBadge(q.difficulty)}`}
                              >
                                {difficultyLabel(q.difficulty)}
                              </span>
                              <span className="text-sm text-gray-800">{q.text}</span>
                              <span className="text-xs font-medium text-gray-500 shrink-0 ml-auto">
                                [{q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}]
                              </span>
                            </div>
                            {q.options && q.options.length > 0 && (
                              <div className="mt-2 ml-6 space-y-1">
                                {q.options.map((opt, oi) => (
                                  <p key={oi} className="text-sm text-gray-700">{opt}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* End */}
          <p className="text-sm font-bold text-center text-gray-900 mt-8 mb-8 pt-4 border-t border-gray-200">
            End of Question Paper
          </p>

          {/* Answer Key */}
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-base font-bold text-gray-900 mb-4">Answer Key:</h3>
            {(() => {
              let akCounter = 0;
              return paper.sections.map((section) =>
                section.questions.map((q) => {
                  akCounter++;
                  return (
                    <div key={q.id} className="mb-3">
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">{akCounter}.</span> {q.answer}
                      </p>
                    </div>
                  );
                })
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
