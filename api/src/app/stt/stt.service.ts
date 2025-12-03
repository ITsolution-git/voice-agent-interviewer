import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { toFile } from 'openai/uploads';
import { OPENAI_CLIENT } from '../openai/openai.module';

@Injectable()
export class SttService {
  private readonly logger = new Logger(SttService.name);
  private readonly transcribeModel: string;

  constructor(
    @Inject(OPENAI_CLIENT) private readonly openai: OpenAI,
    private readonly config: ConfigService,
  ) {
    this.transcribeModel =
      this.config.get<string>('OPENAI_TRANSCRIBE_MODEL') ??
      'gpt-4o-mini-transcribe';
  }

  async transcribeChunk(
    audioBuffer: Buffer,
    filename: string,
    mimetype?: string,
  ): Promise<string> {
    const file = await toFile(audioBuffer, filename, {
      type: mimetype ?? 'audio/webm',
    });

    const response = await this.openai.audio.transcriptions.create({
      file,
      model: this.transcribeModel,
      language: 'en',
      temperature: 0,
      response_format: 'text',
    });

    return (typeof response === 'string' ? response : '').trim();
  }
}

