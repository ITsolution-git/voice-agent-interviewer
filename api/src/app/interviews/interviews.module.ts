import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  InterviewAnswerEntity,
  InterviewEntity,
  InterviewQuestionEntity,
} from '@shared-db';
import { InterviewsService } from './interviews.service';
import { InterviewsController } from './interviews.controller';
import { JobsModule } from '../jobs/jobs.module';
import { InterviewEngineModule } from '../interview-engine/interview-engine.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      InterviewEntity,
      InterviewQuestionEntity,
      InterviewAnswerEntity,
    ]),
    JobsModule,
    InterviewEngineModule,
  ],
  providers: [InterviewsService],
  controllers: [InterviewsController],
})
export class InterviewsModule {}

