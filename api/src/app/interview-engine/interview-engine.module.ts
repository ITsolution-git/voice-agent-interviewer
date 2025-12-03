import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { InterviewEngineService } from './interview-engine.service';
import { OpenAiModule } from '../openai/openai.module';

@Module({
  imports: [ConfigModule, OpenAiModule],
  providers: [InterviewEngineService],
  exports: [InterviewEngineService],
})
export class InterviewEngineModule {}

