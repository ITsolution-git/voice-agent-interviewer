import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JobEntity } from '@shared-db';
import { Repository } from 'typeorm';
import { JobDto } from '@shared-types';

const JOB_SEED: Array<Pick<JobEntity, 'title' | 'description' | 'topics'>> = [
  {
    title: 'Full-Stack JavaScript Engineer',
    description:
      'Work on Node.js services and React clients, focusing on performance and developer experience.',
    topics: ['nodejs', 'react', 'database'],
  },
  {
    title: 'Frontend React Specialist',
    description:
      'Deliver high-quality UI in React with TypeScript and testing best practices.',
    topics: ['react', 'ui', 'testing'],
  },
  {
    title: 'Backend API Engineer',
    description:
      'Design resilient APIs in Node.js with PostgreSQL and observability tooling.',
    topics: ['nodejs', 'database', 'architecture'],
  },
];

@Injectable()
export class JobsService implements OnModuleInit {
  constructor(
    @InjectRepository(JobEntity)
    private readonly jobsRepository: Repository<JobEntity>,
  ) {}

  async onModuleInit() {
    await this.ensureSeedData();
  }

  async listJobs(): Promise<JobDto[]> {
    const jobs = await this.jobsRepository.find();
    return jobs.map((job) => this.toDto(job));
  }

  async findById(jobId: string) {
    return this.jobsRepository.findOne({ where: { id: jobId } });
  }

  toDto(job: JobEntity): JobDto {
    return {
      id: job.id,
      title: job.title,
      description: job.description,
      topics: job.topics ?? [],
    };
  }

  private async ensureSeedData() {
    const count = await this.jobsRepository.count();
    if (count > 0) return;
    await this.jobsRepository.save(
      JOB_SEED.map((seed) => this.jobsRepository.create(seed)),
    );
  }
}

