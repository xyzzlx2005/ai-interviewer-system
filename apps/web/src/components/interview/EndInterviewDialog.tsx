/**
 * EndInterviewDialog — 结束面试确认弹窗
 *
 * 功能:
 *  - 继续答题：关闭对话框，继续当前面试
 *  - 稍后继续：导航至面试列表，会话保持"进行中"，可在面试记录中恢复
 *  - 确认结束：触发 onConfirmEnd，生成最终评分
 *
 * Props:
 *  - open: 弹窗是否打开
 *  - onOpenChange: 弹窗打开状态变化回调
 *  - onConfirmEnd: 确认结束面试回调
 *  - onExitLater: 稍后继续回调
 *  - isSubmitting: 是否正在提交中（禁用稍后继续按钮）
 */
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export interface EndInterviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmEnd: () => void
  onExitLater: () => void
  isSubmitting?: boolean
}

export function EndInterviewDialog({
  open,
  onOpenChange,
  onConfirmEnd,
  onExitLater,
  isSubmitting = false,
}: EndInterviewDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>接下来如何处理这场面试?</AlertDialogTitle>
          <AlertDialogDescription>
            可继续答题、稍后继续（保留当前进度）或确认结束（生成评分）。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col gap-2 sm:flex-col sm:justify-stretch">
          <AlertDialogAction variant="destructive" className="font-medium" onClick={onConfirmEnd}>
            确认结束
          </AlertDialogAction>
          <Button
            type="button"
            variant="outline"
            onClick={onExitLater}
            disabled={isSubmitting}
            className="font-medium"
          >
            稍后继续
          </Button>
          <AlertDialogCancel className="mt-1">继续答题</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
