import type { PressureLevel as ApiPressureLevel } from '@/types/interview'
import type { PressureLevel as UiPressureLevel } from '@/components/interview/PressureController'

const UI_TO_API: Record<UiPressureLevel, ApiPressureLevel> = {
  low: 'L1',
  mid: 'L2',
  high: 'L3',
}

const API_TO_UI: Record<ApiPressureLevel, UiPressureLevel> = {
  L1: 'low',
  L2: 'mid',
  L3: 'high',
}

export function uiToApiPressureLevel(level: UiPressureLevel): ApiPressureLevel {
  return UI_TO_API[level]
}

export function apiToUiPressureLevel(level: ApiPressureLevel): UiPressureLevel {
  return API_TO_UI[level]
}
