import { NextResponse } from 'next/server';
import { chatSession } from '@/utils/GrokAIModel';

export async function POST(request) {
  try {
    const body = await request.json();
    const { jobPosition, jobDesc, jobExperience } = body;
    
    // Validation
    if (!jobPosition || !jobDesc || !jobExperience) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Generate prompt
    const InputPrompt = `Job Role: ${jobPosition}, Job Description: ${jobDesc}, Experience: ${jobExperience}. 
    Generate ${process.env.NEXT_PUBLIC_INTERVIEW_QUESTION_COUNT || 5} interview questions and answers in JSON format. 
    The JSON should be an array of objects where each object has "question" and "answer" fields. 
    Return ONLY the JSON.`;
    
    // Call AI
    const result = await chatSession.sendMessage(InputPrompt);
    const rawText = result.response.text();
    
    // Extract JSON
    const jsonMatch = rawText.match(/\[[\s\S]*\]/) || rawText.match(/\{[\s\S]*\}/);
    
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'No JSON found in AI response', rawResponse: rawText },
        { status: 500 }
      );
    }
    
    const parsedResp = JSON.parse(jsonMatch[0]);
    
    // Normalize to array
    const arrayToSave = Array.isArray(parsedResp) 
      ? parsedResp 
      : (parsedResp.interviewQuestions || parsedResp.questions || [parsedResp]);
    
    // Validate question count
    if (arrayToSave.length !== parseInt(process.env.NEXT_PUBLIC_INTERVIEW_QUESTION_COUNT || 5)) {
      console.warn(`Expected ${process.env.NEXT_PUBLIC_INTERVIEW_QUESTION_COUNT} questions, got ${arrayToSave.length}`);
    }
    
    return NextResponse.json({
      success: true,
      questionCount: arrayToSave.length,
      questions: arrayToSave,
      rawResponse: rawText // For debugging
    });
    
  } catch (error) {
    console.error('Error generating questions:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate questions', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}