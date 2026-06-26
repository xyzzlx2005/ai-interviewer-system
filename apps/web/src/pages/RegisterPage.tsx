import { zodResolver } from '@hookform/resolvers/zod'
import { Bot, GraduationCap, Loader2, Sparkles, TrendingUp, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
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
import { register as registerApi } from '@/services/authService'
import { useAuth } from '@/stores/AuthContext'
import type { RegisterRequest } from '@/types/auth'

/**
 * 注册页（/register）
 *
 * 职责：
 *  - 渲染用户名 + 密码 + 确认密码 + 昵称(可选) 注册表单（react-hook-form + zod 校验）
 *  - 调用 POST /api/auth/register，成功后利用响应中的 access_token 自动登录并跳转 /positions
 *  - 已登录用户访问时自动重定向
 *
 * 契约对齐：openapi.yaml POST /api/auth/register → AuthResponse（201）
 *
 * 视觉优化：与登录页保持一致的左右分栏布局，左侧品牌展示区，右侧表单区。
 */
const registerSchema = z
  .object({
    username: z
      .string()
      .min(1, '请输入用户名')
      .min(3, '用户名至少需要 3 个字符')
      .max(20, '用户名最多 20 个字符')
      .regex(/^[a-zA-Z0-9_]+$/, '仅支持字母、数字和下划线'),
    password: z.string().min(1, '请输入密码').min(6, '密码至少需要 6 位'),
    confirmPassword: z.string().min(1, '请再次输入密码'),
    nickname: z.string().max(20, '昵称最多 20 个字符').optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: '两次输入的密码不一致',
    path: ['confirmPassword'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

/** 品牌展示区特性列表 */
const BRAND_FEATURES = [
  { icon: Bot, text: 'AI 驱动的模拟面试官' },
  { icon: GraduationCap, text: '针对岗位的个性化题库' },
  { icon: TrendingUp, text: '多维度评分与改进建议' },
]

export function RegisterPage() {
  const navigate = useNavigate()
  const { isAuthenticated, initialized, login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      password: '',
      confirmPassword: '',
      nickname: '',
    },
  })

  // 已登录则重定向（初始化完成后判断，避免首屏闪烁）
  if (initialized && isAuthenticated) {
    return <Navigate to="/positions" replace />
  }

  async function onSubmit(values: RegisterFormValues) {
    // 组装契约请求体：剔除 confirmPassword，nickname 为空则不传
    const payload: RegisterRequest = {
      username: values.username,
      password: values.password,
      ...(values.nickname ? { nickname: values.nickname } : {}),
    }

    try {
      const res = await registerApi(payload)
      // 注册成功：响应含 access_token，直接自动登录
      login(res.access_token, res.user)
      toast.success('注册成功，欢迎加入')
      navigate('/positions', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        // 用户名已存在：内联标记到用户名字段，便于用户直接修改
        if (err.code === 'PARAM_004') {
          setError('username', { message: '该用户名已被占用' })
        }
        toast.error(err.message, { duration: 5000 })
      } else {
        toast.error('注册失败，请稍后重试', { duration: 5000 })
      }
    }
  }

  return (
    <div className="flex min-h-screen" data-page="register" data-role="auth-page">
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
              开启你的
              <br />
              面试训练之旅
            </h2>
            <p className="text-base text-white/90 leading-relaxed max-w-sm">
              注册账号，立即体验 AI
              驱动的模拟面试。针对目标岗位进行专项训练，获得专业评分与改进建议，轻松应对每一次面试。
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
        data-purpose="registration"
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
              创建账号
            </h1>
            <CardTitle className="flex items-center gap-2 text-2xl font-semibold">
              <UserPlus className="size-5 text-accent" aria-hidden="true" />
              创建账号
            </CardTitle>
            <CardDescription>注册以开始模拟面试训练</CardDescription>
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
                    autoComplete="new-password"
                    placeholder="至少 6 位"
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    disabled={isSubmitting}
                    data-role="password-input"
                    data-field="password"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p
                      id="password-error"
                      className="text-sm text-destructive-deep"
                      data-role="error-message"
                      data-state="error"
                      data-field="password"
                    >
                      {errors.password.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="confirmPassword">
                    确认密码 <span className="text-destructive">*</span>
                  </FieldLabel>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="请再次输入密码"
                    aria-invalid={!!errors.confirmPassword}
                    aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                    disabled={isSubmitting}
                    data-role="confirm-password-input"
                    data-field="confirm-password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p
                      id="confirmPassword-error"
                      className="text-sm text-destructive-deep"
                      data-role="error-message"
                      data-state="error"
                      data-field="confirm-password"
                    >
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </Field>

                <Field>
                  <FieldLabel htmlFor="nickname">昵称（可选）</FieldLabel>
                  <Input
                    id="nickname"
                    type="text"
                    autoComplete="nickname"
                    placeholder="留空则默认使用用户名"
                    aria-invalid={!!errors.nickname}
                    aria-describedby={errors.nickname ? 'nickname-error' : undefined}
                    disabled={isSubmitting}
                    data-role="nickname-input"
                    data-field="nickname"
                    {...register('nickname')}
                  />
                  {errors.nickname && (
                    <p
                      id="nickname-error"
                      className="text-sm text-destructive-deep"
                      data-role="error-message"
                      data-state="error"
                      data-field="nickname"
                    >
                      {errors.nickname.message}
                    </p>
                  )}
                </Field>

                <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="size-4 rounded border-input accent-accent"
                  />
                  显示密码
                </label>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                  data-role="submit-button"
                  data-action="register"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      注册中...
                    </>
                  ) : (
                    '注册'
                  )}
                </Button>
              </FieldGroup>
            </form>
          </CardContent>
          <CardFooter className="justify-center">
            <p className="text-sm text-muted-foreground">
              已有账号？
              <Link
                to="/login"
                className="ml-1 font-medium text-accent transition-colors hover:text-accent/80"
                data-role="login-link"
                data-action="navigate-login"
              >
                返回登录
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
