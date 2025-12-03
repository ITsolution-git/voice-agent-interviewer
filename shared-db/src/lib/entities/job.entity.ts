import { Column, Entity, OneToMany } from 'typeorm';
import { BaseAppEntity } from '../base.entity';
import { InterviewEntity } from './interview.entity';

@Entity('jobs')
export class JobEntity extends BaseAppEntity {
  @Column()
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column('text', { array: true, default: '{}' })
  topics!: string[];

  @OneToMany(() => InterviewEntity, (interview) => interview.job)
  interviews!: InterviewEntity[];
}

