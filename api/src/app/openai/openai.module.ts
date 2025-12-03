import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

export const OPENAI_CLIENT = Symbol('OPENAI_CLIENT');

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: OPENAI_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const apiKey = config.get<string>('OPENAI_API_KEY');
        if (!apiKey) {
          Logger.warn(
            'OPENAI_API_KEY is not set. Interview AI features will fail until it is provided.',
            'OpenAiModule',
          );
        }
        return new OpenAI({ apiKey: apiKey ?? 'missing-key' });
      },
    },
  ],
  exports: [OPENAI_CLIENT],
})
export class OpenAiModule {}

