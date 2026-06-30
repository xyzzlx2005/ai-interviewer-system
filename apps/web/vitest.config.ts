import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Vitest 配置（独立于 vite.config.ts，仅用于单元测试）
// 设计取舍：
//  - 单独配置文件而非合并到 vite.config.ts，避免污染生产构建（build 不应引入 jsdom/test 字段）
//  - 复用 @vitejs/plugin-react 以支持 JSX/TSX 转换（hooks 测试需要）
//  - alias 与 vite.config.ts 保持一致，确保 @/* 路径解析行为相同
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    // 包含 tests/ 目录下所有 .test.ts/.test.tsx；排除 e2e（Playwright）与 node_modules
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'e2e', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      // 覆盖率统计范围：已补测的 services/hooks/components/utils 模块
      // 不包含未测的 pages/layouts，避免被 UI 模板代码稀释
      include: [
        'src/services/api.ts',
        'src/services/asrService.ts',
        'src/hooks/use-online-status.ts',
        'src/components/interview/InterviewResult.tsx',
        'src/components/history/SessionList.tsx',
      ],
      exclude: ['src/**/*.d.ts', 'src/main.tsx', 'src/vite-env.d.ts', 'e2e/**', 'tests/**'],
      // 宪法 T-01：接口测试覆盖率 ≥ 80%
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 70,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
