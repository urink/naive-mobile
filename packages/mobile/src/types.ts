import type { Component } from 'vue'
import type { UploadFileInfo } from 'naive-ui'

export type MobileValue = string | number

export interface TabBarItem {
  name: MobileValue
  label: string
  icon?: Component
  badge?: string | number
  disabled?: boolean
}

export type PopupPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center'
export type PopupCloseReason = 'mask' | 'esc' | 'close'

export interface ActionSheetOption {
  name: string
  description?: string
  disabled?: boolean
  loading?: boolean
  danger?: boolean
}

export type ToastType = 'default' | 'success' | 'error' | 'info' | 'warning' | 'loading'
export type ToastPosition = 'top' | 'center' | 'bottom'
export interface ToastOptions {
  content: string
  type?: ToastType
  duration?: number
  closable?: boolean
}
export interface ToastHandle {
  id: string
  destroy: () => void
}
export interface ToastApi {
  create: (options: ToastOptions | string) => ToastHandle
  success: (content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle
  error: (content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle
  info: (content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle
  warning: (content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle
  loading: (content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle
  destroyAll: () => void
}

export interface DialogOptions {
  title?: string
  content?: string
  confirmText?: string
  cancelText?: string
  closeOnClickMask?: boolean
  closeOnEsc?: boolean
  /** Return false (or a promise of false) to keep the dialog open. */
  beforeConfirm?: () => boolean | void | Promise<boolean | void>
}
export interface DialogApi {
  /** Resolves true when confirmed, false when dismissed in any way. */
  confirm: (options: DialogOptions | string) => Promise<boolean>
  alert: (options: DialogOptions | string) => Promise<void>
  destroyAll: () => void
}

export interface PickerOption {
  label: string
  value: MobileValue
  disabled?: boolean
}
export interface PickerColumn {
  label: string
  options: PickerOption[]
}
export type PickerValue = (MobileValue | null)[]
export type CalendarMode = 'single' | 'range'
export type CalendarSwitchMode = 'none' | 'month' | 'year-month'
export type CalendarValue = string | [string, string] | null

export type SelectionOption = PickerOption
export interface TabsItem {
  name: MobileValue
  label: string
  badge?: string | number
  disabled?: boolean
}
export type SwipeCellSide = 'left' | 'right'
export interface StepsItem {
  title: string
  description?: string
}
export interface CollapseItem {
  name: MobileValue
  title: string
  disabled?: boolean
}
export interface CascaderOption extends SelectionOption {
  children?: CascaderOption[]
  /** With `load`, marks an option that has no children to fetch. */
  leaf?: boolean
}
export interface DropdownMenuItem {
  name: string
  label: string
  options: SelectionOption[]
  disabled?: boolean
}

export type MobileUploadFile = UploadFileInfo
export interface UploadRequestContext {
  signal: AbortSignal
  onProgress: (percentage: number) => void
}
export interface UploadResult {
  url?: string
  thumbnailUrl?: string
}
export type UploadRequest = (file: File, context: UploadRequestContext) => Promise<UploadResult | void>
export interface MobileUploadInst {
  submit: (fileId?: string) => void
  cancel: (fileId: string) => void
  remove: (fileId: string) => void
}
