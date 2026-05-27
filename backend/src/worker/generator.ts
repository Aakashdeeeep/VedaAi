import Anthropic from '@anthropic-ai/sdk';
import { IAssignment } from '../models/Assignment';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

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
    const qType = TYPE_MAP[config.type] || 'short-answer';
    const sectionLetter = String.fromCharCode(65 + i);
    return {
      sectionTitle: `Section ${sectionLetter}`,
      questionType: config.type,
      apiType: qType,
      count: config.count,
      marksPerQuestion: config.marksPerQuestion,
      difficulty: config.difficulty || 'mixed',
    };
  });

  await onProgress(20, 'Sending to AI...');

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

CRITICAL: Respond ONLY with a valid JSON object. No markdown, no backticks, no explanations, no extra text before or after. The JSON must strictly follow this schema:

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

  await onProgress(70, 'Generating questions with AI...');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8000,
    messages: [{ role: 'user', content: prompt }],
  });

  await onProgress(90, 'Parsing AI response...');

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  let parsed: any;
  try {
    const text = content.text.trim();
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error('No JSON found in response');
    }
    parsed = JSON.parse(text.substring(jsonStart, jsonEnd + 1));
  } catch (err) {
    console.error('Failed to parse AI response:', content.text.substring(0, 500));
    throw new Error('Failed to parse AI response as JSON');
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
