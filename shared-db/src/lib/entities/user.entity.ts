import { Column, Entity, OneToMany } from 'typeorm';
import { BaseAppEntity } from '../base.entity';
import { InterviewEntity } from './interview.entity';

@Entity('users')
export class UserEntity extends BaseAppEntity {
  @Column({ unique: true })
  email!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @OneToMany(() => InterviewEntity, (interview) => interview.user)
  interviews!: InterviewEntity[];
}

