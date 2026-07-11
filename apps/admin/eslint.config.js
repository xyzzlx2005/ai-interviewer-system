/**
 * ESLint 9 Flat Config — AI 模拟面试官 运营管理后台
 *
 * 规则体系：
 *   1. @eslint/js recommended        — JS 基础规则
 *   2. typescript-eslint recommended — TS 类型安全规则
 *   3. eslint-plugin-react           — React 最佳实践
 *   4. eslint-plugin-react-hooks     — Hooks 规则（rules-of-hooks / exhaustive-deps）
 *   5. eslint-config-prettier        — 关闭与 Prettier 冲突的格式化规则
 *
 * 验收标准（宪法 F-01）：`pnpm lint` 零 error。
 */
import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import prettierConfig from 'eslint-config-prettier'

export default tseslint.config(
  // ── 全局忽略 ───────────────────────────────────────────────
  // Playwright 产物（playwright-report/test-results/.cache）为测试运行生成的
  // 第三方打包 JS，非项目源码，须排除以保持 `pnpm lint` 零 error（宪法 F-01）。
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'eslint.config.js',
      'playwright-report/**',
      'test-results/**',
      'playwright/.cache/**',
    ],
  },

  // ── JS 基础推荐规则 ────────────────────────────────────────
  js.configs.recommended,

  // ── TypeScript 推荐规则 ────────────────────────────────────
  ...tseslint.configs.recommended,

  // ── React / TSX 文件规则 ───────────────────────────────────
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // React 推荐规则（从插件配置中继承）
      ...react.configs.recommended.rules,
      // React 19 + 自动 JSX 运行时，无需手动引入 React
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      // Hooks 规则
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // 未使用变量：警告级别（零 error 要求），忽略下划线前缀参数
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // explicit-any：降级为 warn（service 层有大量 any 待逐步替换为具体类型）
      '@typescript-eslint/no-explicit-any': 'warn',
      // 允许 React 命名空间（shadcn 组件使用 React.ComponentProps）
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },

  // ── Node 环境文件：构建配置 + E2E 测试（运行于 Node，使用 process 等）──
  {
    files: [
      'vite.config.ts',
      'playwright.config.ts',
      'e2e/**/*.ts',
    ],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // ── 关闭与 Prettier 冲突的格式化规则 ───────────────────────
  prettierConfig,
)
