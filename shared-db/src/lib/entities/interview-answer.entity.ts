import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseAppEntity } from '../base.entity';
import { InterviewQuestionEntity } from './interview-question.entity';

@Entity('interview_answers')
export class InterviewAnswerEntity extends BaseAppEntity {
  @Column({ name: 'question_id' })
  questionId!: string;

  @ManyToOne(() => InterviewQuestionEntity, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question!: InterviewQuestionEntity;

  @Column({ name: 'answer_text', type: 'text', nullable: true })
  answerText?: string | null;

  @Column({ name: 'transcript_raw', type: 'text', nullable: true })
  transcriptRaw?: string | null;

  @Column({ type: 'int', nullable: true })
  score?: number | null;

  @Column({ name: 'evaluation_summary', type: 'text', nullable: true })
  evaluationSummary?: string | null;

  @Column({ name: 'followup_message', type: 'text', nullable: true })
  followupMessage?: string | null;
}

