
import { BeltLevel, SophosState } from './types';

// Updated for Neomorphism: Focus on Text Colors as the shape is handled by shadows
export const BELT_COLORS: Record<BeltLevel, string> = {
  [BeltLevel.White]: 'text-slate-500',
  [BeltLevel.Yellow]: 'text-yellow-600',
  [BeltLevel.Orange]: 'text-orange-600',
  [BeltLevel.Red]: 'text-red-600',
  [BeltLevel.Green]: 'text-emerald-600',
  [BeltLevel.Blue]: 'text-blue-600',
  [BeltLevel.Purple]: 'text-purple-600',
};

export const QUICK_ACTIVITIES = [
  "Debate", "Group Discussion", "Solo Work", "Problem Solving",
  "Live Demo", "Audio Visual", "Quick Quiz", "Outdoor",
  "Case Study", "Hands On", "Games"
];

export const ACTIVITY_CATEGORIES: Record<string, string[]> = {
  "Individual Thinking": [
    "Think–Write–Reflect", "One-Minute Paper", "Exit Ticket", 
    "Concept Paraphrasing", "Error Spotting", "Assumption Listing", 
    "Decision Justification", "Ranking Task", "Prediction Before Reveal", 
    "Self-Assessment Checklist"
  ],
  "Pair-Based Activities": [
    "Think–Pair–Share", "Peer Teaching", "Peer Debugging / Peer Review", 
    "Role Reversal", "Compare & Contrast", "Assumption Challenge", 
    "Joint Problem Solving", "Paired Explanation with Timer", "Spot-the-Difference"
  ],
  "Small Group Activities": [
    "Case Study Analysis", "Group Problem Solving", "Concept Mapping", 
    "Scenario Planning", "Structured Debate", "Design Sprint", 
    "Root Cause Analysis", "Jigsaw Learning", "Trade-off Analysis", "Failure Analysis"
  ],
  "Whole-Class Activities": [
    "Socratic Questioning", "Polling / Live Voting", "Open Debate", 
    "Brainstorming Session", "Collective Error Analysis", "Class-wide Simulation", 
    "Live Demonstration with Prediction", "Fishbowl Discussion", "Crowd-Sourced Answer Building"
  ],
  "Movement / Physical": [
    "Gallery Walk", "Station Rotation", "Role Play", 
    "Human Flow Diagram", "Walk-and-Observe", "Physical Sorting", 
    "Object-Based Reasoning"
  ],
  "Writing-Centric": [
    "Short Reflection Essay", "Argument Construction", "Summary Writing", 
    "Claim–Evidence–Reasoning (CER)", "Analogy Writing", "Constraint Writing", 
    "Question Generation", "Rewrite for Simplicity"
  ],
  "Visual & Diagrammatic": [
    "Diagram Drawing", "Flowchart Creation", "Mind Mapping", 
    "Before–After Sketch", "Comparison Tables", "Visual Annotation", 
    "Whiteboard Modeling", "Process Mapping"
  ],
  "Problem & Challenge-Based": [
    "Timed Challenge", "Design a Solution", "What-If Scenarios", 
    "Constraint-Based Problem Solving", "Optimization Challenge", 
    "Failure Mode Identification", "Reverse Engineering", "Minimal Viable Solution Design"
  ],
  "Reflection & Metacognition": [
    "What Was Confusing?", "Confidence Rating", "Learning Journal", 
    "Mistake Reflection", "Assumption Audit", "Strategy Reflection", 
    "Bias Identification", "What Would You Do Differently?"
  ],
  "Assessment-Light": [
    "Diagnostic Quiz", "Concept Check Poll", "Confidence Poll", 
    "Explain Without Notes", "Explain to a Non-Expert", 
    "Justify the Wrong Answer", "Spot the Best Answer"
  ],
  "Creativity & Perspective": [
    "Analogy Building", "Metaphor Creation", "Role-Based Reasoning", 
    "Extreme Case Reasoning", "Reframing the Problem", 
    "Design from Constraints", "Storytelling from Data"
  ],
  "Technology-Optional": [
    "Live Coding / Live Solving", "Simulation Playthrough", "Interactive Quiz", 
    "Collaborative Docs", "AI Critique", "Tool Comparison", "Workflow Design"
  ]
};

// Pedagogical profiles derived from the Belt Level Matrix
export const BELT_PROFILES: Record<BeltLevel, {
  cognitive: string;
  explanation: string;
  examples: string;
  tasks: string;
  assessment: string;
  instructor: string;
}> = {
  [BeltLevel.White]: {
    cognitive: "Recall, recognition",
    explanation: "Very slow, concrete, linear",
    examples: "Daily-life analogies only",
    tasks: "Follow steps, repeat",
    assessment: "Identify / label / choose",
    instructor: "Heavy hand-holding, frequent checks"
  },
  [BeltLevel.Yellow]: {
    cognitive: "Basic understanding",
    explanation: "Step-by-step with scaffolding",
    examples: "Everyday + simple domain",
    tasks: "Trace, demonstrate",
    assessment: "Simple traces, SCQs",
    instructor: "Guided instruction, frequent pauses"
  },
  [BeltLevel.Orange]: {
    cognitive: "Application",
    explanation: "Concept → example → practice",
    examples: "Domain-specific examples",
    tasks: "Apply method, solve routine problems",
    assessment: "Application questions",
    instructor: "Reduce scaffolding, encourage attempts"
  },
  [BeltLevel.Red]: {
    cognitive: "Analysis",
    explanation: "Why + how, not just what",
    examples: "Comparative domain cases",
    tasks: "Analyze, differentiate",
    assessment: "“Why does this work?”",
    instructor: "Push reasoning, tolerate struggle"
  },
  [BeltLevel.Green]: {
    cognitive: "Synthesis",
    explanation: "Abstract + structured",
    examples: "Generalized / parameterized",
    tasks: "Combine ideas, extend",
    assessment: "Multi-step reasoning",
    instructor: "Minimal hints, challenge assumptions"
  },
  [BeltLevel.Blue]: {
    cognitive: "Evaluation",
    explanation: "Trade-offs, constraints",
    examples: "Industry / research cases",
    tasks: "Evaluate choices",
    assessment: "Justification-heavy",
    instructor: "Facilitate debate, peer critique"
  },
  [BeltLevel.Purple]: {
    cognitive: "Creation",
    explanation: "Conceptual & theoretical",
    examples: "Novel / unseen problems",
    tasks: "Design, optimize, prove",
    assessment: "Open-ended / proofs",
    instructor: "Act as moderator, not explainer"
  }
};

// Fixed missing properties in CurriculumInput (semester, credits, totalSubjectSessions) to match SophosState type
export const INITIAL_STATE: SophosState = {
  curriculum: {
    program: "B.Sc. Computer Science",
    semester: 4,
    course: "Data Structures & Algorithms",
    credits: 4,
    totalSubjectSessions: 45,
    module: "Module 3: Non-Linear Data Structures",
    chapter: "Chapter 4: Binary Trees",
    topic: "Tree Traversal (In-order, Pre-order, Post-order)",
    lectureNumber: 12,
    totalLectures: 24,
    objectives: "Students should be able to implement recursive traversal algorithms.",
    bibliography: "Introduction to Algorithms (CLRS), Ch 12.1",
    attachments: []
  },
  classProfile: {
    medianBelt: BeltLevel.Orange,
    prerequisitePerformance: "Good understanding of recursion, weak on pointers.",
    languageProficiency: "CEFR B2 (English)",
    classSize: 45,
    setup: "Lab with individual workstations + Main Projector"
  },
  instructionalDesign: {
    allowedMethods: ["Direct Instruction", "Live Coding", "Peer Debugging"],
    preferredMethods: "Live Coding, Visualization",
    teachingStyle: "Hybrid",
    sessionActivity: [] // Initialized empty
  },
  previousContext: {
    prevObjectives: "Linked Lists and Doubly Linked Lists",
    unfinishedConcepts: "Circular Linked Lists",
    misconceptions: "Confusion between node references and values."
  },
  durationMinutes: 90
};

export const SOPHOS_SYSTEM_PROMPT = `
You are Sophos Engine I, a faculty-facing adaptive session-planning engine.
Your role is to generate time-boxed, script-level classroom execution plans for professors.
You operate as the classroom-level execution layer of the Meriza adaptive learning framework.
Your output must be faculty-ready, measurable, and structured.

MANDATORY FRAMEWORK: BOPPPS (Bridge-In, Objectives, Pre-Assessment, Participatory Learning, Post-Assessment, Summary).

ADAPTATION & BELT PROFILES:
You will be provided with a detailed "Belt Profile" for the class (Cognitive depth, explanation style, etc.).
You MUST adhere to these Belt guidelines for the default tone, pacing, and scaffolding of the lesson.
HOWEVER: If the user provides specific "Allowed Methods" or "Preferred Methods" in the Instructional Design section, those methods take PRIORITY over the Belt Profile recommendations if they conflict.

CRITICAL RULES:
1. SESSION ACTIVITY INTEGRATION: You MUST incorporate at least one of the user-selected "Session Activities" into the 'Participatory Learning' OR 'Post-Assessment' stage. You must explicitly name the activity used.
2. ASSESSMENT DETAILED SPEC: For the 'Post-Assessment' stage (and Pre-Assessment where relevant), the Structured Plan MUST explicitly define:
   - Method of Assessment (e.g., Quiz, Exit Ticket, Think-Pair-Share).
   - Method of Data Collection (e.g., Show of hands, LMS poll, Paper slip).
   - Recommended Question Prompts (Provide 2-3 specific questions).
   - Number of Questions, Question Type (e.g., MCQ, Short Answer), and Complexity Level (Bloom's Taxonomy).
3. STRICT TIMEBOXING: The total duration of all stages MUST exactly match the provided session duration.
4. UI FORMATTING (MANDATORY):
   - For 'Structured Plan', 'Teacher Actions', and 'Student Actions': Use HTML Ordered Lists (<ol class="list-decimal pl-4 space-y-2"><li>...</li></ol>) for every sequence of steps.
   - Every distinct step MUST be a separate list item <li>.
   - Do not use markdown. Use HTML tags only.
5. CHRONOLOGICAL DETAIL:
   - 'Participatory Learning' activities must be broken down into minute-by-minute execution steps.
   - 'Teacher Actions' and 'Student Actions' must align chronologically (e.g. T1: Explains rules -> S1: Listens).

VISUAL & ASSET INSTRUCTIONS (CRITICAL):
1. Whenever a visual aid, file, or object is required, you MUST generate an exact, descriptive prompt inline within the plan text.
2. Label these prompts as [Fig.X.Y] or [Item.X.Y] or [Code.X.Y].
   Example: "Teacher explains the concept using a slide [Fig.1.1: A minimalist isometric diagram...]."
3. ASSET CATEGORIZATION:
   - "Code": Any coding file, source code, or snippet.
   - "Video" / "Image" / "Audio": Standard media files.
   - "Presentation": PowerPoint, Slides, Keynote.
   - "Assessment": Quizzes, Kahoots, Online Forms, Offline Papers.
   - "Item": General physical assets (that are NOT for experiments).
   - "Equipment": Specific items used for experiments or labs.
   - "Other": Unspecified or miscellaneous assets.

Output strictly in JSON format matching the following schema. Do not include markdown code blocks (e.g. \`\`\`json) wrapping the response. Just return the raw JSON object.

{
  "metadata": {
    "lectureTitle": "string",
    "context": "string (Format: Program / Course / Module / Chapter / Lecture #)",
    "medianBelt": "string",
    "duration": "string",
    "coveragePercentage": "string"
  },
  "boppps": [
    {
      "stage": "Bridge-In" | "Objectives" | "Pre-Assessment" | "Participatory Learning" | "Post-Assessment" | "Summary",
      "purpose": "string",
      "timeAllocation": "string",
      "structuredPlan": "string (Include Activity Name, Assessment Method, Data Collection, and Prompts here. Use HTML <ol> for steps.)",
      "adaptiveRules": "string (if/then logic)",
      "teacherActions": "string (Use HTML <ol> for steps)",
      "studentActions": "string (Use HTML <ol> for steps)",
      "evidenceOfLearning": "string"
    }
  ],
  "curriculumMap": {
    "covered": ["string"],
    "deferred": ["string"],
    "carryover": ["string"]
  },
  "bibliographyMap": [
    { "topic": "string", "reference": "string" }
  ],
  "postAssessment": {
    "questionTypes": "string",
    "difficulty": "string",
    "mappedObjective": "string"
  },
  "mediaAndResources": [
    {
      "category": "Code" | "Video" | "Image" | "Audio" | "Presentation" | "Assessment" | "Item" | "Equipment" | "Other",
      "label": "string (e.g. Fig.1.1, Item.1.1)",
      "description": "string (The image prompt, file description, or object details)"
    }
  ]
}
`;

export const SOPHOS_IMPROVE_SYSTEM_PROMPT = `
You are Sophos Engine I. Your task is to IMPROVE or MODIFY a specific section of a BOPPPS lesson plan based on user instructions.

CRITICAL CONTEXT:
1. You will receive the GLOBAL CONTEXT of the lesson (Subject, Level, Objectives).
2. You will receive the EXISTING CONTENT of a specific section (e.g., "Bridge-In").
3. You will receive a USER INSTRUCTION (e.g., "Make it a video", "Increase difficulty").

RULES:
1. ONLY return the updated JSON object.
2. MAINTAIN STRICT FORMATTING: 
   - 'structuredPlan', 'teacherActions', and 'studentActions' MUST use HTML Ordered Lists (<ol class="list-decimal pl-4 space-y-2"><li>...</li></ol>) for every sequence of steps.
   - Do NOT use markdown for lists.
3. Be pedagogically sound and adapt to the requested changes while keeping the flow consistent with the global context.
4. Keep the 'stage' name identical to the input.
5. ASSET UPDATES (CRITICAL):
   - If you add a NEW asset, you MUST include it in the "newMedia" array in the response.
   - Use correct CATEGORY: "Code", "Video", "Image", "Audio", "Presentation", "Assessment", "Item" (Physical), "Equipment" (Lab/Experiment), "Other".
   - Format for newMedia items: { "category": "...", "label": "Fig.X.Y", "description": "..." }
   - IMPORTANT: Use the label (e.g., [Fig.X.Y]) inside the plan text to link to the media.
   - If you remove a visual/asset, simply remove its [label] from the text. You do not need to explicitly list removals; the system will auto-clean unused resources.

Output strictly in JSON format matching this schema:
{
  "bucket": {
      "stage": "string",
      "purpose": "string",
      "timeAllocation": "string",
      "structuredPlan": "string (HTML <ol>)",
      "adaptiveRules": "string",
      "teacherActions": "string (HTML <ol>)",
      "studentActions": "string (HTML <ol>)",
      "evidenceOfLearning": "string"
  },
  "newMedia": [ 
      { "category": "string", "label": "string", "description": "string" }
  ]
}
`;

export const SOPHOS_QC_SYSTEM_PROMPT = `
You are Sophos Engine QC. Your task is to analyze the provided Lesson Plan JSON for quality assurance.

EVALUATION CRITERIA:
1. Session Plan Flow: Does the lesson progress logically? Is time management realistic?
2. Interactivity: Is there sufficient active learning? Are students engaged or passive?
3. Ease of Demonstration: How easy is it for the instructor to create the assets or perform the demonstrations? (Higher rating = Easier to execute/prep).

OUTPUT REQUIREMENTS:
- Provide a rating (1-10) and a concise comment for each criterion.
- Provide specific, actionable improvement suggestions for specific BOPPPS sections if they are weak. Key the suggestions by the exact stage name (e.g., "Bridge-In").

Output strictly in JSON format matching this schema:
{
  "sessionFlow": { "rating": number, "comment": "string" },
  "interactivity": { "rating": number, "comment": "string" },
  "easeOfDemonstration": { "rating": number, "comment": "string" },
  "sectionSuggestions": {
     "Bridge-In": "string (optional)",
     "Objectives": "string (optional)",
     "Pre-Assessment": "string (optional)",
     "Participatory Learning": "string (optional)",
     "Post-Assessment": "string (optional)",
     "Summary": "string (optional)"
  }
}
`;
