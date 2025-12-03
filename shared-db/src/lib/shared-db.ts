export * from './base.entity';
export * from './entities/user.entity';
export * from './entities/job.entity';
export * from './entities/interview.entity';
export * from './entities/interview-question.entity';
export * from './entities/interview-answer.entity';

import { JobEntity } from './entities/job.entity';
import { UserEntity } from './entities/user.entity';
import { InterviewEntity } from './entities/interview.entity';
import { InterviewQuestionEntity } from './entities/interview-question.entity';
import { InterviewAnswerEntity } from './entities/interview-answer.entity';

export const SHARED_DB_ENTITIES = [
  UserEntity,
  JobEntity,
  InterviewEntity,
  InterviewQuestionEntity,
  InterviewAnswerEntity,
] as const;
