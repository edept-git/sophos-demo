
export enum BeltLevel {
  White = 'White',
  Yellow = 'Yellow',
  Orange = 'Orange',
  Red = 'Red',
  Green = 'Green',
  Blue = 'Blue',
  Purple = 'Purple'
}

export type UserRole = 'Author' | 'Admin';
export type AppView = 'dashboard' | 'program-directory' | 'faculty-profile' | 'admin';

export interface Faculty {
  id: string;
  name: string;
  designation: string;
  avatar: string;
}

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string; // Base64 string
  status: 'scanning' | 'clean' | 'infected';
}

export interface CurriculumInput {
  program: string;
  semester: number;
  course: string;
  credits: number;
  totalSubjectSessions: number;
  module: string;
  chapter: string;
  topic: string;
  lectureNumber: number;
  totalLectures: number; // For the chapter/sequence
  objectives: string;
  bibliography: string;
  attachments: Attachment[];
}

export interface ClassProfileInput {
  medianBelt: BeltLevel;
  prerequisitePerformance: string; 
  languageProficiency: string; 
  classSize: number;
  setup: string; 
}

export interface InstructionalDesignInput {
  allowedMethods: string[];
  preferredMethods: string;
  teachingStyle: 'Structured' | 'Adaptive' | 'Hybrid' | 'Storytelling';
  sessionActivity: string[]; 
}

export interface PreviousContextInput {
  prevObjectives: string;
  unfinishedConcepts: string;
  misconceptions: string;
}

export interface SophosState {
  curriculum: CurriculumInput;
  classProfile: ClassProfileInput;
  instructionalDesign: InstructionalDesignInput;
  previousContext: PreviousContextInput;
  durationMinutes: number;
}

export interface BopppsBucket {
  stage: string;
  purpose: string;
  timeAllocation: string;
  structuredPlan: string;
  adaptiveRules: string;
  teacherActions: string;
  studentActions: string;
  evidenceOfLearning: string;
}

export interface MediaResource {
  category: 'Code' | 'Video' | 'Image' | 'Audio' | 'Presentation' | 'Assessment' | 'Item' | 'Equipment' | 'Other';
  label: string; 
  description: string; 
}

export interface GeneratedPlan {
  metadata: {
    lectureTitle: string;
    context: string;
    medianBelt: string;
    duration: string;
    coveragePercentage: string;
    qcAverage?: number; 
  };
  boppps: BopppsBucket[];
  curriculumMap: {
    covered: string[];
    deferred: string[];
    carryover: string[];
  };
  bibliographyMap: Array<{ topic: string; reference: string }>;
  postAssessment: {
    questionTypes: string;
    difficulty: string;
    mappedObjective: string;
  };
  mediaAndResources: MediaResource[];
}

export interface ImprovedSectionResponse {
  bucket: BopppsBucket;
  newMedia: MediaResource[];
}

export interface QCAnalysis {
  sessionFlow: { rating: number; comment: string };
  interactivity: { rating: number; comment: string };
  easeOfDemonstration: { rating: number; comment: string };
  sectionSuggestions: Record<string, string>; 
}

export interface SubjectMeta {
  name: string;
  program: string;
  semester: number;
  credits: number;
  totalSessions: number;
  assignedFacultyId?: string;
}

export interface SavedPlanRecord {
  id: string;
  plan: GeneratedPlan;
  originalState: SophosState; 
  courseName: string;
  lectureNumber: number;
  timestamp: number;
  qcScore: number;
}

export interface ImprovedSectionResponse {
  bucket: BopppsBucket;
  newMedia: MediaResource[];
}
