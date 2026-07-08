import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Search,
  RefreshCw,
  Ban,
  CheckCircle,
  UserPlus,
  Edit2,
  KeyRound,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import {
  getAdminList,
  createAdmin,
  updateAdminRole,
  updateAdminStatus,
  resetAdminPassword,
} from '@/services/settings'
import type { AdminUser, AdminRole } from '@/types/settings'
import { formatDateTime } from '@/lib/format'

export default function AdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('')
  const [isActiveFilter, setIsActiveFilter] = useState<string>('')

  // 新增/编辑弹窗
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit-role'>('create')
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    nickname: '',
    role: 'admin' as AdminRole,
    email: '',
  })
  const [dialogLoading, setDialogLoading] = useState(false)

  // 确认对话框
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    title: string
    description?: string
    confirmText: string
    confirmVariant: 'default' | 'destructive'
    onConfirm: () => Promise<void> | void
  }>({
    open: false,
    title: '',
    confirmText: '确认',
    confirmVariant: 'default',
    onConfirm: () => {},
  })

  useEffect(() => {
    loadAdmins()
  }, [page, roleFilter, isActiveFilter])

  async function loadAdmins() {
    setLoading(true)
    try {
      const result = await getAdminList({
        page,
        page_size: pageSize,
        keyword: keyword || undefined,
        role: roleFilter || undefined,
        is_active: isActiveFilter ? isActiveFilter === 'true' : undefined,
      })
      setAdmins(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleSearch() {
    setPage(1)
    loadAdmins()
  }

  function handleReset() {
    setKeyword('')
    setRoleFilter('')
    setIsActiveFilter('')
    setPage(1)
    setTimeout(loadAdmins, 0)
  }

  function openCreateDialog() {
    setDialogMode('create')
    setEditingAdmin(null)
    setFormData({
      username: '',
      password: '',
      nickname: '',
      role: 'admin',
      email: '',
    })
    setDialogOpen(true)
  }

  function openEditRoleDialog(admin: AdminUser) {
    setDialogMode('edit-role')
    setEditingAdmin(admin)
    setFormData({
      username: admin.username,
      password: '',
      nickname: admin.nickname,
      role: admin.role,
      email: admin.email || '',
    })
    setDialogOpen(true)
  }

  async function handleDialogSubmit() {
    if (dialogMode === 'create') {
      if (!formData.username || !formData.password || !formData.nickname) {
        toast.error('请填写必填项')
        return
      }
    }

    setDialogLoading(true)
    try {
      if (dialogMode === 'create') {
        await createAdmin({
          username: formData.username,
          password: formData.password,
          nickname: formData.nickname,
          role: formData.role,
          email: formData.email || undefined,
        })
        toast.success('创建成功')
      } else if (dialogMode === 'edit-role' && editingAdmin) {
        await updateAdminRole(editingAdmin.id, formData.role)
        toast.success('角色更新成功')
      }
      setDialogOpen(false)
      loadAdmins()
    } catch (err) {
      const message = err instanceof Error ? err.message : '操作失败'
      toast.error(message)
    } finally {
      setDialogLoading(false)
    }
  }

  function handleToggleStatus(admin: AdminUser) {
    const newStatus = !admin.is_active
    const action = newStatus ? '启用' : '禁用'

    setConfirmDialog({
      open: true,
      title: `${action}管理员`,
      description: `确定要${action}管理员「${admin.nickname}」吗？`,
      confirmText: action,
      confirmVariant: newStatus ? 'default' : 'destructive',
      onConfirm: async () => {
        try {
          await updateAdminStatus(admin.id, newStatus)
          toast.success(`${action}成功`)
          loadAdmins()
        } catch (err) {
          const message = err instanceof Error ? err.message : '操作失败'
          toast.error(message)
        }
      },
    })
  }

  function handleResetPassword(admin: AdminUser) {
    setConfirmDialog({
      open: true,
      title: '重置密码',
      description: `确定要重置管理员「${admin.nickname}」的密码吗？重置后将生成新密码。`,
      confirmText: '重置密码',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        try {
          const result = await resetAdminPassword(admin.id)
          if (result.new_password) {
            toast.success(`密码已重置为：${result.new_password}`)
          } else {
            toast.success('密码重置成功')
          }
          loadAdmins()
        } catch (err) {
          const message = err instanceof Error ? err.message : '操作失败'
          toast.error(message)
        }
      },
    })
  }

  const totalPages = Math.ceil(total / pageSize)

  function getRoleBadge(role: AdminRole) {
    if (role === 'super_admin') {
      return <Badge variant="default">超级管理员</Badge>
    }
    return <Badge variant="secondary">管理员</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">管理员管理</h1>
        <p className="text-muted-foreground mt-1">管理系统管理员账号</p>
      </div>

      {/* 筛选栏 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm text-muted-foreground mb-1 block">搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="用户名/昵称"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">角色</label>
              <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">全部</option>
                <option value="super_admin">超级管理员</option>
                <option value="admin">管理员</option>
              </Select>
            </div>

            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">状态</label>
              <Select
                value={isActiveFilter}
                onChange={(e) => setIsActiveFilter(e.target.value)}
              >
                <option value="">全部</option>
                <option value="true">已启用</option>
                <option value="false">已禁用</option>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSearch}>
                <Search className="w-4 h-4" />
                搜索
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RefreshCw className="w-4 h-4" />
                重置
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 管理员列表 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>管理员列表</CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">共 {total} 条</Badge>
            <Button onClick={openCreateDialog}>
              <UserPlus className="w-4 h-4" />
              新增管理员
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>用户名</TableHead>
                <TableHead>昵称</TableHead>
                <TableHead>角色</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>最后登录</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              )}

              {!loading && admins.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                admins.map((admin) => (
                  <TableRow key={admin.id}>
                    <TableCell>{admin.id}</TableCell>
                    <TableCell>{admin.username}</TableCell>
                    <TableCell>{admin.nickname}</TableCell>
                    <TableCell>{getRoleBadge(admin.role)}</TableCell>
                    <TableCell>
                      <Badge variant={admin.is_active ? 'success' : 'destructive'}>
                        {admin.is_active ? '已启用' : '已禁用'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {admin.last_login_at
                        ? formatDateTime(admin.last_login_at)
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditRoleDialog(admin)}
                          title="编辑角色"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResetPassword(admin)}
                          title="重置密码"
                        >
                          <KeyRound className="w-4 h-4" />
                        </Button>
                        <Button
                          variant={admin.is_active ? 'destructive' : 'default'}
                          size="sm"
                          onClick={() => handleToggleStatus(admin)}
                          title={admin.is_active ? '禁用' : '启用'}
                        >
                          {admin.is_active ? (
                            <Ban className="w-4 h-4" />
                          ) : (
                            <CheckCircle className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>

        {/* 分页 */}
        <div className="flex items-center justify-between p-4 border-t">
          <p className="text-sm text-muted-foreground">
            第 {page} / {totalPages || 1} 页，共 {total} 条
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* 新增/编辑弹窗 */}
      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => !dialogLoading && setDialogOpen(false)} />
          <div className="relative w-full max-w-md bg-background rounded-xl shadow-xl border">
            <div className="flex items-center justify-between p-6 border-b">
              <h3 className="text-lg font-semibold">
                {dialogMode === 'create' ? '新增管理员' : '编辑角色'}
              </h3>
              <button
                onClick={() => setDialogOpen(false)}
                className="p-1 hover:bg-accent rounded-md transition-colors"
                disabled={dialogLoading}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {dialogMode === 'create' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="username">用户名 *</Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="请输入用户名"
                      disabled={dialogLoading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password">密码 *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="请输入密码"
                      disabled={dialogLoading}
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="nickname">昵称 *</Label>
                <Input
                  id="nickname"
                  value={formData.nickname}
                  onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  placeholder="请输入昵称"
                  disabled={dialogLoading || dialogMode === 'edit-role'}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="请输入邮箱"
                  disabled={dialogLoading || dialogMode === 'edit-role'}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">角色</Label>
                <Select
                  id="role"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as AdminRole })}
                  disabled={dialogLoading}
                >
                  <option value="admin">管理员</option>
                  <option value="super_admin">超级管理员</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 pb-6">
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={dialogLoading}>
                取消
              </Button>
              <Button onClick={handleDialogSubmit} disabled={dialogLoading}>
                {dialogLoading ? '处理中...' : dialogMode === 'create' ? '创建' : '保存'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 确认对话框 */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmText={confirmDialog.confirmText}
        confirmVariant={confirmDialog.confirmVariant}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
