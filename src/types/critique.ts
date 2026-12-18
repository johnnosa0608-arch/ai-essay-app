export type EssayType =
  | 'Argumentative'
  | 'Literary Analysis'
  | 'College Admissions'
  | 'Research Paper'
  | 'Personal Narrative'
  | 'Op-Ed';

export type AudienceLevel =
  | 'High School'
  | 'Undergraduate'
  | 'Graduate'
  | 'Publication';

export type AnnotationCategory =
  | 'strength'
  | 'clarity'
  | 'logic'
  | 'style'
  | 'mechanics';

export interface RubricCriterion {
  criterion: string;
  score: number;
  maxScore: number;
  verdict: string;
  feedback: string;
  actionableStep: string;
}

export interface EssayAnnotation {
  id: string;
  quote: string;
  category: AnnotationCategory;
  title: string;
  comment: string;
  suggestedRevision: string;
}

export interface CritiqueResult {
  overallAssessment: {
    summary: string;
    thesisClarity: string;
    readinessLabel: string;
    estimatedGradeBand: string;
    strengths: string[];
    priorities: string[];
  };
  rubric: RubricCriterion[];
  openingHookCritique: string;
  conclusionCritique: string;
  annotations: EssayAnnotation[];
}

export interface RewriteOption {
  label: string;
  revisedText: string;
  rationale: string;
}

export interface EditorChatMessage {
  id: string;
  role: 'user' | 'editor';
  text: string;
}

export interface SavedDraft {
  id: string;
  title: string;
  essayType: EssayType;
  audienceLevel: AudienceLevel;
  essayText: string;
  updatedAt: string;
  critique: CritiqueResult | null;
}
