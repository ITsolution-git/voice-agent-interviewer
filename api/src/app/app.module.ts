import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SHARED_DB_ENTITIES } from '@shared-db';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { JobsModule } from './jobs/jobs.module';
import { InterviewEngineModule } from './interview-engine/interview-engine.module';
import { InterviewsModule } from './interviews/interviews.module';
import { TtsModule } from './tts/tts.module';
import { SttModule } from './stt/stt.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const baseConfig = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: config.get('DB_SYNC') === 'true',
          entities: [...SHARED_DB_ENTITIES],
        };

        const databaseUrl = config.get<string>('DATABASE_URL');
        if (databaseUrl) {
          return {
            ...baseConfig,
            url: databaseUrl,
            ssl:
              config.get('DB_SSL') === 'true'
                ? { rejectUnauthorized: false }
                : undefined,
          };
        }

        return {
          ...baseConfig,
          host: config.get<string>('DB_HOST', 'localhost'),
          port: Number(config.get<string>('DB_PORT', '5432')),
          username: config.get<string>('DB_USERNAME', 'postgres'),
          password: config.get<string>('DB_PASSWORD', 'postgres'),
          database: config.get<string>('DB_DATABASE', 'micro1_voice_agent'),
        };
      },
    }),
    UsersModule,
    AuthModule,
    JobsModule,
    InterviewEngineModule,
    InterviewsModule,
    TtsModule,
    SttModule,
  ],
})
export class AppModule {}
