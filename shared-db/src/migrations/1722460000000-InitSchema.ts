import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1722460000000 implements MigrationInterface {
  name = 'InitSchema1722460000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE EXTENSION IF NOT EXISTS "uuid-ossp"; CREATE EXTENSION IF NOT EXISTS "pgcrypto";`,
    );

    await queryRunner.query(`
      CREATE TYPE interview_status AS ENUM ('in_progress', 'completed');
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        email text UNIQUE NOT NULL,
        password_hash text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS jobs (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        title varchar(255) NOT NULL,
        description text NOT NULL,
        topics text[] NOT NULL DEFAULT '{}',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS interviews (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        status interview_status NOT NULL DEFAULT 'in_progress',
        completed_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS interview_questions (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        interview_id uuid NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
        "order" int NOT NULL,
        question_text text NOT NULL,
        topic varchar(255),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS interview_answers (
        id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        question_id uuid NOT NULL REFERENCES interview_questions(id) ON DELETE CASCADE,
        answer_text text,
        transcript_raw text,
        score int,
        evaluation_summary text,
        followup_message text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_interviews_user ON interviews(user_id);`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_questions_interview ON interview_questions(interview_id);`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS idx_answers_question ON interview_answers(question_id);`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_answers_question;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_questions_interview;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_interviews_user;`);
    await queryRunner.query(`DROP TABLE IF EXISTS interview_answers;`);
    await queryRunner.query(`DROP TABLE IF EXISTS interview_questions;`);
    await queryRunner.query(`DROP TABLE IF EXISTS interviews;`);
    await queryRunner.query(`DROP TABLE IF EXISTS jobs;`);
    await queryRunner.query(`DROP TABLE IF EXISTS users;`);
    await queryRunner.query(`DROP TYPE IF EXISTS interview_status;`);
  }
}

