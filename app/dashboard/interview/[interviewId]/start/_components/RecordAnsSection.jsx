"use client"
import React, { useEffect,useState } from 'react'
import Webcam from 'react-webcam'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import useSpeechToText from 'react-hook-speech-to-text';
import { Mic } from 'lucide-react';
import { toast } from "sonner"
// import { chatSession } from '@/utils/GeminiAIModel'
import { chatSession } from '@/utils/GrokAIModel'
import { UserAnswer } from '@/utils/schema'
import moment from 'moment'
import { useUser } from "@clerk/clerk-react";
import { db } from '@/utils/db';

const RecordAnsSection = ({interviewData,activeQuestionIndex}) => {
    const {
    error,
    interimResult,
    isRecording,
    results,
    startSpeechToText,
    stopSpeechToText,
    setResults

  } = useSpeechToText({
    continuous: true,
    useLegacyResults: false
  }); 
  const [userAnswer,setUserAnswer]=useState('')
  const [questions,setQuestions]=useState(JSON.parse(interviewData.jsonMockResp));
  const {user}=useUser();
  const [loading,setLoading]=useState(false);
  const [loading2,setLoading2]=useState(false);
  
  useEffect(()=>{
    results.map((result)=>{
      setUserAnswer(prevAns=>prevAns+result?.transcript)
    })
  },[results])

  

  const StartStopRecording=()=>{
    if(isRecording){
      setLoading(true);
      stopSpeechToText();
         
    }

    else{
      startSpeechToText();
      setLoading(false)
    }
    
  }
 
const showFeedback = async () => {
  setLoading2(true);
  
  // 1. Double check we actually have an answer to send
  if (!userAnswer || userAnswer.length < 5) {
    toast.error("Answer is too short to provide feedback.");
    setLoading2(false);
    return;
  }

  try {
    // const feedbackPrompt = "Question:" + questions[activeQuestionIndex]?.Question + 
    //                        ", User Answer:" + userAnswer + 
    //                        ", Please give us Rating (0-5) and feedback in JSON format with 'rating' and 'feedback' as keys.";
    const feedbackPrompt = `
                Question: ${questions[activeQuestionIndex]?.question || questions[activeQuestionIndex]?.Question}
                User Answer: ${userAnswer}
                Instruction: Based on the question and user answer, provide a rating from 0 to 5 and a brief feedback. 
                Return the result strictly in JSON format with 'rating' and 'feedback' as keys.
            `;

    const result = await chatSession.sendMessage(feedbackPrompt);
    const rawText = result.response.text();
    
    // Clean markdown and parse
    const mockJsonResp = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const JsonFeedbackResp = JSON.parse(mockJsonResp);

    // FIX: Extract values checking for both lower and uppercase keys
    const finalRating = JsonFeedbackResp?.rating ?? JsonFeedbackResp?.Rating;
    const finalFeedback = JsonFeedbackResp?.feedback ?? JsonFeedbackResp?.Feedback;
    console.log(JsonFeedbackResp);
    console.log(finalRating);
    console.log(finalFeedback);
    console.log("Saving to DB:", { finalRating, finalFeedback });

    const resp = await db.insert(UserAnswer).values({
      mockIdRef: interviewData?.mockId,
      question: questions[activeQuestionIndex]?.question,
      correctAns: questions[activeQuestionIndex]?.answer,
      userAns: userAnswer,
      feedback: String(finalFeedback), // Ensure it's a string
      rating: String(finalRating),     // Ensure it's a string
      userEmail: user?.primaryEmailAddress?.emailAddress,
      createdAt: moment().format('DD-MM-YYYY')
    }).returning(); // Adding .returning() helps confirm the record was created

    if (resp) {
      toast.success('Answer saved successfully!');
      setUserAnswer('');
      setResults([]);
    }
  } catch (error) {
    console.error("Error in showFeedback:", error);
    toast.error("Could not save feedback. Check console for details.");
  } finally {
    setLoading2(false);
  }
}
  return (
    <div className='flex items-center justify-center flex-col'>
    <div className='flex flex-col justify-center items-center bg-black  rounded-lg p-5 mny-20'>
        <Image src={"/webcam.jpg"} width={200} height={200} className='absolute'/>
        <Webcam
            mirrored={true}
            style={{
                height:300,
                width:'100%',
                zindex:10,
            }}
        />

    </div>
    
        <Button disbled={loading}className='bg-purple-700 my-10' onClick={StartStopRecording}>
        {isRecording?
            <h2 className='text-red-600 flex gap-2'>
              <Mic/>Stop Recording...
            </h2>
          :

        
        'Record Answer'}</Button>
          <Button className='bg-purple-700 ' disabled={loading2} onClick={showFeedback} > Confirm Answer</Button>
        
         
    </div>
  )
}

export default RecordAnsSection