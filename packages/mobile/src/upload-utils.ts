import type { UploadRequestContext, UploadResult } from './types'

export function acceptsFile(file: File, accept?: string): boolean {
  if (!accept?.trim()) return true
  return accept.split(',').some(value => {
    const token = value.trim().toLowerCase()
    if (!token) return false
    if (token === '*/*') return true
    if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token)
    const type = file.type.toLowerCase()
    return token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token
  })
}

export function xhrUpload(file: File, context: UploadRequestContext, options: {
  action: string
  method: string
  fieldName: string
  headers?: Record<string, string>
  data?: Record<string, string | Blob>
  withCredentials?: boolean
}): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    if (context.signal.aborted) { reject(new DOMException('Upload aborted', 'AbortError')); return }
    const xhr = new XMLHttpRequest()
    function abort() { xhr.abort() }
    function cleanup() {
      context.signal.removeEventListener('abort', abort)
      xhr.onload = null
      xhr.onerror = null
      xhr.onabort = null
      xhr.upload.onprogress = null
    }
    xhr.onload = () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) resolve({})
      else reject(new Error(`上传失败（HTTP ${xhr.status}）`))
    }
    xhr.onerror = () => { cleanup(); reject(new Error('网络错误，上传失败')) }
    xhr.onabort = () => { cleanup(); reject(new DOMException('Upload aborted', 'AbortError')) }
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total > 0) context.onProgress(event.loaded / event.total * 100)
    }
    try {
      const url = new URL(options.action, window.location.href)
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('上传地址必须使用 HTTP 或 HTTPS')
      xhr.open(options.method, options.action)
      xhr.withCredentials = options.withCredentials ?? false
      for (const [name, value] of Object.entries(options.headers ?? {})) xhr.setRequestHeader(name, value)
      const data = new FormData()
      for (const [name, value] of Object.entries(options.data ?? {})) data.append(name, value)
      data.append(options.fieldName, file)
      context.signal.addEventListener('abort', abort, { once: true })
      xhr.send(data)
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}
