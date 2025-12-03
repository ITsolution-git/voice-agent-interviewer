import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { JobDto } from './jobs';

export type InterviewStatusDto = 'in_progress' | 'completed';

export class CreateInterviewDto {
  @IsUUID()
  jobId!: string;
}

export class InterviewNextDto {
  @IsOptional()
  @IsUUID()
  previousQuestionId?: string | null;

  @IsOptional()
  @IsString()
  answerText?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  transcriptRaw?: string | null;
}

export interface InterviewQuestionDto {
  id: string;
  text: string;
  order: number;
  topic?: string | null;
}

export interface InterviewEvaluationDto {
  score?: number | null;
  summary?: string | null;
  followupMessage?: string | null;
}

export interface InterviewDto {
  id: string;
  status: InterviewStatusDto;
  completedAt?: string | null;
  job: JobDto;
  lastQuestion?: InterviewQuestionDto | null;
  lastEvaluation?: InterviewEvaluationDto | null;
  totalQuestions: number;
}

export interface InterviewSessionDto {
  interview: InterviewDto;
  currentQuestion: InterviewQuestionDto | null;
  evaluation: InterviewEvaluationDto | null;
  answeredCount: number;
  totalQuestions: number;
  questionsPerTopic: number;
  topicProgress: Record<string, number>;
}

export interface InterviewNextResponseDto {
  nextQuestion: InterviewQuestionDto | null;
  evaluation: InterviewEvaluationDto | null;
  interviewStatus: InterviewStatusDto;
  answeredCount: number;
  totalQuestions: number;
  topicProgress: Record<string, number>;
}

export interface InterviewQuestionReviewDto {
  id: string;
  order: number;
  topic?: string | null;
  questionText: string;
  answerText?: string | null;
  transcriptRaw?: string | null;
  score?: number | null;
  evaluationSummary?: string | null;
  followupMessage?: string | null;
  answeredAt?: string | null;
}

export interface InterviewReviewDto {
  interview: InterviewDto;
  questions: InterviewQuestionReviewDto[];
}

