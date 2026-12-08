export type ExperienceLevel = "Beginner" | "Intermediate" | "Advanced";

export interface DeclaredSkill {
  name: string;
  level: number;
}

export interface StudentProfile {
  id: string;
  name: string;
  education: string;
  yearOfStudy: string;
  experienceLevel: ExperienceLevel;
  interests: string[];
  currentSkills: DeclaredSkill[];
  careerGoal: string;
  isUndecided: boolean;
  hoursPerWeek: number;
  targetWeeks: number;
  bioOrResume?: string;
  updatedAt: string;
}

export interface CompetencyTarget {
  name: string;
  targetLevel: number;
}

export interface CareerPathOption {
  id: string;
  role: string;
  tagline: string;
  matchScore: number;
  demandSignal: "High Growth" | "Very High" | "Steady";
  avgEntryRange: string;
  whyItFits: string;
  dayInLife: string;
  transferableSkills: string[];
  skillsToDevelop: string[];
  coreCompetencies: CompetencyTarget[];
  firstAction: string;
  starterProjectIdea: string;
  estimatedWeeks: number;
}

export interface SkillEntry {
  name: string;
  category: string;
  selfLevel: number;
  verifiedLevel: number | null;
  targetLevel: number;
  status: "strong" | "needs_verification" | "gap";
  priority: "high" | "medium" | "low";
  rationale: string;
}

export interface SkillGapReport {
  targetRole: string;
  summary: string;
  existingStrengths: string[];
  criticalGaps: string[];
  recommendedNextStep: string;
  skills: SkillEntry[];
  generatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  skill: string;
  difficulty: "Foundational" | "Applied" | "Advanced";
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AssessmentResult {
  id: string;
  skillFocus: string;
  scorePercent: number;
  calibratedLevel: number;
  correctCount: number;
  totalCount: number;
  weakConcepts: string[];
  summary: string;
  completedAt: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  skillTag: string;
  completed: boolean;
  source?: "roadmap" | "interview_gap" | "skill_quiz" | "job_gap";
  resourceTitle?: string;
  resourceUrl?: string;
}

export interface RoadmapPhase {
  id: string;
  weekRange: string;
  title: string;
  learningFocus: string;
  suggestedActivity: string;
  milestoneDeliverable: string;
  tasks: RoadmapTask[];
}

export interface LearningRoadmap {
  id: string;
  targetRole: string;
  hoursPerWeek: number;
  targetWeeks: number;
  adaptationNote?: string;
  generatedAt: string;
  phases: RoadmapPhase[];
}

export interface ProjectMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectBlueprint {
  id: string;
  title: string;
  level: "Beginner" | "Intermediate" | "Capstone";
  tagline: string;
  problemSolved: string;
  recruiterValue: string;
  targetRole: string;
  gapSkillsClosed: string[];
  techStack: string[];
  architectureNotes: string;
  estimatedHours: number;
  milestones: ProjectMilestone[];
  resumeBullets: string[];
  status: "not_started" | "in_progress" | "completed";
  githubUrl?: string;
}

export type InterviewMode =
  | "Technical"
  | "ML Science & GenAI"
  | "System Design"
  | "Coding & Algorithms"
  | "Leadership & Research Impact (STAR)"
  | "Behavioral";

export interface InterviewTurn {
  id: string;
  mode: InterviewMode;
  question: string;
  skillTested: string;
  userAnswer: string;
  scores: {
    technical: number;
    clarity: number;
    depth: number;
    overall: number;
  };
  whatWorked: string;
  whatWasMissing: string;
  modelAnswer: string;
  weakTopics: string[];
  pushedToRoadmap?: boolean;
  createdAt: string;
}

export interface ActivityEvent {
  id: string;
  label: string;
  timestamp: string;
  type: "skill" | "roadmap" | "project" | "interview" | "career";
}

export interface FocusSession {
  id: string;
  minutes: number;
  taskTitle?: string;
  at: string;
}

export interface SyncedEvidenceQuote {
  skillLabel: string;
  quote: string;
  lineNumber: number;
  depthTier: string;
}

export interface SyncedProofSummary {
  roleLabel: string;
  syncedAt: string;
  quotes: SyncedEvidenceQuote[];
  nextProofTask?: {
    skillLabel: string;
    title: string;
    detail: string;
    artifact: string;
    doneCriterion: string;
    estimatedHours: number;
  };
}

export interface WorkspaceState {
  workspaceId: string;
  personaId?: string;
  evidenceSync?: SyncedProofSummary;
  profile: StudentProfile;
  careerPaths: CareerPathOption[];
  skillGap: SkillGapReport | null;
  assessments: AssessmentResult[];
  roadmap: LearningRoadmap | null;
  projects: ProjectBlueprint[];
  interviews: InterviewTurn[];
  activityLog: ActivityEvent[];
  focusSessions?: FocusSession[];
  lastSavedAt: string;
}

export interface ReadinessBreakdown {
  overall: number;
  skillsScore: number;
  roadmapScore: number;
  portfolioScore: number;
  interviewScore: number;
  verifiedCount: number;
  totalSkills: number;
  completedTasks: number;
  totalTasks: number;
  completedProjectMilestones: number;
  totalProjectMilestones: number;
  label: "Early Exploration" | "Building Foundations" | "Interview Contender" | "Industry Ready";
}

export interface StudyGuideResponse {
  taskTitle: string;
  mentalModel: string;
  keyConcepts: string[];
  commonPitfalls: string[];
  fifteenMinDrill: string;
  interviewTip: string;
}
