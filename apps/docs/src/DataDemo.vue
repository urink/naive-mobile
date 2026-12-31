<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { NmButton, NmCell, NmCheckbox, NmInfiniteList, NmPullRefresh, NmUpload } from '@naive-mobile/components'
import type { MobileUploadFile, MobileUploadInst, UploadRequestContext } from '@naive-mobile/components'

defineProps<{ componentId: string }>()
const refreshing = ref(false)
const refreshError = ref('')
const refreshFailure = ref(false)
const refreshCount = ref(0)
const loading = ref(false)
const loadError = ref('')
const loadFailure = ref(false)
const autoLoad = ref(true)
const finished = ref(false)
const items = ref(Array.from({ length: 8 }, (_, index) => index + 1))
const files = ref<MobileUploadFile[]>([])
const uploadRef = ref<MobileUploadInst>()
const uploadFailure = ref(false)
const autoUpload = ref(true)
const feedback = ref('')
const waiting = new Set<() => void>()
let alive = true

function wait(milliseconds: number, signal?: AbortSignal) {
  return new Promise<boolean>(resolve => {
    if (!alive || signal?.aborted) { resolve(false); return }
    function finish(ok: boolean) {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      waiting.delete(cancel)
      resolve(ok)
    }
    function cancel() { finish(false) }
    const timer = setTimeout(() => finish(true), milliseconds)
    waiting.add(cancel)
    signal?.addEventListener('abort', cancel, { once: true })
  })
}
async function refresh() {
  const fail = refreshFailure.value
  refreshError.value = ''
  if (!await wait(600)) return
  if (fail) refreshError.value = '刷新失败，请关闭模拟失败后重新下拉'
  else refreshCount.value++
  refreshing.value = false
}
async function load() {
  const fail = loadFailure.value
  loadError.value = ''
  if (!await wait(400)) return
  if (fail) loadError.value = '加载失败，请关闭模拟失败后重试'
  else {
    const current = items.value.length
    items.value = [...items.value, ...Array.from({ length: Math.min(4, 20 - current) }, (_, index) => current + index + 1)]
    finished.value = items.value.length >= 20
  }
  loading.value = false
}
async function request(_file: File, context: UploadRequestContext) {
  const fail = uploadFailure.value
  for (const percentage of [25, 50, 75, 100]) {
    if (!await wait(180, context.signal)) throw new DOMException('Upload aborted', 'AbortError')
    context.onProgress(percentage)
  }
  if (fail) throw new Error('模拟上传失败，请关闭模拟失败后重新上传')
}
onBeforeUnmount(() => {
  alive = false
  for (const cancel of waiting) cancel()
})
</script>

<template>
  <div class="data-demo">
    <template v-if="componentId === 'pull-refresh'">
      <p class="demo-caption">将列表滚到顶部，向下拉动至少 120px 后释放</p>
      <div class="demo-wrap">
        <NmCheckbox v-model:value="refreshFailure" label="模拟刷新失败" />
        <NmButton secondary :disabled="refreshing" @click="refreshing = true; refresh()">立即刷新</NmButton>
      </div>
      <div class="data-scroll" tabindex="0" aria-label="下拉刷新滚动区域">
        <NmPullRefresh v-model:refreshing="refreshing" :error="refreshError" @refresh="refresh">
          <NmCell v-for="index in 8" :key="index" :title="`列表项目 ${index}`" :description="refreshCount ? `已刷新 ${refreshCount} 次` : '向下拉动刷新内容'" />
        </NmPullRefresh>
      </div>
      <p class="demo-caption">成功刷新 {{ refreshCount }} 次；也可聚焦刷新区域后按 Enter/空格</p>
    </template>
    <template v-else-if="componentId === 'infinite-list'">
      <p class="demo-caption">滚动接近末尾自动加载，每页 4 项，共 20 项</p>
      <div class="demo-wrap"><NmCheckbox v-model:value="autoLoad" label="自动加载" /><NmCheckbox v-model:value="loadFailure" label="模拟加载失败" /></div>
      <div class="data-scroll" tabindex="0" aria-label="无限列表滚动区域">
        <NmInfiniteList v-model:loading="loading" :finished="finished" :error="loadError" :auto-load="autoLoad" :offset="80" @load="load" @retry="loadError = ''">
          <NmCell v-for="item in items" :key="item" :title="`数据项目 ${item}`" description="本地模拟数据" />
        </NmInfiniteList>
      </div>
      <p class="demo-caption">已加载 {{ items.length }} / 20 项</p>
    </template>
    <template v-else-if="componentId === 'upload'">
      <p class="demo-caption">仅本地模拟：最多 3 个文件，每个 1KiB，支持 txt/png/jpg</p>
      <div class="demo-wrap"><NmCheckbox v-model:value="autoUpload" label="自动上传" /><NmCheckbox v-model:value="uploadFailure" label="模拟上传失败" /></div>
      <NmUpload ref="uploadRef" v-model:file-list="files" :request="request" :max="3" :max-size="1024"
        accept=".txt,.png,.jpg" :auto-upload="autoUpload"
        @finish="feedback = `${$event.name} 已完成本地模拟上传`" @cancel="feedback = `${$event.name} 已取消`"
        @remove="feedback = `${$event.name} 已删除`" />
      <NmButton v-if="!autoUpload" :disabled="!files.some(file => file.status === 'pending' || file.status === 'error')" secondary @click="uploadRef?.submit()">开始上传</NmButton>
      <p class="demo-caption">文件不会发送到服务器，关闭示例会取消请求与预览资源</p>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
