import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { InterviewsService } from './interviews.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserEntity } from '@shared-db';
import { CreateInterviewDto, InterviewNextDto } from '@shared-types';

@UseGuards(JwtAuthGuard)
@Controller('interviews')
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Post()
  create(
    @CurrentUser() user: UserEntity,
    @Body() body: CreateInterviewDto,
  ) {
    return this.interviewsService.createInterview(user, body);
  }

  @Get()
  list(@CurrentUser() user: UserEntity) {
    return this.interviewsService.listUserInterviews(user);
  }

  @Get(':id')
  getOne(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.interviewsService.getInterview(user, id);
  }

  @Get(':id/review')
  review(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.interviewsService.getInterviewReview(user, id);
  }

  @Post(':id/next')
  next(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: InterviewNextDto,
  ) {
    return this.interviewsService.advanceInterview(user, id, body);
  }
}

