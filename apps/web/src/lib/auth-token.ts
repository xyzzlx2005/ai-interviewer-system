/**
 * Token 内存引用层（AuthContext 与 api.ts 之间的桥梁）。
 *
 * 解决的问题：
 * - api.ts 不能直接依赖 React Context（非 React 层）
 * - 之前 api.ts 直接读 localStorage，每次请求都有 I/O
 * - 三处状态（localStorage / Context / api.ts）存在同步延迟
 *
 * 设计：
 * - 模块级单例变量持有当前 token（内存引用，O(1) 读取）
 * - AuthContext 登录/登出/续期时同步更新此引用
 * - api.ts 请求拦截器从此引用读取 token
 * - localStorage 仍是持久化真源，内存引用是其缓存
 *
 * 约束：
 * - api.ts 只能读，不能直接写（所有修改必须走 AuthContext）
 * - AuthContext 是 token 状态的唯一写入者
 */

let currentToken: string | null = null

/** 获取当前 token（内存引用，快速读取） */
export function getAuthToken(): string | null {
  return currentToken
}

/**
 * 设置 token（内存引用同步）。
 *
 * 注意：此函数仅同步内存引用，不写 localStorage。
 * 持久化由 lib/auth.ts 的 setToken 负责。
 * AuthContext 是唯一调用方。
 */
export function setAuthToken(token: string | null): void {
  currentToken = token
}
