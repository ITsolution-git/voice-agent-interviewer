import { IsString, MaxLength } from 'class-validator';

export class TtsRequestDto {
  @IsString()
  @MaxLength(600)
  text!: string;
}

export interface TtsResponseDto {
  audioBase64: string;
}

