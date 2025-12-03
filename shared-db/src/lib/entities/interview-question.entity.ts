import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseAppEntity } from '../base.entity';
import { InterviewEntity } from './interview.entity';
import { InterviewAnswerEntity } from './interview-answer.entity';

@Entity('interview_questions')
export class InterviewQuestionEntity extends BaseAppEntity {
  @Column()
  order!: number;

  @Column({ name: 'question_text', type: 'text' })
  questionText!: string;

  @Column({ nullable: true })
  topic?: string | null;

  @Column({ name: 'interview_id' })
  interviewId!: string;

  @ManyToOne(() => InterviewEntity, (interview) => interview.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'interview_id' })
  interview!: InterviewEntity;

  @OneToMany(() => InterviewAnswerEntity, (answer) => answer.question, {
    cascade: true,
  })
  answers!: InterviewAnswerEntity[];
}

