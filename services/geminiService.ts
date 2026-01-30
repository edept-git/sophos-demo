import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { SophosState, GeneratedPlan, BopppsBucket, ImprovedSectionResponse, QCAnalysis, MediaResource } from "../types";
import { SOPHOS_SYSTEM_PROMPT, SOPHOS_IMPROVE_SYSTEM_PROMPT, SOPHOS_QC_SYSTEM_PROMPT, BELT_PROFILES, ACTIVITY_CATEGORIES, QUICK_ACTIVITIES } from "../constants";

// Helper for Exponential Backoff
const retryWithBackoff = async <T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 2000
): Promise<T> => {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      // Check for 429 or Resource Exhausted
      const isQuotaError = 
        error?.code === 429 || 
        error?.status === 429 || 
        error?.status === 'RESOURCE_EXHAUSTED' ||
        (error?.message && error.message.includes('429'));
        
      if (isQuotaError && i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.warn(`Gemini API Quota/Rate Limit hit. Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      
      throw error;
    }
  }
  throw lastError;
};

export const generateLessonPlan = async (inputs: SophosState): Promise<GeneratedPlan> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please select a paid API key via the Google AI Studio settings.");
  }

  const ai = new GoogleGenAI({ apiKey });

  // Optimization: Providing the specific session activity constraints the model's search space,
  // allowing it to "converge" on a plan structure faster without hallucinatory brainstorming.
  const sessionActivitiesStr = inputs.instructionalDesign.sessionActivity.length > 0 
    ? inputs.instructionalDesign.sessionActivity.join(', ')
    : "Unspecified - Select most appropriate based on Subject, Belt Level, Teaching Style and Time";

  let specialStyleInstructions = "";
  if (inputs.instructionalDesign.teachingStyle === 'Storytelling') {
    specialStyleInstructions = `
    *** STORYTELLING MODE ACTIVE (MANDATORY NARRATIVE ARC) ***
    1. BRIDGE-IN (The Hook): You MUST introduce a specific, tangible "Problem Statement" (Fictional or Real-World). This problem must be initially UNSOLVABLE by the students.
    2. BODY (Participatory Learning): Each concept taught must be presented as a specific "tool" or "key" required to solve a part of that initial problem.
    3. TONE: Conversational, suspenseful, using analogies.
    4. POST-ASSESSMENT (Step 5): The assessment MUST be the resolution of the Bridge-In problem. Students must apply the "tools" (concepts) they just learned to SOLVE the initial problem statement as proof of knowledge.
    `;
  }

  // Retrieve the profile for the selected belt
  const beltProfile = BELT_PROFILES[inputs.classProfile.medianBelt];

  const userPrompt = `
    GENERATE SESSION PLAN BASED ON INPUTS:

    A. CURRICULUM CONTEXT
    - Program: ${inputs.curriculum.program}
    - Course: ${inputs.curriculum.course}
    - Module: ${inputs.curriculum.module}
    - Chapter: ${inputs.curriculum.chapter}
    - Topics: ${inputs.curriculum.topic}
    - Lecture: ${inputs.curriculum.lectureNumber} / ${inputs.curriculum.totalLectures}
    - Objectives: ${inputs.curriculum.objectives}
    - Bibliography: ${inputs.curriculum.bibliography}
    *** RESEARCH INSTRUCTION ***: Use the Google Search tool to research the bibliography entries listed above. Find key concepts, summaries, or recent updates related to these texts to ensure the lesson content is accurate and grounded.

    B. CLASS PROFILE (BELT LEVEL: ${inputs.classProfile.medianBelt})
    *** BELT PROFILE RECOMMENDATIONS (DEFAULT BEHAVIOR) ***
    - Cognitive Depth Expected: ${beltProfile.cognitive}
    - Nature of Explanation: ${beltProfile.explanation}
    - Examples Used: ${beltProfile.examples}
    - Student Task Type: ${beltProfile.tasks}
    - Assessment Expectation: ${beltProfile.assessment}
    - Instructor Behavior: ${beltProfile.instructor}
    
    *** OVERRIDE RULE ***: If the "Preferred Methods" or "Allowed Methods" listed below in Section C conflict with the Belt Profile above, the Explicit Methods in Section C take PRECEDENCE. (e.g. If Belt suggests "Heavy Hand-holding" but Preferred Method is "Self-Discovery", use Self-Discovery).

    - Prerequisite Hist: ${inputs.classProfile.prerequisitePerformance}
    - Language: ${inputs.classProfile.languageProficiency}
    - Size: ${inputs.classProfile.classSize}
    - Setup: ${inputs.classProfile.setup}

    C. INSTRUCTIONAL DESIGN
    - AVAILABLE SESSION ACTIVITIES: ${sessionActivitiesStr}
    - CRITICAL INSTRUCTION: You MUST incorporate selected activities into 'Participatory Learning' OR 'Post-Assessment'.
    - Allowed Methods: ${inputs.instructionalDesign.allowedMethods.join(', ')}
    - Preferred: ${inputs.instructionalDesign.preferredMethods}
    - Style: ${inputs.instructionalDesign.teachingStyle}
    ${specialStyleInstructions}
    - Session Duration: ${inputs.durationMinutes} minutes (STRICT LIMIT)

    D. PREVIOUS CONTEXT
    - Prev Objectives: ${inputs.previousContext.prevObjectives}
    - Unfinished: ${inputs.previousContext.unfinishedConcepts}
    - Misconceptions: ${inputs.previousContext.misconceptions}

    E. ASSESSMENT & MEDIA
    1. Inline Image Prompts: Inside the BOPPPS plan, whenever a visual is needed, write a descriptive prompt labeled [Fig.x.y].
    2. Assessment: In the plan text, define Method, Data Collection, Questions, Count, Type, and Complexity.
    3. Consolidated List: At the end of the JSON, populate "mediaAndResources".
    4. FORMATTING REMINDER: Use HTML <ol> tags for all step-by-step plans in JSON fields.
  `;

  // Construct parts for multimodal input
  const parts: any[] = [{ text: userPrompt }];

  // Append attachments if available
  if (inputs.curriculum.attachments && inputs.curriculum.attachments.length > 0) {
      parts.push({ text: "\n\n*** ATTACHED REFERENCE MATERIALS ***\nPlease use the following attached files to inform the content, examples, and structure of the lesson plan." });
      
      inputs.curriculum.attachments.forEach(att => {
         parts.push({
             inlineData: {
                 mimeType: att.mimeType,
                 data: att.data
             }
         });
      });
  }

  try {
    const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        systemInstruction: SOPHOS_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.4, // Lower temperature for more structured/deterministic output
        tools: [{ googleSearch: {} }] // Enable Google Search for Bibliography research
      },
    }));

    const text = response.text;
    if (!text) {
      throw new Error("No content generated.");
    }

    // Parse JSON
    try {
        const jsonResponse = JSON.parse(text) as GeneratedPlan;
        return jsonResponse;
    } catch (e) {
        console.error("JSON Parse Error", e);
        throw new Error("Failed to parse the generated plan. The engine might have encountered an error.");
    }

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const improveLessonSection = async (
  planMetadata: GeneratedPlan['metadata'],
  currentBucket: BopppsBucket,
  userInstruction: string
): Promise<ImprovedSectionResponse> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key is missing.");
    }
  
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
      GLOBAL CONTEXT:
      - Title: ${planMetadata.lectureTitle}
      - Context: ${planMetadata.context}
      - Belt: ${planMetadata.medianBelt}
      - Duration: ${planMetadata.duration}

      SECTION TO IMPROVE:
      - Stage: ${currentBucket.stage}
      - Current Purpose: ${currentBucket.purpose}
      - Current Plan: ${currentBucket.structuredPlan}

      USER INSTRUCTION:
      "${userInstruction}"

      REQUIREMENTS:
      1. Rewrite the 'structuredPlan', 'teacherActions', and 'studentActions' based on the user instruction.
      2. Ensure you use HTML <ol> tags for the lists.
      3. Update the 'purpose' and 'timeAllocation' if the instruction necessitates it.
      4. Keep the tone appropriate for ${planMetadata.medianBelt} belt.
      5. Add any new visuals to the 'newMedia' array and reference them in text as [Fig.X.Y].
    `;

    try {
        const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: prompt,
          config: {
            systemInstruction: SOPHOS_IMPROVE_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            temperature: 0.5,
          },
        }));
    
        const text = response.text;
        if (!text) throw new Error("No content generated.");
        
        return JSON.parse(text) as ImprovedSectionResponse;

    } catch (error) {
        console.error("Improvement Error:", error);
        throw error;
    }
};

export const generateQCAnalysis = async (plan: GeneratedPlan): Promise<QCAnalysis> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key is missing.");
    }

    const ai = new GoogleGenAI({ apiKey });

    // We send a simplified version of the plan to save context window, focusing on the execution steps
    const planContext = plan.boppps.map(b => ({
        stage: b.stage,
        time: b.timeAllocation,
        purpose: b.purpose,
        plan: b.structuredPlan,
        teacher: b.teacherActions,
        student: b.studentActions
    }));

    const prompt = `
      ANALYZE LESSON PLAN FOR QUALITY:
      Context: ${plan.metadata.context} (${plan.metadata.duration}, ${plan.metadata.medianBelt} Belt)
      
      PLAN EXECUTION FLOW:
      ${JSON.stringify(planContext, null, 2)}
      
      Review the plan against the criteria defined in the system prompt.
    `;

    try {
        const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                systemInstruction: SOPHOS_QC_SYSTEM_PROMPT,
                responseMimeType: "application/json",
                temperature: 0.3,
            }
        }));

        const text = response.text;
        if (!text) throw new Error("No QC content generated.");
        return JSON.parse(text) as QCAnalysis;

    } catch (error) {
        console.error("QC Analysis Error:", error);
        throw error;
    }
}

export const generateAssetContent = async (asset: MediaResource, context: string): Promise<{ data: string | Blob, type: 'image' | 'text' }> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });

  if (asset.category.toLowerCase().includes('image')) {
      // Generate Image
      const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
          model: 'gemini-2.5-flash-image', // Default to flash-image for speed/cost
          contents: {
              parts: [{ text: `Create an educational illustration: ${asset.description}. Style: Clean, modern, academic, white background.` }]
          },
          config: {
             imageConfig: { aspectRatio: "16:9" }
          }
      }));
      
      for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData && part.inlineData.data) {
              const byteCharacters = atob(part.inlineData.data);
              const byteNumbers = new Array(byteCharacters.length);
              for (let i = 0; i < byteCharacters.length; i++) {
                  byteNumbers[i] = byteCharacters.charCodeAt(i);
              }
              const byteArray = new Uint8Array(byteNumbers);
              return { data: new Blob([byteArray], { type: 'image/png' }), type: 'image' };
          }
      }
      throw new Error("No image data returned.");

  } else if (asset.category.toLowerCase() === 'code') {
      // Generate Code
      const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Context: ${context}.
          Task: Write the source code for the following asset.
          Asset Label: ${asset.label}
          Description: ${asset.description}
          
          Only return the raw code. No markdown formatting, no explanation.`,
      }));
      return { data: response.text || "// No code generated", type: 'text' };
  } else {
      // Generate Generic Content (Text file for presentation outlines, items, etc.)
      const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Context: ${context}.
          Task: Create the content for the following educational asset.
          Category: ${asset.category}
          Description: ${asset.description}
          
          Return a detailed, structured output suitable for a .txt or .md file.`,
      }));
      return { data: response.text || "No content generated", type: 'text' };
  }
}

export const suggestActivities = async (inputs: SophosState): Promise<string[]> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key missing");
    
    const ai = new GoogleGenAI({ apiKey });

    // Flatten all possible activities
    const allActivities = new Set<string>();
    QUICK_ACTIVITIES.forEach(a => allActivities.add(a));
    Object.values(ACTIVITY_CATEGORIES).forEach(list => list.forEach(a => allActivities.add(a)));
    const activitiesList = Array.from(allActivities).join(", ");

    const prompt = `
        TASK: Suggest 3-5 distinct session activities for a lesson plan based on the provided context.
        
        CONTEXT:
        - Topic: ${inputs.curriculum.topic}
        - Objectives: ${inputs.curriculum.objectives}
        - Class Belt Level: ${inputs.classProfile.medianBelt}
        - Teaching Style: ${inputs.instructionalDesign.teachingStyle}
        - Duration: ${inputs.durationMinutes} minutes
        - Class Size: ${inputs.classProfile.classSize}

        AVAILABLE ACTIVITIES:
        ${activitiesList}

        INSTRUCTIONS:
        - Select 3 to 5 activities that best fit the class profile and teaching style.
        - The activities must be EXACT strings from the "AVAILABLE ACTIVITIES" list.
        - Return ONLY a JSON array of strings. No markdown, no explanation.
    `;

    try {
        const response = await retryWithBackoff<GenerateContentResponse>(() => ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.3
            }
        }));
        
        const text = response.text;
        if (!text) return [];
        return JSON.parse(text) as string[];

    } catch (e) {
        console.error("Failed to suggest activities", e);
        return [];
    }
}
