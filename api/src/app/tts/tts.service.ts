import { Inject, Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { OPENAI_CLIENT } from '../openai/openai.module';
import { TtsResponseDto } from '@shared-types';

@Injectable()
export class TtsService {
  constructor(@Inject(OPENAI_CLIENT) private readonly openai: OpenAI) {}

  async synthesize(text: string): Promise<TtsResponseDto> {
    const response = await this.openai.audio.speech.create({
      model: 'gpt-4o-mini-tts',
      voice: 'alloy',
      input: text,
    });

    const buffer = Buffer.from(await response.arrayBuffer());
    return {
      audioBase64: buffer.toString('base64'),
    };
  }
}

