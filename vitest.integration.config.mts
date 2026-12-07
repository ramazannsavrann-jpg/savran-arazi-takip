import { defineConfig } from 'vitest/config';

// Yerel Supabase'e karşı çalışan entegrasyon testleri (npx supabase start gerekir).
export default defineConfig({
  test: {
    include: ['supabase/tests/auth/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
});
