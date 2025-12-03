import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { TtsService } from './tts.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TtsRequestDto } from '@shared-types';

@UseGuards(JwtAuthGuard)
@Controller('tts')
export class TtsController {
  constructor(private readonly ttsService: TtsService) {}

  @Post()
  synthesize(@Body() body: TtsRequestDto) {
    return this.ttsService.synthesize(body.text);
  }
}

