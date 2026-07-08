import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import {
  User,
  Shield,
  List,
  Settings as SettingsIcon,
  Save,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  UserCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import {
  getProfile,
  updateProfile,
  changePassword,
  getMyOperationLogs,
} from '@/services/profile'
import type {
  AdminProfile,
  PasswordChangeForm,
  OperationLogItem,
  UserPreferences,
  ThemeMode,
  PageSize,
  SidebarState,
} from '@/types/profile'
import {
  getPreferences,
  setPreferences,
  DEFAULT_PREFERENCES,
} from '@/types/profile'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'

type TabKey = 'basic' | 'security' | 'operations' | 'preferences'

const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; path: string }[] = [
  { key: 'basic', label: '基本信息', icon: User, path: '/profile/basic' },
  { key: 'security', label: '安全设置', icon: Shield, path: '/profile/security' },
  { key: 'operations', label: '操作记录', icon: List, path: '/profile/operations' },
  { key: 'preferences', label: '偏好设置', icon: SettingsIcon, path: '/profile/preferences' },
]

export default function ProfilePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshUser } = useAdminAuth()

  const getActiveTab = (): TabKey => {
    if (location.pathname.includes('/security')) return 'security'
    if (location.pathname.includes('/operations')) return 'operations'
    if (location.pathname.includes('/preferences')) return 'preferences'
    return 'basic'
  }

  const [activeTab, setActiveTab] = useState<TabKey>(getActiveTab())
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState<AdminProfile | null>(null)

  // 基本信息表单
  const [basicForm, setBasicForm] = useState({
    nickname: '',
    email: '',
    avatar_url: '',
  })
  const [basicSaving, setBasicSaving] = useState(false)

  // 密码修改表单
  const [passwordForm, setPasswordForm] = useState<PasswordChangeForm>({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [passwordSaving, setPasswordSaving] = useState(false)

  // 操作日志
  const [logs, setLogs] = useState<OperationLogItem[]>([])
  const [logsTotal, setLogsTotal] = useState(0)
  const [logsPage, setLogsPage] = useState(1)
  const [logsPageSize] = useState(20)
  const [logsLoading, setLogsLoading] = useState(false)
  const [operationType, setOperationType] = useState('')

  // 偏好设置
  const [preferences, setPreferencesState] = useState<UserPreferences>(DEFAULT_PREFERENCES)

  useEffect(() => {
    const tab = getActiveTab()
    setActiveTab(tab)
    loadProfile()
    setPreferencesState(getPreferences())
  }, [location.pathname])

  useEffect(() => {
    if (activeTab === 'operations') {
      loadOperationLogs()
    }
  }, [activeTab, logsPage, operationType])

  async function loadProfile() {
    setLoading(true)
    try {
      const result = await getProfile()
      setProfile(result)
      setBasicForm({
        nickname: result.nickname,
        email: result.email || '',
        avatar_url: result.avatar_url || '',
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  async function loadOperationLogs() {
    setLogsLoading(true)
    try {
      const result = await getMyOperationLogs({
        page: logsPage,
        page_size: logsPageSize,
        operation_type: operationType || undefined,
      })
      setLogs(result.items)
      setLogsTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLogsLoading(false)
    }
  }

  function handleTabChange(tab: TabKey) {
    navigate(tabs.find((t) => t.key === tab)?.path || '/profile/basic')
  }

  async function handleSaveBasic() {
    if (!basicForm.nickname) {
      toast.error('昵称不能为空')
      return
    }

    setBasicSaving(true)
    try {
      await updateProfile({
        nickname: basicForm.nickname,
        email: basicForm.email || undefined,
        avatar_url: basicForm.avatar_url || undefined,
      })
      toast.success('保存成功')
      await refreshUser()
      loadProfile()
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setBasicSaving(false)
    }
  }

  async function handleChangePassword() {
    if (!passwordForm.current_password || !passwordForm.new_password || !passwordForm.confirm_password) {
      toast.error('请填写完整的密码信息')
      return
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('两次输入的新密码不一致')
      return
    }

    if (passwordForm.new_password.length < 6) {
      toast.error('新密码长度至少为6位')
      return
    }

    setPasswordSaving(true)
    try {
      await changePassword(passwordForm)
      toast.success('密码修改成功')
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '修改失败'
      toast.error(message)
    } finally {
      setPasswordSaving(false)
    }
  }

  function handleSavePreferences() {
    setPreferences(preferences)
    toast.success('偏好设置已保存')
    // 刷新页面以应用主题等设置
    window.dispatchEvent(new CustomEvent('preferences:changed', { detail: preferences }))
  }

  // 密码强度计算
  function calculatePasswordStrength(password: string): { level: number; label: string; color: string } {
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/[a-z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++

    if (score <= 2) return { level: 1, label: '弱', color: 'bg-red-500' }
    if (score <= 3) return { level: 2, label: '中', color: 'bg-yellow-500' }
    return { level: 3, label: '强', color: 'bg-green-500' }
  }

  const passwordStrength = calculatePasswordStrength(passwordForm.new_password)
  const totalLogPages = Math.ceil(logsTotal / logsPageSize)

  const operationTypeMap: Record<string, { label: string; variant: string }> = {
    login: { label: '登录', variant: 'default' },
    logout: { label: '登出', variant: 'secondary' },
    create: { label: '创建', variant: 'success' },
    update: { label: '更新', variant: 'warning' },
    delete: { label: '删除', variant: 'destructive' },
    reset_password: { label: '重置密码', variant: 'outline' },
  }

  function getOperationBadge(type: string) {
    const config = operationTypeMap[type] || { label: type, variant: 'secondary' }
    return <Badge variant={config.variant as any}>{config.label}</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">个人中心</h1>
        <p className="text-muted-foreground mt-1">管理您的账户信息和偏好设置</p>
      </div>

      <div className="flex gap-6">
        {/* 左侧导航 */}
        <Card className="w-56 flex-shrink-0 h-fit">
          <CardContent className="p-2">
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.key

                return (
                  <button
                    key={tab.key}
                    onClick={() => handleTabChange(tab.key)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left',
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                )
              })}
            </nav>
          </CardContent>
        </Card>

        {/* 右侧内容 */}
        <div className="flex-1 min-w-0">
          {loading && activeTab === 'basic' ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                加载中...
              </CardContent>
            </Card>
          ) : (
            <>
              {/* 基本信息 */}
              {activeTab === 'basic' && profile && (
                <Card>
                  <CardHeader>
                    <CardTitle>基本信息</CardTitle>
                    <CardDescription>查看和修改您的个人资料</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* 头像 */}
                    <div className="flex items-center gap-6">
                      <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                        {profile.avatar_url ? (
                          <img
                            src={profile.avatar_url}
                            alt="头像"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <UserCircle className="w-16 h-16 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1">
                        <Label htmlFor="avatar_url">头像 URL</Label>
                        <Input
                          id="avatar_url"
                          value={basicForm.avatar_url}
                          onChange={(e) => setBasicForm({ ...basicForm, avatar_url: e.target.value })}
                          placeholder="请输入头像图片URL"
                          className="mt-1"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          输入头像图片的URL地址
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="username">用户名</Label>
                        <Input
                          id="username"
                          value={profile.username}
                          disabled
                          className="bg-muted"
                        />
                        <p className="text-xs text-muted-foreground">用户名不可修改</p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="role">角色</Label>
                        <Input
                          id="role"
                          value={profile.role === 'super_admin' ? '超级管理员' : '管理员'}
                          disabled
                          className="bg-muted"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="nickname">昵称 *</Label>
                        <Input
                          id="nickname"
                          value={basicForm.nickname}
                          onChange={(e) => setBasicForm({ ...basicForm, nickname: e.target.value })}
                          placeholder="请输入昵称"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="email">邮箱</Label>
                        <Input
                          id="email"
                          type="email"
                          value={basicForm.email}
                          onChange={(e) => setBasicForm({ ...basicForm, email: e.target.value })}
                          placeholder="请输入邮箱"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>创建时间</Label>
                        <Input
                          value={formatDateTime(profile.created_at)}
                          disabled
                          className="bg-muted"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>最后登录</Label>
                        <Input
                          value={
                            profile.last_login_at
                              ? formatDateTime(profile.last_login_at)
                              : '从未登录'
                          }
                          disabled
                          className="bg-muted"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                      <Button variant="outline" onClick={loadProfile} disabled={basicSaving}>
                        <RefreshCw className="w-4 h-4" />
                        重置
                      </Button>
                      <Button onClick={handleSaveBasic} disabled={basicSaving}>
                        <Save className="w-4 h-4" />
                        {basicSaving ? '保存中...' : '保存修改'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 安全设置 */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>修改密码</CardTitle>
                      <CardDescription>定期更换密码可以提高账户安全性</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 max-w-md">
                      <div className="space-y-2">
                        <Label htmlFor="current_password">当前密码</Label>
                        <Input
                          id="current_password"
                          type="password"
                          value={passwordForm.current_password}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, current_password: e.target.value })
                          }
                          placeholder="请输入当前密码"
                          disabled={passwordSaving}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="new_password">新密码</Label>
                        <Input
                          id="new_password"
                          type="password"
                          value={passwordForm.new_password}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, new_password: e.target.value })
                          }
                          placeholder="请输入新密码"
                          disabled={passwordSaving}
                        />
                        {passwordForm.new_password && (
                          <div className="space-y-1">
                            <div className="flex gap-1">
                              <div
                                className={cn(
                                  'h-1 flex-1 rounded-full transition-colors',
                                  passwordStrength.level >= 1 ? passwordStrength.color : 'bg-muted',
                                )}
                              />
                              <div
                                className={cn(
                                  'h-1 flex-1 rounded-full transition-colors',
                                  passwordStrength.level >= 2 ? passwordStrength.color : 'bg-muted',
                                )}
                              />
                              <div
                                className={cn(
                                  'h-1 flex-1 rounded-full transition-colors',
                                  passwordStrength.level >= 3 ? passwordStrength.color : 'bg-muted',
                                )}
                              />
                            </div>
                            <p className="text-xs text-muted-foreground">
                              密码强度：
                              <span
                                className={cn(
                                  'font-medium',
                                  passwordStrength.level === 1 && 'text-red-500',
                                  passwordStrength.level === 2 && 'text-yellow-500',
                                  passwordStrength.level === 3 && 'text-green-500',
                                )}
                              >
                                {passwordStrength.label}
                              </span>
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirm_password">确认新密码</Label>
                        <Input
                          id="confirm_password"
                          type="password"
                          value={passwordForm.confirm_password}
                          onChange={(e) =>
                            setPasswordForm({ ...passwordForm, confirm_password: e.target.value })
                          }
                          placeholder="请再次输入新密码"
                          disabled={passwordSaving}
                        />
                        {passwordForm.confirm_password &&
                          passwordForm.new_password !== passwordForm.confirm_password && (
                            <p className="text-xs text-red-500">两次输入的密码不一致</p>
                          )}
                      </div>

                      <Button onClick={handleChangePassword} disabled={passwordSaving} className="mt-2">
                        {passwordSaving ? '修改中...' : '确认修改'}
                      </Button>
                    </CardContent>
                  </Card>

                  {/* 最近登录记录 */}
                  <Card>
                    <CardHeader>
                      <CardTitle>最近登录记录</CardTitle>
                      <CardDescription>您账户最近的登录情况</CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>时间</TableHead>
                            <TableHead>IP地址</TableHead>
                            <TableHead>状态</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {profile?.last_login_at ? (
                            <TableRow>
                              <TableCell>
                                {formatDateTime(profile.last_login_at)}
                              </TableCell>
                              <TableCell>{profile.last_login_ip || '-'}</TableCell>
                              <TableCell>
                                <Badge variant="success">成功</Badge>
                              </TableCell>
                            </TableRow>
                          ) : (
                            <TableRow>
                              <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                                暂无登录记录
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* 操作记录 */}
              {activeTab === 'operations' && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>我的操作记录</CardTitle>
                      <CardDescription>查看您的操作历史</CardDescription>
                    </div>
                    <Badge variant="secondary">共 {logsTotal} 条</Badge>
                  </CardHeader>
                  <CardContent className="p-0">
                    {/* 筛选 */}
                    <div className="p-4 border-b">
                      <div className="flex gap-4 items-end">
                        <div className="w-40">
                          <Label className="text-sm text-muted-foreground mb-1 block">操作类型</Label>
                          <Select
                            value={operationType}
                            onChange={(e) => setOperationType(e.target.value)}
                          >
                            <option value="">全部</option>
                            <option value="login">登录</option>
                            <option value="logout">登出</option>
                            <option value="create">创建</option>
                            <option value="update">更新</option>
                            <option value="delete">删除</option>
                            <option value="reset_password">重置密码</option>
                          </Select>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setLogsPage(1)}>
                          <RefreshCw className="w-4 h-4" />
                          重置
                        </Button>
                      </div>
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>时间</TableHead>
                          <TableHead>操作类型</TableHead>
                          <TableHead>操作对象</TableHead>
                          <TableHead>IP地址</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logsLoading && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                              加载中...
                            </TableCell>
                          </TableRow>
                        )}

                        {!logsLoading && logs.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                              暂无操作记录
                            </TableCell>
                          </TableRow>
                        )}

                        {!logsLoading &&
                          logs.map((log) => (
                            <TableRow key={log.id}>
                              <TableCell>
                                {formatDateTime(log.created_at)}
                              </TableCell>
                              <TableCell>{getOperationBadge(log.operation_type)}</TableCell>
                              <TableCell>
                                {log.target_type ? `${log.target_type} #${log.target_id}` : '-'}
                              </TableCell>
                              <TableCell>{log.ip_address || '-'}</TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>

                    {/* 分页 */}
                    <div className="flex items-center justify-between p-4 border-t">
                      <p className="text-sm text-muted-foreground">
                        第 {logsPage} / {totalLogPages || 1} 页，共 {logsTotal} 条
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                          disabled={logsPage <= 1 || logsLoading}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLogsPage((p) => Math.min(totalLogPages, p + 1))}
                          disabled={logsPage >= totalLogPages || logsLoading}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 偏好设置 */}
              {activeTab === 'preferences' && (
                <Card>
                  <CardHeader>
                    <CardTitle>偏好设置</CardTitle>
                    <CardDescription>自定义您的使用偏好（保存在本地）</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 max-w-2xl">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="theme">主题模式</Label>
                        <Select
                          id="theme"
                          value={preferences.theme}
                          onChange={(e) =>
                            setPreferencesState({
                              ...preferences,
                              theme: e.target.value as ThemeMode,
                            })
                          }
                        >
                          <option value="light">浅色模式</option>
                          <option value="dark">深色模式</option>
                          <option value="system">跟随系统</option>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="language">语言设置</Label>
                        <Select
                          id="language"
                          value={preferences.language}
                          onChange={(e) =>
                            setPreferencesState({
                              ...preferences,
                              language: e.target.value as 'zh-CN',
                            })
                          }
                        >
                          <option value="zh-CN">简体中文</option>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="pageSize">列表分页大小</Label>
                        <Select
                          id="pageSize"
                          value={String(preferences.pageSize)}
                          onChange={(e) =>
                            setPreferencesState({
                              ...preferences,
                              pageSize: Number(e.target.value) as PageSize,
                            })
                          }
                        >
                          <option value="20">20 条/页</option>
                          <option value="50">50 条/页</option>
                          <option value="100">100 条/页</option>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="sidebarState">侧边栏默认状态</Label>
                        <Select
                          id="sidebarState"
                          value={preferences.sidebarState}
                          onChange={(e) =>
                            setPreferencesState({
                              ...preferences,
                              sidebarState: e.target.value as SidebarState,
                            })
                          }
                        >
                          <option value="expanded">展开</option>
                          <option value="collapsed">折叠</option>
                        </Select>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div>
                          <Label>消息通知</Label>
                          <p className="text-sm text-muted-foreground">
                            开启后将接收系统通知提醒
                          </p>
                        </div>
                        <Switch
                          checked={preferences.notificationEnabled}
                          onCheckedChange={(checked) =>
                            setPreferencesState({
                              ...preferences,
                              notificationEnabled: checked,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t">
                      <Button
                        variant="outline"
                        onClick={() => setPreferencesState(DEFAULT_PREFERENCES)}
                      >
                        <RefreshCw className="w-4 h-4" />
                        恢复默认
                      </Button>
                      <Button onClick={handleSavePreferences}>
                        <Save className="w-4 h-4" />
                        保存偏好
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
