import { inject } from 'vue'
import type { InjectionKey } from 'vue'
import type { DialogApi } from './types'

export const dialogKey: InjectionKey<DialogApi> = Symbol('NmDialog')

export function useNmDialog(): DialogApi {
  const api = inject(dialogKey)
  if (!api) throw new Error('[useNmDialog] Must be used inside NmDialogProvider')
  return api
}
