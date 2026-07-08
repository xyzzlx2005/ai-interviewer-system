import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import { Save, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  batchUpdateSettings,
  getSettingsByGroup,
} from '@/services/settings'
import type {
  BasicSettingsForm,
  InterviewSettingsForm,
  NotificationSettingsForm,
  SecuritySettingsForm,
  SettingGroup,
} from '@/types/settings'
import { cn } from '@/lib/utils'

const tabs: { key: SettingGroup; label: string; path: string }[] = [
  { key: 'basic', label: '基本设置', path: '/settings/basic' },
  { key: 'interview', label: '面试设置', path: '/settings/interview' },
  { key: 'notification', label: '通知设置', path: '/settings/notification' },
  { key: 'security', label: '安全设置', path: '/settings/security' },
]

// 基本设置默认值
const defaultBasicSettings: BasicSettingsForm = {
  site_name: 'AI模拟面试系统',
  site_description: '智能AI模拟面试与职业规划平台',
  user_registration_enabled: true,
  default_user_role: 'user',
  icp_info: '',
  contact_email: '',
}

// 面试设置默认值
const defaultInterviewSettings: InterviewSettingsForm = {
  default_question_count: 8,
  interview_duration_limit: 30,
  max_followup_questions: 2,
  ai_model: 'deepseek-chat',
  ai_timeout_seconds: 30,
  tts_enabled: true,
}

// 通知设置默认值
const defaultNotificationSettings: NotificationSettingsForm = {
  system_announcement: '',
  email_notification_enabled: false,
}

// 安全设置默认值
const defaultSecuritySettings: SecuritySettingsForm = {
  password_min_length: 8,
  max_login_failures: 5,
  token_validity_days: 7,
  operation_log_retention_days: 90,
}

export default function SettingsPage() {
  const navigate = useNavigate()
  const location = useLocation()

  // 根据当前路径确定active tab
  const getActiveTab = (): SettingGroup => {
    if (location.pathname.includes('/interview')) return 'interview'
    if (location.pathname.includes('/notification')) return 'notification'
    if (location.pathname.includes('/security')) return 'security'
    return 'basic'
  }

  const [activeTab, setActiveTab] = useState<SettingGroup>(getActiveTab())
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  const [basicForm, setBasicForm] = useState<BasicSettingsForm>(defaultBasicSettings)
  const [interviewForm, setInterviewForm] = useState<InterviewSettingsForm>(defaultInterviewSettings)
  const [notificationForm, setNotificationForm] = useState<NotificationSettingsForm>(defaultNotificationSettings)
  const [securityForm, setSecurityForm] = useState<SecuritySettingsForm>(defaultSecuritySettings)

  useEffect(() => {
    const tab = getActiveTab()
    setActiveTab(tab)
    loadSettings(tab)
  }, [location.pathname])

  async function loadSettings(group: SettingGroup) {
    setLoading(true)
    try {
      const result = await getSettingsByGroup(group)
      const settings = result.settings

      switch (group) {
        case 'basic':
          setBasicForm({
            site_name: settings.site_name || defaultBasicSettings.site_name,
            site_description: settings.site_description || defaultBasicSettings.site_description,
            user_registration_enabled: settings.user_registration_enabled === 'true',
            default_user_role: settings.default_user_role || defaultBasicSettings.default_user_role,
            icp_info: settings.icp_info || '',
            contact_email: settings.contact_email || '',
          })
          break
        case 'interview':
          setInterviewForm({
            default_question_count: Number(settings.default_question_count) || defaultInterviewSettings.default_question_count,
            interview_duration_limit: Number(settings.interview_duration_limit) || defaultInterviewSettings.interview_duration_limit,
            max_followup_questions: Number(settings.max_followup_questions) || defaultInterviewSettings.max_followup_questions,
            ai_model: settings.ai_model || defaultInterviewSettings.ai_model,
            ai_timeout_seconds: Number(settings.ai_timeout_seconds) || defaultInterviewSettings.ai_timeout_seconds,
            tts_enabled: settings.tts_enabled === 'true',
          })
          break
        case 'notification':
          setNotificationForm({
            system_announcement: settings.system_announcement || '',
            email_notification_enabled: settings.email_notification_enabled === 'true',
          })
          break
        case 'security':
          setSecurityForm({
            password_min_length: Number(settings.password_min_length) || defaultSecuritySettings.password_min_length,
            max_login_failures: Number(settings.max_login_failures) || defaultSecuritySettings.max_login_failures,
            token_validity_days: Number(settings.token_validity_days) || defaultSecuritySettings.token_validity_days,
            operation_log_retention_days: Number(settings.operation_log_retention_days) || defaultSecuritySettings.operation_log_retention_days,
          })
          break
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载设置失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleTabChange(tab: SettingGroup) {
    navigate(tabs.find((t) => t.key === tab)?.path || '/settings/basic')
  }

  async function handleSave() {
    setSaving(true)
    try {
      let formData: Record<string, string | boolean | number> = {}

      switch (activeTab) {
        case 'basic':
          formData = {
            site_name: basicForm.site_name,
            site_description: basicForm.site_description,
            user_registration_enabled: basicForm.user_registration_enabled,
            default_user_role: basicForm.default_user_role,
            icp_info: basicForm.icp_info,
            contact_email: basicForm.contact_email,
          }
          break
        case 'interview':
          formData = {
            default_question_count: interviewForm.default_question_count,
            interview_duration_limit: interviewForm.interview_duration_limit,
            max_followup_questions: interviewForm.max_followup_questions,
            ai_model: interviewForm.ai_model,
            ai_timeout_seconds: interviewForm.ai_timeout_seconds,
            tts_enabled: interviewForm.tts_enabled,
          }
          break
        case 'notification':
          formData = {
            system_announcement: notificationForm.system_announcement,
            email_notification_enabled: notificationForm.email_notification_enabled,
          }
          break
        case 'security':
          formData = {
            password_min_length: securityForm.password_min_length,
            max_login_failures: securityForm.max_login_failures,
            token_validity_days: securityForm.token_validity_days,
            operation_log_retention_days: securityForm.operation_log_retention_days,
          }
          break
      }

      await batchUpdateSettings(activeTab, formData)
      toast.success('保存成功')
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    loadSettings(activeTab)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">系统设置</h1>
        <p className="text-muted-foreground mt-1">配置系统基础参数</p>
      </div>

      <Card>
        {/* Tabs */}
        <div className="border-b">
          <div className="flex">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={cn(
                  'px-6 py-3 text-sm font-medium border-b-2 transition-colors',
                  activeTab === tab.key
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">加载中...</div>
          ) : (
            <>
              {/* 基本设置 */}
              {activeTab === 'basic' && (
                <div className="space-y-6 max-w-2xl">
                  <div>
                    <CardHeader className="px-0 pt-0">
                      <CardTitle>基本设置</CardTitle>
                      <CardDescription>配置站点基础信息</CardDescription>
                    </CardHeader>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="site_name">站点名称</Label>
                      <Input
                        id="site_name"
                        value={basicForm.site_name}
                        onChange={(e) => setBasicForm({ ...basicForm, site_name: e.target.value })}
                        placeholder="请输入站点名称"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="site_description">站点描述</Label>
                      <Textarea
                        id="site_description"
                        value={basicForm.site_description}
                        onChange={(e) => setBasicForm({ ...basicForm, site_description: e.target.value })}
                        placeholder="请输入站点描述"
                        rows={3}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>用户注册</Label>
                        <p className="text-sm text-muted-foreground">是否允许新用户注册</p>
                      </div>
                      <Switch
                        checked={basicForm.user_registration_enabled}
                        onCheckedChange={(checked) =>
                          setBasicForm({ ...basicForm, user_registration_enabled: checked })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="default_user_role">默认用户角色</Label>
                      <Select
                        id="default_user_role"
                        value={basicForm.default_user_role}
                        onChange={(e) => setBasicForm({ ...basicForm, default_user_role: e.target.value })}
                      >
                        <option value="user">普通用户</option>
                        <option value="vip">VIP用户</option>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="icp_info">备案信息</Label>
                      <Input
                        id="icp_info"
                        value={basicForm.icp_info}
                        onChange={(e) => setBasicForm({ ...basicForm, icp_info: e.target.value })}
                        placeholder="请输入备案号"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="contact_email">联系邮箱</Label>
                      <Input
                        id="contact_email"
                        type="email"
                        value={basicForm.contact_email}
                        onChange={(e) => setBasicForm({ ...basicForm, contact_email: e.target.value })}
                        placeholder="请输入联系邮箱"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 面试设置 */}
              {activeTab === 'interview' && (
                <div className="space-y-6 max-w-2xl">
                  <div>
                    <CardHeader className="px-0 pt-0">
                      <CardTitle>面试设置</CardTitle>
                      <CardDescription>配置面试相关参数</CardDescription>
                    </CardHeader>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="default_question_count">默认题目数量</Label>
                      <Input
                        id="default_question_count"
                        type="number"
                        min={1}
                        max={50}
                        value={interviewForm.default_question_count}
                        onChange={(e) =>
                          setInterviewForm({
                            ...interviewForm,
                            default_question_count: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">每次面试默认的题目数量</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="interview_duration_limit">面试时长上限（分钟）</Label>
                      <Input
                        id="interview_duration_limit"
                        type="number"
                        min={5}
                        max={120}
                        value={interviewForm.interview_duration_limit}
                        onChange={(e) =>
                          setInterviewForm({
                            ...interviewForm,
                            interview_duration_limit: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">单次面试最长持续时间</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="max_followup_questions">追问次数上限</Label>
                      <Input
                        id="max_followup_questions"
                        type="number"
                        min={0}
                        max={5}
                        value={interviewForm.max_followup_questions}
                        onChange={(e) =>
                          setInterviewForm({
                            ...interviewForm,
                            max_followup_questions: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">每道题最多的追问次数</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ai_model">AI 模型选择</Label>
                      <Select
                        id="ai_model"
                        value={interviewForm.ai_model}
                        onChange={(e) => setInterviewForm({ ...interviewForm, ai_model: e.target.value })}
                      >
                        <option value="deepseek-chat">DeepSeek Chat</option>
                        <option value="deepseek-reasoner">DeepSeek Reasoner</option>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="ai_timeout_seconds">AI 调用超时（秒）</Label>
                      <Input
                        id="ai_timeout_seconds"
                        type="number"
                        min={10}
                        max={120}
                        value={interviewForm.ai_timeout_seconds}
                        onChange={(e) =>
                          setInterviewForm({
                            ...interviewForm,
                            ai_timeout_seconds: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">AI API 调用超时时间</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>TTS 语音</Label>
                        <p className="text-sm text-muted-foreground">是否开启语音合成</p>
                      </div>
                      <Switch
                        checked={interviewForm.tts_enabled}
                        onCheckedChange={(checked) =>
                          setInterviewForm({ ...interviewForm, tts_enabled: checked })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 通知设置 */}
              {activeTab === 'notification' && (
                <div className="space-y-6 max-w-2xl">
                  <div>
                    <CardHeader className="px-0 pt-0">
                      <CardTitle>通知设置</CardTitle>
                      <CardDescription>配置系统通知相关参数</CardDescription>
                    </CardHeader>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="system_announcement">系统公告</Label>
                      <Textarea
                        id="system_announcement"
                        value={notificationForm.system_announcement}
                        onChange={(e) =>
                          setNotificationForm({
                            ...notificationForm,
                            system_announcement: e.target.value,
                          })
                        }
                        placeholder="请输入系统公告内容，用户登录后可见"
                        rows={5}
                      />
                      <p className="text-xs text-muted-foreground">公告内容会在用户端展示</p>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <Label>邮件通知</Label>
                        <p className="text-sm text-muted-foreground">是否开启邮件通知功能</p>
                      </div>
                      <Switch
                        checked={notificationForm.email_notification_enabled}
                        onCheckedChange={(checked) =>
                          setNotificationForm({
                            ...notificationForm,
                            email_notification_enabled: checked,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 安全设置 */}
              {activeTab === 'security' && (
                <div className="space-y-6 max-w-2xl">
                  <div>
                    <CardHeader className="px-0 pt-0">
                      <CardTitle>安全设置</CardTitle>
                      <CardDescription>配置系统安全相关参数</CardDescription>
                    </CardHeader>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="password_min_length">密码最小长度</Label>
                      <Input
                        id="password_min_length"
                        type="number"
                        min={6}
                        max={32}
                        value={securityForm.password_min_length}
                        onChange={(e) =>
                          setSecurityForm({
                            ...securityForm,
                            password_min_length: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">用户密码的最小字符数</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="max_login_failures">最大登录失败次数</Label>
                      <Input
                        id="max_login_failures"
                        type="number"
                        min={3}
                        max={20}
                        value={securityForm.max_login_failures}
                        onChange={(e) =>
                          setSecurityForm({
                            ...securityForm,
                            max_login_failures: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">超过此次数将锁定账号</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="token_validity_days">Token 有效期（天）</Label>
                      <Input
                        id="token_validity_days"
                        type="number"
                        min={1}
                        max={365}
                        value={securityForm.token_validity_days}
                        onChange={(e) =>
                          setSecurityForm({
                            ...securityForm,
                            token_validity_days: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">登录 Token 的有效天数</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="operation_log_retention_days">操作日志保留天数</Label>
                      <Input
                        id="operation_log_retention_days"
                        type="number"
                        min={7}
                        max={365}
                        value={securityForm.operation_log_retention_days}
                        onChange={(e) =>
                          setSecurityForm({
                            ...securityForm,
                            operation_log_retention_days: Number(e.target.value),
                          })
                        }
                      />
                      <p className="text-xs text-muted-foreground">操作日志的最长保留时间</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 操作按钮 */}
              <div className="flex justify-end gap-3 mt-8 pt-6 border-t">
                <Button variant="outline" onClick={handleReset} disabled={loading || saving}>
                  <RefreshCw className="w-4 h-4" />
                  重置
                </Button>
                <Button onClick={handleSave} disabled={loading || saving}>
                  <Save className="w-4 h-4" />
                  {saving ? '保存中...' : '保存设置'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
