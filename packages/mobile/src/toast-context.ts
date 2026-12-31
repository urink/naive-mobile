import { inject } from 'vue'
import type { InjectionKey } from 'vue'
import type { ToastApi } from './types'

export const toastKey: InjectionKey<ToastApi> = Symbol('NmToast')

export function useToast(): ToastApi {
  const api = inject(toastKey)
  if (!api) throw new Error('[useToast] Must be used inside NmToastProvider')
  return api
}

export function validateToastDuration(duration: number) {
  if (!Number.isFinite(duration) || duration < 0) throw new Error('[NmToast] duration must be nonnegative and finite')
}
