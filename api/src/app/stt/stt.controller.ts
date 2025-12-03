import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SttService } from './stt.service';
type UploadedAudio = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
};

@UseGuards(JwtAuthGuard)
@Controller('stt')
export class SttController {
  constructor(private readonly sttService: SttService) {}

  @Post('chunk')
  @UseInterceptors(
    FileInterceptor('audio', {
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB per chunk
      },
    }),
  )
  async transcribeChunk(@UploadedFile() file: UploadedAudio) {
    if (!file) {
      throw new BadRequestException('Audio chunk is required');
    }

    const text = await this.sttService.transcribeChunk(
      file.buffer,
      file.originalname || 'chunk.webm',
      file.mimetype,
    );

    return { text };
  }
}

