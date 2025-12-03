import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { OPENAI_CLIENT } from '../openai/openai.module';
import {
  EVALUATION_PROMPT_TEMPLATE,
  QUESTION_PROMPT_TEMPLATE,
} from './prompts';
import { JobEntity } from '@shared-db';
import { InterviewEvaluationDto } from '@shared-types';

interface QuestionJson {
  topic: string;
  question: string;
}

@Injectable()
export class InterviewEngineService {
  private readonly logger = new Logger(InterviewEngineService.name);
  private readonly questionModel: string;
  private readonly evalModel: string;

  constructor(
    @Inject(OPENAI_CLIENT) private readonly openai: OpenAI,
    private readonly config: ConfigService,
  ) {
    this.questionModel =
      this.config.get<string>('OPENAI_QUESTION_MODEL') ?? 'gpt-4o-mini';
    this.evalModel =
      this.config.get<string>('OPENAI_EVAL_MODEL') ?? 'gpt-4o-mini';
  }

  async generateQuestion(
    job: JobEntity,
    order: number,
    topic: string,
    previousSummary: string,
  ): Promise<{ questionText: string; topic: string; order: number }> {
    const prompt = QUESTION_PROMPT_TEMPLATE.replace(
      '{jobTitle}',
      job.title,
    )
      .replace(
        '{topicsArray}',
        job.topics?.length ? job.topics.join(', ') : topic,
      )
      .replace('{focusTopic}', topic)
      .replace('{previousSummary}', previousSummary || 'None yet.');

    const json = await this.callJsonModel<QuestionJson>(
      prompt,
      this.questionModel,
    );
    return {
      order,
      questionText: json.question,
      topic,
    };
  }

  async evaluateAnswer(
    question: string,
    answerText: string,
    previousSummary: string,
  ): Promise<InterviewEvaluationDto> {
    const prompt = EVALUATION_PROMPT_TEMPLATE.replace(
      '{previousSummary}',
      previousSummary || 'None yet.',
    )
      .replace('{questionText}', question)
      .replace('{answerText}', answerText || 'No verbal answer captured.');

    const json = await this.callJsonModel<InterviewEvaluationDto>(
      prompt,
      this.evalModel,
    );
    return json;
  }

  private async callJsonModel<T>(prompt: string, model: string): Promise<T> {
    const completion = await this.openai.chat.completions.create({
      model,
      temperature: 0.6,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You must respond with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      this.logger.error('OpenAI response missing content');
      throw new Error('Failed to parse OpenAI response');
    }

    try {
      return JSON.parse(text);
    } catch (error) {
      this.logger.error('Failed to parse JSON from OpenAI', error as Error);
      throw new Error('OpenAI did not return valid JSON');
    }
  }
}

