import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseAppEntity } from '../base.entity';
import { UserEntity } from './user.entity';
import { JobEntity } from './job.entity';
import { InterviewQuestionEntity } from './interview-question.entity';

export enum InterviewStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

@Entity('interviews')
export class InterviewEntity extends BaseAppEntity {
  @Column({ name: 'user_id' })
  userId!: string;

  @Column({ name: 'job_id' })
  jobId!: string;

  @Column({
    type: 'enum',
    enum: InterviewStatus,
    default: InterviewStatus.IN_PROGRESS,
  })
  status!: InterviewStatus;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt?: Date | null;

  @ManyToOne(() => UserEntity, (user) => user.interviews, { eager: false })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity;

  @ManyToOne(() => JobEntity, (job) => job.interviews, {
    eager: true,
  })
  @JoinColumn({ name: 'job_id' })
  job!: JobEntity;

  @OneToMany(() => InterviewQuestionEntity, (question) => question.interview, {
    cascade: true,
  })
  questions!: InterviewQuestionEntity[];
}

