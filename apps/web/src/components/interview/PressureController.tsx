/**
 * PressureController — 压力等级三档控制器(AI 原生界面协议 §2.1 / spec.md §六 真源)
 *
 * 职责:
 *  - 三档单选(温和面/普通面/高压面),非连续滑块(降低 UI 复杂度)
 *  - 等级色渐变:绿 #34D399 → 黄 #FBBF24 → 红 #F87171
 *  - 机器可读语义属性:
 *    · data-subrole="pressure-controller"
 *    · data-levels="3"
 *    · data-level-colors='{"low":"#34D399","mid":"#FBBF24","high":"#F87171"}'
 *    · 子元素:data-role="pressure-slider"(按钮组容器) + data-role="pressure-label"(标签)
 *
 * 数据来源:
 *  - currentLevel: 当前压力等级(受控组件)
 *  - onLevelChange: 等级切换回调
 *
 * 契约对齐:
 *  - 纯 UI 组件,不调用后端 API(Task 8.2 为 UI 预留,后端运行时调压未实现)
 *  - 等级色与 spec.md §1.1 --pressure-* 变量一致
 *
 * 可访问性:
 *  - role="radiogroup" + aria-label="压力等级调节"
 *  - 子按钮 role="radio" + aria-checked
 *  - 键盘 Tab 导航,Enter/Space 触发选择
 *  - 焦点环 outline: 2px solid #38BDF8(通过 ring-ring 实现)
 *  - 三重标识:颜色 + 文字 + 描述(不依赖颜色)
 */
import { Gauge } from 'lucide-react'

import { cn } from '@/lib/utils'

export type PressureLevel = 'low' | 'mid' | 'high'

export interface PressureControllerProps {
  /** 当前压力等级 */
  currentLevel: PressureLevel
  /** 等级切换回调 */
  onLevelChange?: (level: PressureLevel) => void
  /** 是否禁用 */
  disabled?: boolean
  className?: string
}

interface LevelConfig {
  /** 等级值 */
  value: PressureLevel
  /** 等级标签 */
  label: string
  /** 等级色(与 spec.md §1.1 --pressure-* 一致) */
  color: string
  /** 等级描述(辅助理解,不依赖颜色) */
  description: string
}

const LEVEL_CONFIGS: LevelConfig[] = [
  { value: 'low', label: '温和面', color: '#34D399', description: '友好引导' },
  { value: 'mid', label: '普通面', color: '#FBBF24', description: '标准面试' },
  { value: 'high', label: '高压面', color: '#F87171', description: '犀利追问' },
]

/** 机器可读:等级到颜色的 JSON 映射(单引号包裹 JSON 字符串) */
const LEVEL_COLORS_JSON = '{"low":"#34D399","mid":"#FBBF24","high":"#F87171"}'

export function PressureController({
  currentLevel,
  onLevelChange,
  disabled = false,
  className,
}: PressureControllerProps) {
  return (
    <div
      data-subrole="pressure-controller"
      data-levels="3"
      data-level-colors={LEVEL_COLORS_JSON}
      data-current-level={currentLevel}
      role="radiogroup"
      aria-label="压力等级调节"
      className={cn('flex flex-col gap-2', disabled && 'pointer-events-none opacity-50', className)}
    >
      {/* 标题行:图标 + "压力等级" */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Gauge className="size-4" aria-hidden="true" />
        <span>压力等级</span>
      </div>

      {/* 三档按钮组(非 range input,降低 UI 复杂度) */}
      <div data-role="pressure-slider" className="flex gap-2">
        {LEVEL_CONFIGS.map((config) => {
          const isActive = config.value === currentLevel
          return (
            <button
              key={config.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={`${config.label}(${config.description})`}
              disabled={disabled}
              data-level={config.value}
              data-active={isActive ? 'true' : 'false'}
              className={cn(
                'flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              )}
              style={{
                backgroundColor: isActive ? config.color : `${config.color}1A`,
                borderColor: isActive ? config.color : 'var(--border)',
                color: isActive ? '#FFFFFF' : config.color,
                boxShadow: isActive ? `0 0 12px ${config.color}66` : 'none',
              }}
              onClick={() => onLevelChange?.(config.value)}
            >
              <span data-role="pressure-label" className="block">
                {config.label}
              </span>
              <span className="mt-0.5 block text-[0.7rem] font-normal opacity-80">
                {config.description}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
