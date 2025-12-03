import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { SHARED_DB_ENTITIES } from './lib/shared-db';
import { InitSchema1722460000000 } from './migrations/1722460000000-InitSchema';

const url =
  process.env['DATABASE_URL'] ??
  'postgres://postgres:postgres@localhost:5432/micro1_voice_agent';

export const SharedDataSource = new DataSource({
  type: 'postgres',
  url,
  entities: [...SHARED_DB_ENTITIES],
  migrations: [InitSchema1722460000000],
  synchronize: false,
  migrationsRun: false,
  ssl:
    process.env['DB_SSL'] === 'true'
      ? { rejectUnauthorized: false }
      : undefined,
});

export default SharedDataSource;

