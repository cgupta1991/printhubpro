   import { defineConfig } from 'vitest/config';
  
export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: ['./tests/setup.ts'],
    env: {
      DATABASE_URL: 'mysql://root@localhost:3306/printhub_test',
    },
  },
});
