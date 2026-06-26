import { zodResolver } from '@hookform/resolvers/zod'
import { Bot, Loader2, MessageSquare, Sparkles, Target } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/services/api'
import { login as loginApi } from '@/services/authService'
import { useAuth } from '@/stores/AuthContext'

/**
 * 登录页（/login）
 *
 * 职责：
 *  - 渲染用户名 + 密码登录表单（react-hook-form + zod 校验）
 *  - 调用 POST /api/auth/login，成功后写入会话并跳转来源页（默认 /positions）
 *  - 已登录用户访问时自动重定向，避免重复登录
 *
 * 契约对齐：openapi.yaml POST /api/auth/login → AuthResponse
 * 错误处理：ApiError.message 已由 api.ts 翻译为中文（如 AUTH_004 → "用户名或密码错误"）
 *
 * 视觉优化：左右分栏布局（桌面端），左侧品牌展示区含渐变背景、装饰元素、产品特性，
 * 移动端自动堆叠为单列，表单区居中。
 */
const loginSchema = z.object({
  username: z
    .string()
    .min(1, '请输入用户名')
    .min(3, '用户名至少需要 3 个字符')
    .max(20, '用户名最多 20 个字符')
    .regex(/^[a-zA-Z0-9_]+$/, '仅支持字母、数字和下划线'),
  password: z.string().min(1, '请输入密码').min(6, '密码至少需要 6 位'),
})

type LoginFormValues = z.infer<typeof loginSchema>

/** 品牌展示区特性列表 */
const BRAND_FEATURES = [
  { icon: Bot, text: 'AI 智能面试官，多维度评估' },
  { icon: Target, text: '个性化出题，匹配目标岗位' },
  { icon: MessageSquare, text: '实时反馈，持续提升面试能力' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, initialized, login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/positions'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  })

  // 已登录则重定向（初始化完成后判断，避免首屏闪烁）
  if (initialized && isAuthenticated) {
    return <Navigate to={from} replace />
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      const res = await loginApi(values)
      login(res.access_token, res.user)
      toast.success('登录成功')
      navigate(from, { replace: true })
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '登录失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    }
  }

  return (
    <div className="flex min-h-screen" data-page="login" data-role="auth-page">
      {/* 品牌背景装饰层 */}
      <div className="brand-bg" aria-hidden="true" />
      <div className="brand-grid" aria-hidden="true" />

      {/* 左侧品牌展示区（桌面端显示，移动端隐藏）
       * 使用 bg-brand-gradient-deep（#1E40AF→#4338CA 深蓝紫渐变），
       * 确保白色文本对比度 ≥ 7:1（AAA），见 index.css 工具类注释 */}
      <div
        className="relative hidden lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:overflow-hidden bg-brand-gradient-deep p-12 text-white animate-fade-in"
        data-zone="brand-panel"
        data-purpose="brand-intro"
      >
        {/* 装饰性光晕 */}
        <div
          className="pointer-events-none absolute -top-20 -right-20 size-80 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-20 -left-20 size-72 rounded-full bg-white/5 blur-3xl"
          aria-hidden="true"
        />

        {/* 顶部品牌标识 */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
            <Sparkles className="size-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-lg font-semibold tracking-tight">AI 模拟面试官</span>
        </div>

        {/* 中部标语与特性 */}
        <div className="relative z-10 flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              智能模拟面试
              <br />
              助力职业启航
            </h2>
            <p className="text-base text-white/90 leading-relaxed max-w-sm">
              基于 AI
              大模型的模拟面试训练平台，为你提供真实的面试体验与专业的评估反馈，让每一次准备都更有价值。
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {BRAND_FEATURES.map((feature) => (
              <div key={feature.text} className="flex items-center gap-3 text-sm text-white">
                <div className="flex size-8 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
                  <feature.icon className="size-4" aria-hidden="true" />
                </div>
                <span>{feature.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 底部版权 */}
        <div className="relative z-10 text-xs text-white/75">教学实践项目 &middot; 零预算方案</div>
      </div>

      {/* 右侧表单区 */}
      <div
        className="flex w-full flex-1 items-center justify-center px-4 py-8 animate-fade-in-up lg:w-1/2"
        data-zone="form-panel"
        data-purpose="authentication"
      >
        <Card className="w-full max-w-md border-0 shadow-none lg:border lg:shadow-sm">
          <CardHeader className="space-y-2">
            {/* 移动端品牌标识（桌面端隐藏） */}
            <div className="mb-2 flex items-center gap-2 lg:hidden">
              <div className="flex size-8 items-center justify-center rounded-lg bg-brand-gradient">
                <Sparkles className="size-4 text-white" aria-hidden="true" />
              </div>
              <span className="font-semibold tracking-tight">AI 模拟面试官</span>
            </div>
            <h1 data-role="page-title" className="sr-only">
              欢迎回来
            </h1>
            <CardTitle className="text-2xl font-semibold">欢迎回来</CardTitle>
            <CardDescription>登录以继续你的模拟面试训练</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel htmlFor="username">
                    用户名 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="username"
                    type="text"
                    autoComplete="username"
                    placeholder="3-20 位字母数字下划线"
                    aria-invalid={!!errors.username}
                    aria-describedby={errors.username ? 'username-error' : undefined}
                    disabled={isSubmitting}
                    data-role="username-input"
                    data-field="username"
                    {...register('username')}
                  />
                  {errors.username && (
                    <p
                      id="username-error"
                      className="text-sm text-destructive-deep"
                      data-role="error-message"
                      data-state="error"
                      data-field="username"
                    >
                      {errors.username.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="password">
                    密码 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="至少 6 位"
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : 'password-toggle'}
                    disabled={isSubmitting}
                    data-role="password-input"
                    data-field="password"
                    {...register('password')}
                  />
                  {errors.password ? (
                    <p
                      id="password-error"
                      className="text-sm text-destructive-deep"
                      data-role="error-message"
                      data-state="error"
                      data-field="password"
                    >
                      {errors.password.message}
                    </p>
                  ) : (
                    <button
                      id="password-toggle"
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="self-start text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? '隐藏密码' : '显示密码'}
                    </button>
                  )}
                </Field>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                  data-role="submit-button"
                  data-action="login"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      登录中...
                    </>
                  ) : (
                    '登录'
                  )}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-sm text-muted-foreground">
              还没有账号？
              <Link
                to="/register"
                className="ml-1 font-medium text-accent transition-colors hover:text-accent/80"
                data-role="register-link"
                data-action="navigate-register"
              >
                立即注册
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
