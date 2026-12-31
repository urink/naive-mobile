<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { NProgress, NUpload } from 'naive-ui'
import { FileText, Image, RotateCcw, Trash2, Upload, X } from '@lucide/vue'
import Button from './Button.vue'
import Icon from './Icon.vue'
import { useMobileTheme } from '../use-mobile-theme'
import { acceptsFile, xhrUpload } from '../upload-utils'
import type { MobileUploadFile, MobileUploadInst, UploadRequest, UploadRequestContext, UploadResult } from '../types'

const props = withDefaults(defineProps<{
  fileList: MobileUploadFile[]
  action?: string
  request?: UploadRequest
  method?: 'POST' | 'PUT' | 'PATCH'
  fieldName?: string
  headers?: Record<string, string>
  data?: Record<string, string | Blob>
  withCredentials?: boolean
  accept?: string
  multiple?: boolean
  max?: number
  maxSize?: number
  autoUpload?: boolean
  disabled?: boolean
}>(), { method: 'POST', fieldName: 'file', multiple: true, max: 9, maxSize: 10485760, autoUpload: true })
const emit = defineEmits<{
  'update:fileList': [files: MobileUploadFile[]]
  finish: [file: MobileUploadFile]
  error: [error: unknown, file: MobileUploadFile]
  invalid: [file: MobileUploadFile, message: string]
  cancel: [file: MobileUploadFile]
  remove: [file: MobileUploadFile]
}>()
const themeStyle = useMobileTheme()
const working = shallowRef<MobileUploadFile[]>([...props.fileList])
const previews = shallowRef<Record<string, string>>({})
const ownedUrls = new Map<string, { file: File; url: string }>()
const tasks = new Map<string, AbortController>()
const reservations = new Set<string>()
const removed = new Set<string>()
const validationIssues = ref<string[]>([])
const requestIssues = ref<Record<string, string>>({})
let batchId: string | null = null
let active = true
let mounted = false
const missingTransport = computed(() => !props.action?.trim() && !props.request)
const displayedFiles = computed(() => {
  if (!Number.isInteger(props.max) || props.max < 1 || !Number.isInteger(props.maxSize) || props.maxSize < 0) {
    throw new Error('[NmUpload] max must be a positive integer and maxSize nonnegative integer')
  }
  if (new Set(props.fileList.map(file => file.id)).size !== props.fileList.length) throw new Error('[NmUpload] fileList ids must be unique')
  return props.fileList.filter(file => file.status !== 'removed')
})
const issue = computed(() => [
  ...(missingTransport.value && props.autoUpload ? ['请配置 action 或 request 后上传文件'] : []),
  ...validationIssues.value, ...Object.values(requestIssues.value)
].join('；'))
const canSelect = computed(() => !props.disabled && displayedFiles.value.length + reservations.size < props.max && !(props.autoUpload && missingTransport.value))
const statusText = { pending: '等待上传', uploading: '上传中', finished: '已上传', error: '上传失败', removed: '已移除' }

function publish(files: MobileUploadFile[]) {
  working.value = files
  emit('update:fileList', files)
}
function patchFile(id: string, patch: Partial<MobileUploadFile>): MobileUploadFile | undefined {
  const current = working.value.find(file => file.id === id)
  if (!current || removed.has(id)) return
  const next = { ...current, ...patch }
  publish(working.value.map(file => file.id === id ? next : file))
  return next
}
function rejectFile(file: MobileUploadFile, message: string) {
  validationIssues.value.push(`${file.name}：${message}`)
  emit('invalid', file, message)
  return false
}
function beforeAdd({ file }: { file: MobileUploadFile }) {
  if (!active || props.disabled) return false
  const batch = file.batchId ?? file.id
  if (batch !== batchId) { batchId = batch; validationIssues.value = [] }
  if (props.autoUpload && missingTransport.value) return rejectFile(file, '请配置 action 或 request')
  if (!file.file) return rejectFile(file, '缺少原始文件')
  if (!acceptsFile(file.file, props.accept)) return rejectFile(file, '文件类型不支持')
  if (file.file.size > props.maxSize) return rejectFile(file, `文件大小不能超过 ${props.maxSize} 字节`)
  if (displayedFiles.value.length + reservations.size >= props.max) return rejectFile(file, `最多选择 ${props.max} 个文件`)
  reservations.add(file.id)
  return true
}
function onNativeUpdate(files: MobileUploadFile[]) {
  if (!active) return
  const previousIds = new Set(working.value.map(file => file.id))
  const addedIds = files.filter(file => !previousIds.has(file.id) && !removed.has(file.id)).map(file => file.id)
  const next = files.filter(file => !removed.has(file.id)).map(file => working.value.find(current => current.id === file.id) ?? file)
  for (const file of files) reservations.delete(file.id)
  publish(next)
  if (props.autoUpload) nextTick(() => {
    if (!active) return
    for (const id of addedIds) if (props.fileList.find(file => file.id === id)?.status === 'pending') submit(id)
  })
}
async function uploadFile(file: MobileUploadFile) {
  if (!active || props.disabled || tasks.has(file.id) || !['pending', 'error'].includes(file.status)) return
  if (!file.file) { rejectFile(file, '缺少原始文件，无法上传'); return }
  const controller = new AbortController()
  tasks.set(file.id, controller)
  const errors = { ...requestIssues.value }
  delete errors[file.id]
  requestIssues.value = errors
  patchFile(file.id, { status: 'uploading', percentage: 0 })
  const context: UploadRequestContext = {
    signal: controller.signal,
    onProgress(percentage) {
      if (!active || controller.signal.aborted || tasks.get(file.id) !== controller) return
      if (!Number.isFinite(percentage)) throw new Error('[NmUpload] Progress must be finite')
      patchFile(file.id, { percentage: Math.min(100, Math.max(0, Math.round(percentage))) })
    }
  }
  try {
    const request = props.request
    const action = props.action
    let result: UploadResult | void
    if (request) {
      const pending = request(file.file, context)
      if (!pending || typeof pending.then !== 'function') throw new Error('[NmUpload] request must return a Promise')
      result = await pending
    }
    else {
      if (!action?.trim()) throw new Error('请配置 action 或 request')
      result = await xhrUpload(file.file, context, { action, method: props.method, fieldName: props.fieldName, headers: props.headers, data: props.data, withCredentials: props.withCredentials })
    }
    if (!active || controller.signal.aborted || tasks.get(file.id) !== controller) return
    const metadata: Pick<MobileUploadFile, 'url' | 'thumbnailUrl'> = {}
    if (result) {
      if (result.url !== undefined) metadata.url = result.url
      if (result.thumbnailUrl !== undefined) metadata.thumbnailUrl = result.thumbnailUrl
    }
    const finished = patchFile(file.id, { ...metadata, status: 'finished', percentage: 100 })
    if (finished) emit('finish', finished)
  } catch (error) {
    if (!active || controller.signal.aborted || tasks.get(file.id) !== controller) return
    const message = error instanceof Error && error.message ? error.message : '上传失败，请重试'
    requestIssues.value = { ...requestIssues.value, [file.id]: `${file.name}：${message}` }
    const failed = patchFile(file.id, { status: 'error' })
    if (failed) emit('error', error, failed)
  } finally {
    if (tasks.get(file.id) === controller) tasks.delete(file.id)
  }
}
function submit(fileId?: string) {
  if (!active) throw new Error('[NmUpload] Component is unmounted')
  if (fileId !== undefined && !props.fileList.some(file => file.id === fileId)) throw new Error(`[NmUpload] Unknown file id: ${fileId}`)
  for (const file of props.fileList) {
    if (fileId === undefined || file.id === fileId) uploadFile(file)
  }
}
function getFile(id: string) {
  if (!active) throw new Error('[NmUpload] Component is unmounted')
  const file = props.fileList.find(item => item.id === id)
  if (!file) throw new Error(`[NmUpload] Unknown file id: ${id}`)
  return file
}
function abort(id: string) {
  const task = tasks.get(id)
  tasks.delete(id)
  task?.abort()
}
function cancel(id: string) {
  const file = getFile(id)
  if (props.disabled || !tasks.has(id)) return
  abort(id)
  patchFile(id, { status: 'pending', percentage: 0 })
  emit('cancel', file)
}
function remove(id: string) {
  const file = getFile(id)
  if (props.disabled) return
  removed.add(id)
  reservations.delete(id)
  abort(id)
  const errors = { ...requestIssues.value }
  delete errors[id]
  requestIssues.value = errors
  publish(working.value.filter(item => item.id !== id))
  emit('remove', file)
}
function syncPreviews() {
  if (!mounted) return
  const urls: Record<string, string> = {}
  for (const [id, item] of ownedUrls) {
    const current = props.fileList.find(file => file.id === id)
    if (!current || current.file !== item.file || current.thumbnailUrl || current.url) {
      URL.revokeObjectURL(item.url)
      ownedUrls.delete(id)
    }
  }
  for (const file of displayedFiles.value) {
    if (!file.file || !file.file.type.startsWith('image/') || file.thumbnailUrl || file.url) continue
    let owned = ownedUrls.get(file.id)
    if (!owned && typeof URL.createObjectURL === 'function') {
      owned = { file: file.file, url: URL.createObjectURL(file.file) }
      ownedUrls.set(file.id, owned)
    }
    if (owned) urls[file.id] = owned.url
  }
  previews.value = urls
}
watch(() => props.fileList, files => {
  working.value = [...files]
  for (const id of tasks.keys()) if (!files.some(file => file.id === id)) abort(id)
  syncPreviews()
}, { deep: true, flush: 'post' })
onMounted(() => { mounted = true; syncPreviews() })
onBeforeUnmount(() => {
  active = false
  mounted = false
  for (const id of tasks.keys()) abort(id)
  for (const item of ownedUrls.values()) URL.revokeObjectURL(item.url)
  ownedUrls.clear()
  reservations.clear()
})
defineExpose<MobileUploadInst>({ submit, cancel, remove })
</script>

<template>
  <div class="nm-upload" :style="themeStyle">
    <NUpload :file-list="fileList" :default-upload="false" :show-file-list="false" :accept="accept" :multiple="multiple"
      :disabled="!canSelect" :on-before-upload="beforeAdd" :input-props="{ 'aria-label': '选择上传文件' }" @update:file-list="onNativeUpdate">
      <Button type="primary" secondary :disabled="!canSelect" aria-label="选择文件"><template #icon><Icon :icon="Upload" /></template>选择文件</Button>
    </NUpload>
    <p class="nm-upload__hint">最多 {{ max }} 个文件，每个不超过 {{ maxSize }} 字节</p>
    <p v-if="issue" class="nm-data-error" role="alert">{{ issue }}</p>
    <div v-for="file in displayedFiles" :key="file.id" class="nm-upload__file">
      <img v-if="file.thumbnailUrl || previews[file.id] || (file.type?.startsWith('image/') && file.url)"
        :src="file.thumbnailUrl || previews[file.id] || file.url || undefined" alt="" class="nm-upload__thumbnail" />
      <Icon v-else :icon="file.type?.startsWith('image/') ? Image : FileText" :size="26" />
      <div class="nm-upload__body">
        <div class="nm-upload__name">{{ file.name }}</div>
        <span class="nm-upload__status" :class="{ 'nm-upload__status--error': file.status === 'error' }">{{ statusText[file.status] }}{{ file.status === 'uploading' ? ` ${file.percentage ?? 0}%` : '' }}</span>
        <NProgress v-if="file.status === 'uploading'" type="line" :percentage="file.percentage ?? 0" :height="4" :show-indicator="false" :aria-label="`${file.name} 上传进度`" />
      </div>
      <button v-if="file.status === 'uploading'" type="button" class="nm-touch-button" :aria-label="`取消上传 ${file.name}`"
        :disabled="disabled || !tasks.has(file.id)" @click="cancel(file.id)"><Icon :icon="X" :size="18" /></button>
      <button v-else-if="file.status === 'pending' || file.status === 'error'" type="button" class="nm-touch-button"
        :aria-label="`${file.status === 'error' ? '重新上传' : '上传'} ${file.name}`" :disabled="disabled || !file.file" @click="submit(file.id)"><Icon :icon="RotateCcw" :size="18" /></button>
      <button type="button" class="nm-touch-button" :aria-label="`删除文件 ${file.name}`" :disabled="disabled" @click="remove(file.id)"><Icon :icon="Trash2" :size="18" /></button>
    </div>
  </div>
</template>
