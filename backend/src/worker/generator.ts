import { GoogleGenerativeAI } from '@google/generative-ai';
import { IAssignment } from '../models/Assignment';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const TYPE_MAP: Record<string, string> = {
  'Multiple Choice Questions': 'multiple-choice',
  'Short Questions': 'short-answer',
  'Long Questions': 'long-answer',
  'True/False Questions': 'true-false',
  'Fill in the Blanks': 'fill-in-the-blank',
  'Essay Questions': 'essay',
  'Diagram/Graph-Based Questions': 'short-answer',
  'Numerical Problems': 'short-answer',
};

export async function generatePaper(
  assignment: IAssignment,
  onProgress: (progress: number, message: string) => Promise<void>
) {
  await onProgress(10, 'Preparing prompt...');

  const sections = assignment.questionConfigs.map((config, i) => {
    const sectionLetter = String.fromCharCode(65 + i);
    return {
      sectionTitle: `Section ${sectionLetter}`,
      questionType: config.type,
      apiType: TYPE_MAP[config.type] || 'short-answer',
      count: config.count,
      marksPerQuestion: config.marksPerQuestion,
      difficulty: config.difficulty || 'mixed',
    };
  });

  await onProgress(20, 'Sending to Gemini AI...');

  const sectionPrompts = sections
    .map(
      (s) =>
        `- Section "${s.sectionTitle}": ${s.count} ${s.questionType} questions, ${s.marksPerQuestion} marks each, difficulty: ${s.difficulty}`
    )
    .join('\n');

  const prompt = `You are an expert educational content creator. Generate a question paper for the following assignment.

Assignment Details:
- Title: ${assignment.title}
- Subject: ${assignment.subject}
- Grade/Class: ${assignment.grade}
- Topic: ${assignment.topic}
- Total Marks: ${assignment.totalMarks}
- Duration: ${assignment.duration || 60} minutes
${assignment.additionalInstructions ? `- Additional Instructions: ${assignment.additionalInstructions}` : ''}

Sections to generate:
${sectionPrompts}

CRITICAL: Respond ONLY with a valid JSON object. No markdown, no backticks, no explanations, no extra text before or after the JSON. The JSON must strictly follow this schema:

{
  "title": "string - descriptive title",
  "sections": [
    {
      "title": "Section A",
      "instruction": "string - instruction for this section",
      "questions": [
        {
          "text": "full question text",
          "type": "multiple-choice|short-answer|long-answer|true-false|fill-in-the-blank|essay",
          "difficulty": "easy|medium|hard",
          "marks": number,
          "options": ["A) option1","B) option2","C) option3","D) option4"],
          "answer": "model answer text"
        }
      ]
    }
  ]
}

Rules:
- Only include "options" array for multiple-choice and true-false questions
- For true-false, options should be ["A) True","B) False"]
- Each question must have a complete, educational answer
- Difficulty should be appropriate for Grade ${assignment.grade}
- Make questions specific to "${assignment.topic}" in ${assignment.subject}
- Generate exactly the number of questions specified for each section`;

  await onProgress(70, 'Generating questions with Gemini AI...');

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: 8192,
      temperature: 0.7,
    },
  });

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  await onProgress(90, 'Parsing AI response...');

  let parsed: any;
  try {
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) throw new Error('No JSON found in response');
    parsed = JSON.parse(text.substring(jsonStart, jsonEnd + 1));
  } catch (err) {
    console.error('Failed to parse Gemini response:', text.substring(0, 500));
    throw new Error('Failed to parse Gemini response as JSON');
  }

  if (!parsed.sections || !Array.isArray(parsed.sections)) {
    throw new Error('Invalid paper structure: missing sections');
  }

  await onProgress(95, 'Processing paper structure...');

  return {
    title: parsed.title || assignment.title,
    sections: parsed.sections.map((section: any, si: number) => ({
      id: `section-${si}`,
      title: section.title || `Section ${String.fromCharCode(65 + si)}`,
      instruction: section.instruction || 'Answer all questions.',
      questions: (section.questions || []).map((q: any, qi: number) => ({
        id: `q-${si}-${qi}`,
        text: q.text || '',
        type: q.type || 'short-answer',
        difficulty: q.difficulty || 'medium',
        marks: q.marks || sections[si]?.marksPerQuestion || 1,
        sectionId: `section-${si}`,
        options: q.options || [],
        answer: q.answer || '',
      })),
      totalMarks: (section.questions || []).reduce((sum: number, q: any) => sum + (q.marks || 0), 0),
    })),
  };
}
