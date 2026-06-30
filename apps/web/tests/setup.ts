/**
 * Vitest 全局测试环境初始化
 *
 * 职责：
 *  - 引入 @testing-library/jest-dom 的 vitest 扩展（toBeInTheDocument 等 matcher）
 *  - 每个测试后清理 DOM 与 mock 状态，避免测试间污染
 *  - 提供 jest-dom 类型到 vitest 的全局声明
 *
 * 设计取舍：
 *  - globals: true（vitest.config.ts）已注入 describe/it/expect 等，
 *    setup 仅做扩展注册与清理副作用
 *  - 不在此处 mock 全局 API（如 navigator.onLine），交由各测试用例
 *    按需 Object.defineProperty mock，避免影响其他用例
 */
import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// 每个测试结束后：清理 RTL 挂载的 DOM + 清除所有 mock 调用记录
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})
