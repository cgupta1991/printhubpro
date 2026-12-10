import { execSync } from 'child_process';
import path from 'path';

export default async function setup() {
  const testDbUrl = process.env.TEST_DATABASE_URL || 'mysql://root@localhost:3306/printhub_test';
  process.env.DATABASE_URL = testDbUrl;

  execSync('npx prisma db push --force-reset --skip-generate --accept-data-loss', {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      DATABASE_URL: testDbUrl,
    },
    stdio: 'pipe',
  });
}
