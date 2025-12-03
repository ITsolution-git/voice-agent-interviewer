import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  InterviewAnswerEntity,
  InterviewEntity,
  InterviewQuestionEntity,
  InterviewStatus,
  JobEntity,
} from '@shared-db';
import {
  CreateInterviewDto,
  InterviewDto,
  InterviewEvaluationDto,
  InterviewNextDto,
  InterviewNextResponseDto,
  InterviewQuestionDto,
  InterviewQuestionReviewDto,
  InterviewReviewDto,
  InterviewSessionDto,
} from '@shared-types';
import { Repository } from 'typeorm';
import { UserEntity } from '@shared-db';
import { JobsService } from '../jobs/jobs.service';
import { InterviewEngineService } from '../interview-engine/interview-engine.service';

@Injectable()
export class InterviewsService {
  private readonly questionsPerTopic: number;

  constructor(
    @InjectRepository(InterviewEntity)
    private readonly interviewsRepository: Repository<InterviewEntity>,
    @InjectRepository(InterviewQuestionEntity)
    private readonly questionsRepository: Repository<InterviewQuestionEntity>,
    @InjectRepository(InterviewAnswerEntity)
    private readonly answersRepository: Repository<InterviewAnswerEntity>,
    private readonly jobsService: JobsService,
    private readonly interviewEngine: InterviewEngineService,
    private readonly configService: ConfigService,
  ) {
    const configuredValue = Number(
      this.configService.get<string>('QUESTIONS_PER_TOPIC') ?? '2',
    );
    this.questionsPerTopic = Number.isNaN(configuredValue)
      ? 2
      : Math.max(1, configuredValue);
  }

  async createInterview(
    user: UserEntity,
    payload: CreateInterviewDto,
  ): Promise<InterviewSessionDto> {
    const job = await this.requireJob(payload.jobId);
    const interview = await this.interviewsRepository.save(
      this.interviewsRepository.create({
        userId: user.id,
        jobId: job.id,
        job,
        status: InterviewStatus.IN_PROGRESS,
      }),
    );

    const firstTopic = this.selectNextTopic(job, []);
    const questionData = await this.interviewEngine.generateQuestion(
      job,
      1,
      firstTopic,
      '',
    );

    const question = await this.questionsRepository.save(
      this.questionsRepository.create({
        interviewId: interview.id,
        order: questionData.order,
        questionText: questionData.questionText,
        topic: questionData.topic,
      }),
    );

    interview.questions = [question];
    interview.job = job;

    return this.buildSessionDto(interview, question);
  }

  async listUserInterviews(user: UserEntity): Promise<InterviewDto[]> {
    const interviews = await this.interviewsRepository.find({
      where: { userId: user.id },
      relations: {
        job: true,
        questions: {
          answers: true,
        },
      },
      order: {
        createdAt: 'DESC',
        questions: {
          order: 'ASC',
        },
      },
    });
    return interviews.map((interview) => this.toInterviewDto(interview));
  }

  async getInterview(
    user: UserEntity,
    interviewId: string,
  ): Promise<InterviewSessionDto> {
    const interview = await this.loadInterviewForUser(interviewId, user.id);
    return this.buildSessionDto(interview);
  }

  async getInterviewReview(
    user: UserEntity,
    interviewId: string,
  ): Promise<InterviewReviewDto> {
    const interview = await this.loadInterviewForUser(interviewId, user.id);
    const questions =
      [...(interview.questions ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((question) => this.toQuestionReviewDto(question)) ?? [];
    return {
      interview: this.toInterviewDto(interview),
      questions,
    };
  }

  async advanceInterview(
    user: UserEntity,
    interviewId: string,
    payload: InterviewNextDto,
  ): Promise<InterviewNextResponseDto> {
    const interview = await this.loadInterviewForUser(interviewId, user.id);
    if (interview.status === InterviewStatus.COMPLETED) {
      throw new ForbiddenException('Interview already completed');
    }
    const job = interview.job as JobEntity;
    const totalQuestions = this.getTotalQuestions(job);

    const questionsSorted = [...(interview.questions ?? [])].sort(
      (a, b) => a.order - b.order,
    );
    const previousQuestion =
      (payload.previousQuestionId &&
        questionsSorted.find((q) => q.id === payload.previousQuestionId)) ??
      questionsSorted[questionsSorted.length - 1];

    if (!previousQuestion) {
      throw new NotFoundException('Previous question not found');
    }

    const historySummary = this.buildHistorySummary(
      interview.questions,
      previousQuestion.id,
    );

    let evaluation: InterviewEvaluationDto | null = null;
    if (payload.answerText || payload.transcriptRaw) {
      evaluation = await this.interviewEngine.evaluateAnswer(
        previousQuestion.questionText,
        payload.answerText ?? payload.transcriptRaw ?? '',
        historySummary,
      );

      let answerEntity =
        previousQuestion.answers?.[previousQuestion.answers.length - 1] ?? null;

      if (answerEntity) {
        answerEntity.answerText = payload.answerText ?? null;
        answerEntity.transcriptRaw = payload.transcriptRaw ?? null;
        answerEntity.score = evaluation?.score ?? null;
        answerEntity.evaluationSummary = evaluation?.summary ?? null;
        answerEntity.followupMessage = evaluation?.followupMessage ?? null;
      } else {
        answerEntity = this.answersRepository.create({
          questionId: previousQuestion.id,
          answerText: payload.answerText,
          transcriptRaw: payload.transcriptRaw,
          score: evaluation?.score ?? null,
          evaluationSummary: evaluation?.summary ?? null,
          followupMessage: evaluation?.followupMessage ?? null,
        });
      }

      const savedAnswer = await this.answersRepository.save(answerEntity);

      previousQuestion.answers = [savedAnswer];
    }

    const answeredCount = this.getAnsweredQuestionCount(interview.questions);
    if (answeredCount >= totalQuestions) {
      interview.status = InterviewStatus.COMPLETED;
      interview.completedAt = new Date();
      await this.interviewsRepository.save(interview);
      return {
        nextQuestion: null,
        evaluation,
        interviewStatus: interview.status,
        answeredCount,
        totalQuestions,
        topicProgress: this.getTopicProgress(job, interview.questions),
      };
    }

    const nextTopic = this.selectNextTopic(
      job,
      this.getAnsweredQuestions(interview.questions),
    );
    const questionData = await this.interviewEngine.generateQuestion(
      job,
      answeredCount + 1,
      nextTopic,
      this.buildHistorySummary(interview.questions),
    );

    const nextQuestion = await this.questionsRepository.save(
      this.questionsRepository.create({
        interviewId: interview.id,
        order: questionData.order,
        questionText: questionData.questionText,
        topic: questionData.topic,
      }),
    );

    interview.questions = [...(interview.questions ?? []), nextQuestion];

    return {
      nextQuestion: this.toQuestionDto(nextQuestion),
      evaluation,
      interviewStatus: interview.status,
      answeredCount: this.getAnsweredQuestionCount(interview.questions),
      totalQuestions,
      topicProgress: this.getTopicProgress(job, interview.questions),
    };
  }

  private async loadInterviewForUser(id: string, userId: string) {
    const interview = await this.interviewsRepository.findOne({
      where: { id, userId },
      relations: {
        job: true,
        questions: {
          answers: true,
        },
      },
      order: {
        questions: {
          order: 'ASC',
        },
      },
    });
    if (!interview) {
      throw new NotFoundException('Interview not found');
    }
    return interview;
  }

  private async requireJob(jobId: string): Promise<JobEntity> {
    const job = await this.jobsService.findById(jobId);
    if (!job) {
      throw new NotFoundException('Job not found');
    }
    return job;
  }

  private toInterviewDto(interview: InterviewEntity): InterviewDto {
    return {
      id: interview.id,
      status: interview.status,
      completedAt: interview.completedAt?.toISOString() ?? null,
      job: this.jobsService.toDto(interview.job as JobEntity),
      lastQuestion: this.getCurrentQuestionDto(interview),
      lastEvaluation: this.getLastEvaluation(interview),
      totalQuestions: this.getTotalQuestions(interview.job as JobEntity),
    };
  }

  private toQuestionDto(question?: InterviewQuestionEntity | null) {
    if (!question) return null;
    const dto: InterviewQuestionDto = {
      id: question.id,
      order: question.order,
      text: question.questionText,
      topic: question.topic ?? null,
    };
    return dto;
  }

  private buildSessionDto(
    interview: InterviewEntity,
    currentQuestion?: InterviewQuestionEntity | null,
    evaluation?: InterviewEvaluationDto | null,
  ): InterviewSessionDto {
    const job = interview.job as JobEntity;
    return {
      interview: this.toInterviewDto(interview),
      currentQuestion:
        currentQuestion !== undefined
          ? this.toQuestionDto(currentQuestion)
          : this.getCurrentQuestionDto(interview),
      evaluation: evaluation ?? null,
      answeredCount: this.getAnsweredQuestionCount(interview.questions),
      totalQuestions: this.getTotalQuestions(job),
      questionsPerTopic: this.questionsPerTopic,
      topicProgress: this.getTopicProgress(job, interview.questions),
    };
  }

  private getLastEvaluation(interview: InterviewEntity) {
    const currentQuestion = this.getCurrentQuestion(interview);
    const answer = currentQuestion?.answers?.[currentQuestion.answers.length - 1];
    if (!answer) return null;
    return this.toEvaluationDto(answer);
  }

  private toEvaluationDto(answer: InterviewAnswerEntity): InterviewEvaluationDto {
    return {
      score: answer.score ?? null,
      summary: answer.evaluationSummary ?? null,
      followupMessage: answer.followupMessage ?? null,
    };
  }

  private toQuestionReviewDto(
    question: InterviewQuestionEntity,
  ): InterviewQuestionReviewDto {
    const answer = question.answers?.[question.answers.length - 1];
    return {
      id: question.id,
      order: question.order,
      topic: question.topic ?? null,
      questionText: question.questionText,
      answerText: answer?.answerText ?? null,
      transcriptRaw: answer?.transcriptRaw ?? null,
      score: answer?.score ?? null,
      evaluationSummary: answer?.evaluationSummary ?? null,
      followupMessage: answer?.followupMessage ?? null,
      answeredAt: answer?.createdAt?.toISOString() ?? null,
    };
  }

  private getCurrentQuestion(interview: InterviewEntity) {
    if (!interview.questions?.length) return null;
    return [...interview.questions].sort((a, b) => a.order - b.order).at(-1) ?? null;
  }

  private getCurrentQuestionDto(interview: InterviewEntity) {
    return this.toQuestionDto(this.getCurrentQuestion(interview));
  }

  private getTotalQuestions(job: JobEntity): number {
    const topicCount = this.getTopics(job).length;
    return topicCount * this.questionsPerTopic;
  }

  private getTopics(job: JobEntity): string[] {
    if (job.topics && job.topics.length > 0) {
      return job.topics;
    }
    return ['general'];
  }

  private getAnsweredQuestions(
    questions: InterviewQuestionEntity[] = [],
  ): InterviewQuestionEntity[] {
    return questions.filter(
      (question) => (question.answers?.length ?? 0) > 0,
    );
  }

  private getAnsweredQuestionCount(
    questions: InterviewQuestionEntity[] = [],
  ): number {
    return this.getAnsweredQuestions(questions).length;
  }

  private getTopicProgress(
    job: JobEntity,
    questions: InterviewQuestionEntity[] = [],
  ): Record<string, number> {
    const topics = this.getTopics(job);
    const progress: Record<string, number> = topics.reduce(
      (acc, topic) => ({ ...acc, [topic]: 0 }),
      {},
    );

    this.getAnsweredQuestions(questions).forEach((question) => {
      const topic = question.topic ?? topics[0];
      if (progress[topic] !== undefined) {
        progress[topic] += 1;
      }
    });

    return progress;
  }

  private selectNextTopic(
    job: JobEntity,
    answeredQuestions: InterviewQuestionEntity[] = [],
  ): string {
    const topics = this.getTopics(job);
    const progress = this.getTopicProgress(job, answeredQuestions);
    const sorted = topics
      .map((topic) => ({
        topic,
        count: progress[topic] ?? 0,
      }))
      .sort((a, b) => a.count - b.count);
    return sorted[0]?.topic ?? topics[0];
  }

  private buildHistorySummary(
    questions: InterviewQuestionEntity[] = [],
    excludeQuestionId?: string,
  ) {
    const parts = questions
      .filter((question) => question.id !== excludeQuestionId)
      .map((question) => {
        const answer =
          question.answers?.[question.answers.length - 1];
        if (!answer) return null;
        return `Q${question.order}: ${question.questionText}
A: ${answer.answerText ?? 'N/A'}
Score: ${answer.score ?? 'N/A'}
Summary: ${answer.evaluationSummary ?? 'N/A'}`;
      })
      .filter((snippet): snippet is string => Boolean(snippet));
    return parts.join('\n---\n') || '';
  }
}

