export interface ApiRow {
  name: string
  type: string
  default?: string
  description: string
}

export interface ComponentDoc {
  id: string
  name: string
  chinese: string
  group: string
  description: string
  code: string
  props: ApiRow[]
  events?: ApiRow[]
  slots?: ApiRow[]
  methods?: ApiRow[]
  note?: string
}

const valueEvent: ApiRow = { name: 'update:value', type: '(value) => void', description: '受控值更新，配合 v-model:value 使用。' }
const defaultSlot: ApiRow = { name: 'default', type: '—', description: '自定义内容。' }
const bool = (name: string, description: string, defaultValue = 'false'): ApiRow =>
  ({ name, type: 'boolean', default: defaultValue, description })
const text = (name: string, description: string, defaultValue = '—'): ApiRow =>
  ({ name, type: 'string', default: defaultValue, description })
const number = (name: string, description: string, defaultValue: string): ApiRow =>
  ({ name, type: 'number', default: defaultValue, description })

export const components: ComponentDoc[] = [
  {
    id: 'pull-refresh', name: 'PullRefresh', chinese: '下拉刷新', group: '数据组件',
    description: '仅在滚动顶部响应向下手势，保留向上滑动的原生滚动。支持受控刷新状态、键盘入口与就近错误提示。',
    code: "const refreshing = ref(false)\nconst error = ref('')\nasync function refresh() {\n  error.value = ''\n  try { await reloadData() }\n  catch (cause) { error.value = cause instanceof Error ? cause.message : '刷新失败' }\n  finally { refreshing.value = false }\n}\n\n<NmPullRefresh v-model:refreshing=\"refreshing\" :error=\"error\" @refresh=\"refresh\">\n  <NmCell v-for=\"item in items\" :key=\"item.id\" :title=\"item.title\" />\n</NmPullRefresh>",
    props: [bool('refreshing', '必填，受控刷新状态。', '—'), number('threshold', '正数释放阈值，单位 px；拖动采用 0.5 阻尼。', '60'), bool('disabled', '禁止手势和键盘刷新。'), text('error', '显示刷新错误，不自动推断刷新成功。'), { name: 'scrollTarget', type: 'HTMLElement | string', description: '可选，滚动容器或选择器；默认查找最近的滚动父级，最后使用页面。' }, text('pullingText', '下拉提示。', "'下拉刷新'"), text('loosingText', '达到阈值的提示。', "'释放立即刷新'"), text('loadingText', '刷新中提示。', "'刷新中'")],
    events: [{ name: 'update:refreshing', type: '(value: boolean) => void', description: '有效释放或键盘操作时请求更新为 true。' }, { name: 'refresh', type: '() => void', description: '执行刷新，由应用负责完成后设置 refreshing=false。' }],
    slots: [defaultSlot, { name: 'head', type: '{ distance: number; refreshing: boolean; ready: boolean }', description: '自定义刷新头部。' }],
    note: '默认需要向下拖动 120px 才达到 60px 阻尼阈值；短拖动、水平手势、取消和非顶部位置不会触发。聚焦刷新区域后可按 Enter/空格直接刷新。TouchMove 仅对下拉使用非 passive 取消，向上滑动和多指手势保留原生行为。'
  },
  {
    id: 'infinite-list', name: 'InfiniteList', chinese: '无限列表', group: '数据组件',
    description: '接近列表尾部自动加载，也提供明确的加载/重试按钮。支持请求去重、完成状态及受控错误处理。',
    code: "const loading = ref(false)\nconst finished = ref(false)\nconst error = ref('')\nasync function load() {\n  error.value = ''\n  try {\n    const page = await loadNextPage()\n    items.value.push(...page.items)\n    finished.value = !page.hasMore\n  } catch (cause) { error.value = cause instanceof Error ? cause.message : '加载失败' }\n  finally { loading.value = false }\n}\n\n<NmInfiniteList v-model:loading=\"loading\" :finished=\"finished\" :error=\"error\"\n  @load=\"load\" @retry=\"error = ''\">\n  <NmCell v-for=\"item in items\" :key=\"item.id\" :title=\"item.title\" />\n</NmInfiniteList>",
    props: [bool('loading', '必填，受控加载状态。', '—'), bool('finished', '所有数据已加载完成。'), text('error', '加载失败信息；停止自动加载，显示重试按钮。'), bool('disabled', '禁止加载与重试。'), bool('autoLoad', '使用 IntersectionObserver 自动加载。', 'true'), number('offset', '尾部进入视口前的加载距离，单位 px，非负有限值。', '100'), { name: 'scrollTarget', type: 'HTMLElement | string', description: '滚动容器或选择器；默认最近的滚动父级或视口。' }, text('loadingText', '加载提示。', "'加载中'"), text('finishedText', '完成提示。', "'没有更多了'")],
    events: [{ name: 'update:loading', type: '(value: boolean) => void', description: '请求更新为 true；应用完成后设置 false。' }, { name: 'load', type: '() => void', description: '自动、手动或重试请求；加载周期中不会重复触发。' }, { name: 'retry', type: '() => void', description: '重试点击，由应用清理 error，随后触发 load。' }],
    slots: [defaultSlot],
    methods: [{ name: 'check()', type: '() => void', description: '重新检查真实尾部位置，适合外部布局变化后调用。' }],
    note: '必须响应 v-model:loading，并在成功或失败后结束加载周期。没有 IntersectionObserver 时保留手动按钮，不伪装自动加载。加载完成后重新测量尾部，不依赖过期的交叉状态；卸载时断开观察器。finished=true 时不再加载。'
  },
  {
    id: 'upload', name: 'Upload', chinese: '文件上传', group: '数据组件',
    description: '复用 Naive UI 文件选择与添加前校验，使用独立请求管理支持取消和资源清理。提供受控文件列表、进度、失败重试与图片缩略图。',
    code: "const files = ref([])\n\n<!-- action 模式：根据 HTTP 2xx 判断完成，支持原生上传进度 -->\n<NmUpload v-model:file-list=\"files\" action=\"/api/upload\" :max=\"3\" :max-size=\"10485760\" accept=\"image/*,.pdf\" @error=\"onUploadError\" />\n\n<!-- 自定义业务解析：必须返回 Promise，可返回 { url, thumbnailUrl } -->\n<NmUpload v-model:file-list=\"files\" :request=\"uploadFile\" :auto-upload=\"false\" />",
    props: [
      { name: 'fileList', type: 'MobileUploadFile[]', description: '必填，受控列表，类型兼容 Naive UI UploadFileInfo；id 必须唯一。' },
      text('action', 'HTTP(S) 上传地址，支持相对地址；与 request 二选一。'),
      { name: 'request', type: '(file: File, context: UploadRequestContext) => Promise<UploadResult | void>', description: '自定义上传，优先于 action；context 提供 signal 与 onProgress(percentage)。' },
      { name: 'method', type: "'POST' | 'PUT' | 'PATCH'", default: "'POST'", description: 'action 模式 HTTP 方法。' },
      text('fieldName', 'action 模式 multipart 文件字段名。', "'file'"),
      { name: 'headers', type: 'Record<string, string>', description: 'action 模式请求头。' },
      { name: 'data', type: 'Record<string, string | Blob>', description: 'action 模式额外 multipart 字段。' },
      bool('withCredentials', 'action 模式携带跨域凭据。'), text('accept', 'MIME、通配 MIME 或扩展名，用逗号分隔；同时校验实际选择。'),
      bool('multiple', '允许选择多个文件。', 'true'), number('max', '正整数文件上限，超出批次会明确报告，不静默截断。', '9'),
      number('maxSize', '非负整数字节数，单个文件上限。', '10485760'),       bool('autoUpload', '只自动上传新选择的有效文件，不隐式重试已有文件。', 'true'), bool('disabled', '禁止选择、提交、取消和删除。')
    ],
    events: [{ name: 'update:fileList', type: '(files: MobileUploadFile[]) => void', description: '选择、进度、完成、错误、取消和删除时的受控列表更新。' }, { name: 'finish', type: '(file: MobileUploadFile) => void', description: 'HTTP 成功或自定义 Promise 正常完成。' }, { name: 'error', type: '(error: unknown, file: MobileUploadFile) => void', description: '请求失败，原始错误被保留并显示在组件中。' }, { name: 'invalid', type: '(file: MobileUploadFile, message: string) => void', description: '大小、类型、数量或配置不满足要求；拒绝的文件不加入列表。' }, { name: 'cancel', type: '(file: MobileUploadFile) => void', description: '取消本组件拥有的请求，保留文件为 pending，允许重试。' }, { name: 'remove', type: '(file: MobileUploadFile) => void', description: '删除记录，同时中止对应请求。' }],
    methods: [{ name: 'submit(fileId?)', type: '(fileId?: string) => void', description: '上传全部 pending/error 文件，或指定文件。' }, { name: 'cancel(fileId)', type: '(fileId: string) => void', description: '取消本组件的请求。' }, { name: 'remove(fileId)', type: '(fileId: string) => void', description: '删除指定文件。' }],
    note: 'autoUpload=true 时必须配置 action 或 request。action 模式不假定响应 JSON 结构；如需解析 url 请使用 request。自定义请求应响应 AbortSignal；迟到的结果不会覆盖取消或删除状态。并发进度基于最新工作列表合并，卸载取消所有请求并回收本组件生成的对象 URL。客户端校验不是服务器安全校验，服务端仍须验证文件。文档示例仅在本地模拟，不发送文件。'
  },
  {
    id: 'picker', name: 'Picker', chinese: '滚动选择器', group: '高级组件',
    description: '受控多列滚轮选择器。选中行固定在中间，其余选项在渐变遮罩下滚动；支持方向键、禁用项、空列、确认和取消。',
    code: "const value = ref(['sh', 'standard'])\nconst columns = [\n  { label: '城市', options: [{ label: '上海', value: 'sh' }, { label: '北京', value: 'bj' }] },\n  { label: '配送', options: [{ label: '标准配送', value: 'standard' }, { label: '快速配送', value: 'express' }] }\n]\n\n<NmPicker v-model:value=\"value\" :columns=\"columns\" @confirm=\"onConfirm\" @cancel=\"onCancel\" />",
    props: [
      { name: 'value', type: '(string | number | null)[]', description: '必填，长度与 columns 一致；null 表示该列尚未选择。' },
      { name: 'columns', type: 'PickerColumn[]', description: '必填，每列含 label 和 options；选项含 label、value、可选 disabled。' },
      text('title', '工具栏标题。', "'请选择'"), bool('showToolbar', '显示确认/取消工具栏。', 'true'),
      text('confirmText', '确认按钮文字。', "'确认'"), text('cancelText', '取消按钮文字。', "'取消'"), bool('disabled', '禁止修改和确认；仍可取消。')
    ],
    events: [valueEvent, { name: 'change', type: '(value: PickerValue, columnIndex: number) => void', description: '点击、键盘或滚动结束后的候选值变更。' }, { name: 'confirm', type: '(value: PickerValue) => void', description: '全部列选择可用选项时触发。' }, { name: 'cancel', type: '() => void', description: '取消操作，不主动修改 value。' }],
    slots: [{ name: 'option', type: '{ option: PickerOption; index: number; columnIndex: number }', description: '自定义选项内容，aria-label 始终使用选项 label。' }],
    note: '滚动停止 120ms 后更新候选值，禁用项就近跳过。每列 value 必须存在且唯一；未知值或列数不匹配会抛出明确错误。确认不等于提交业务数据：在 Popup 中使用时，应用自行保存候选值并在取消时回滚。'
  },
  {
    id: 'date-picker', name: 'DatePicker', chinese: '日期选择器', group: '高级组件',
    description: '年/月/日联动选择，正确处理闰年、月末和日期边界。返回日历日期字符串，不使用有时区歧义的时间戳。',
    code: "const date = ref('2024-02-29')\n\n<NmDatePicker v-model:value=\"date\" min=\"2023-01-01\" max=\"2025-12-31\" @confirm=\"onConfirm\" @cancel=\"onCancel\" />",
    props: [{ name: 'value', type: 'string | null', description: '必填，严格的 YYYY-MM-DD 日历日期；null 表示未选择。' }, text('min', '最早可选日期。', "'1900-01-01'"), text('max', '最晚可选日期。', "'2100-12-31'"), text('defaultDate', '空值时显示的候选日期，默认今天；候选日期会按 min/max 截断。'), text('title', '工具栏标题。', "'选择日期'"), bool('showToolbar', '显示工具栏。', 'true'), bool('disabled', '禁止修改和确认。')],
    events: [valueEvent, { name: 'confirm', type: '(value: string) => void', description: '确认日期。value=null 时先请求更新为显示的候选日期。' }, { name: 'cancel', type: '() => void', description: '取消，不主动修改 value。' }],
    note: '空值时不会自动提交默认候选。切换年/月会将日修正到有效月末和业务范围内；外部 value 非法、超出范围或 min>max 会抛出明确错误。支持公历 0001–9999 年；宽年份范围会产生较多选项，建议使用实际业务范围。'
  },
  {
    id: 'calendar', name: 'Calendar', chinese: '日历', group: '高级组件',
    description: '单选或完整日期范围选择，支持按月（可左右滑动）、按年月或平铺三种切换模式，以及禁用日期和键盘导航。范围中的不可选日期不会被静默跨过。',
    code: "const value = ref(null)\nconst month = ref('2027-01')\n\n<NmCalendar v-model:value=\"value\" v-model:month=\"month\" mode=\"range\"\n  min=\"2027-01-01\" max=\"2027-01-31\"\n  :disabled-date=\"date => date === '2027-01-15'\"\n  show-confirm @confirm=\"onConfirm\" @invalid=\"onInvalid\"\n/>\n\n<!-- 切换模式：month（默认）、year-month、none（平铺） -->\n<NmCalendar v-model:value=\"date\" switch-mode=\"year-month\" />\n<NmCalendar v-model:value=\"date\" switch-mode=\"none\" height=\"400px\" />",
    props: [
      { name: 'value', type: 'string | [string, string] | null', description: '必填，单选为日期字符串，范围为有序双日期数组，空值为 null。' },
      { name: 'mode', type: "'single' | 'range'", default: "'single'", description: '选择模式。' },
      { name: 'switchMode', type: "'month' | 'year-month' | 'none'", default: "'month'", description: '切换模式：按月（按钮与左右滑动）、按年和月、或平铺全部月份上下滚动。平铺会渲染范围内所有月份，请勿设置过大的 min/max。' },
      text('height', "switchMode='none' 时滚动区域高度。", "'360px'"),
      text('month', '可选，受控展示月份 YYYY-MM；省略时组件自行管理。'),
      text('min', '最早可选日期；平铺模式默认今天。', "'1900-01-01'"), text('max', '最晚可选日期；平铺模式默认为起始月之后第六个月的月末。', "'2100-12-31'"),
      { name: 'disabledDate', type: '(date: string) => boolean', description: '禁用特定日期，包括范围内部日期。' },
      bool('disabled', '禁止选择和翻月。'), { name: 'firstDayOfWeek', type: '0 | 1', default: '1', description: '0 为周日，1 为周一。' },
      bool('showConfirm', '显示可选的确认按钮。')
    ],
    events: [valueEvent, { name: 'update:month', type: '(month: string) => void', description: '翻月或键盘跨月时请求更新。' }, { name: 'confirm', type: '(value: CalendarValue) => void', description: '确认完整且可用的日期选择。' }, { name: 'invalid', type: '(message: string) => void', description: '范围包含不可选日期时触发，同时显示就近错误提示。' }],
    note: '方向键移动日期焦点，Home/End 移动到本周起止，Enter/空格选择。范围首次点击只记录起点，第二次点击完成有序范围；取消未完成范围可由应用重新挂载组件或更新 value。日期使用 YYYY-MM-DD，月份和外部值必须在 min/max 内。'
  },
  {
    id: 'swipe', name: 'Swipe', chinese: '触控轮播', group: '高级组件',
    description: '受控轮播，支持水平拖动、指示器、方向键与可选自动播放。垂直手势交给页面滚动，不阻止系统手势。',
    code: "const current = ref(0)\nconst slides = ['触控优先', '主题一致', '类型友好']\n\n<NmSwipe v-model:value=\"current\" :count=\"slides.length\">\n  <template #default=\"{ index }\"><div class=\"slide\">{{ slides[index] }}</div></template>\n</NmSwipe>",
    props: [number('value', '必填，受控索引，从 0 开始。', '—'), number('count', '必填，幻灯片数量；0 时显示空状态，value 应为 0。', '—'), bool('loop', '首尾索引循环。', 'true'), number('autoplay', '自动播放间隔毫秒，0 为关闭。', '0'), number('duration', '过渡时间毫秒。', '300'), bool('showIndicators', '显示可点击指示器。', 'true'), bool('disabled', '禁止导航、手势和自动播放。'), text('label', '轮播区域可访问名称。', "'轮播内容'")],
    events: [valueEvent, { name: 'change', type: '(value: number) => void', description: '导航、有效手势或自动播放时请求索引变更。' }],
    slots: [{ name: 'default', type: '{ index: number }', description: '渲染对应索引的内容，无需 SwipeItem。' }],
    note: '水平距离达到 max(30px, 容器宽度×15%) 才翻页；方向锁定、PointerCancel 和交互控件保护避免误操作。默认不自动播放。聚焦会持久暂停，需显式继续；悬停、拖动、页面隐藏和减少动画偏好也会暂停。非活动内容 inert，不进入键盘焦点。所有计时器和监听器在卸载时清理。'
  },
  {
    id: 'popup', name: 'Popup', chinese: '弹出层', group: '反馈组件',
    description: '基于 NModal 的移动浮层，支持五种位置、焦点约束与页面滚动锁定。传送到 body 或自定义容器后仍继承 Naive UI 主题。',
    code: "const show = ref(false)\n\n<NmButton @click=\"show = true\">打开弹出层</NmButton>\n<NmPopup v-model:show=\"show\" title=\"编辑信息\" placement=\"bottom\">\n  <NmField v-model:value=\"name\" label=\"昵称\" />\n  <template #footer><NmButton type=\"primary\" block @click=\"show = false\">保存</NmButton></template>\n</NmPopup>",
    props: [
      bool('show', '必填，受控显示状态，使用 v-model:show。', '—'), text('title', '标题文字。'), text('label', '自定义可访问名称，默认使用 title 或“弹出层”。'),
      { name: 'placement', type: "'top' | 'bottom' | 'left' | 'right' | 'center'", default: "'bottom'", description: '弹出位置。' },
      bool('closable', '显示关闭按钮。', 'true'), bool('closeOnClickMask', '允许遮罩关闭。', 'true'), bool('closeOnEsc', '允许 Esc 关闭。', 'true'),
      bool('lockScroll', '锁定页面滚动。', 'true'), bool('safeArea', '适配对应边缘的安全区。', 'true'),
      { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。自定义容器需要建立 fixed 包含块，例如 transform: translateZ(0)。' },
      number('zIndex', '覆盖 NModal 的浮层层级。', '自动')
    ],
    events: [
      { name: 'update:show', type: '(show: boolean) => void', description: '请求关闭，组件不修改受控状态。' },
      { name: 'close', type: "(reason: 'mask' | 'esc' | 'close') => void", description: '用户请求关闭的原因；父组件主动修改 show 不触发。' },
      { name: 'afterEnter', type: '() => void', description: '进入动画完成。' }, { name: 'afterLeave', type: '() => void', description: '退出动画完成。' }
    ],
    slots: [defaultSlot, { name: 'title', type: '—', description: '标题区域。' }, { name: 'footer', type: '—', description: '固定在内容下方的操作区域。' }],
    note: '边缘浮层从对应方向以原尺寸滑入，进入 280ms 减速、退出 220ms 加速；居中弹窗保留缩放淡入。减少动态效果偏好下，面板与遮罩快速完成过渡。默认最大高度为容器的 85%，左右浮层使用容器完整高度，内容可独立滚动。手机预览指定 to 并关闭页面滚动锁；真实页面默认挂载到 body，保持锁定。'
  },
  {
    id: 'action-sheet', name: 'ActionSheet', chinese: '操作菜单', group: '反馈组件',
    description: '底部操作菜单，支持说明、危险选项、禁用与加载状态。普通选择与取消拥有独立事件。',
    code: "const show = ref(false)\nconst actions = [{ name: '收藏' }, { name: '删除', danger: true }, { name: '不可用', disabled: true }]\n\n<NmActionSheet v-model:show=\"show\" title=\"选择操作\" :actions=\"actions\" @select=\"onSelect\" @cancel=\"onCancel\" />",
    props: [bool('show', '必填，受控显示。', '—'), { name: 'actions', type: 'ActionSheetOption[]', description: '必填，含 name、可选 description / danger / disabled / loading。' }, text('title', '菜单标题。'), text('description', '说明文字。'), text('cancelText', '取消按钮文字，空字符串隐藏按钮。', "'取消'"), bool('closeOnSelect', '选中后请求关闭。', 'true'), bool('closeOnClickMask', '遮罩关闭。', 'true'), bool('closeOnEsc', 'Esc 关闭。', 'true'), bool('lockScroll', '锁定页面滚动。', 'true'), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '请求关闭。' }, { name: 'select', type: '(action: ActionSheetOption, index: number) => void', description: '点击未禁用且未加载的选项。' }, { name: 'cancel', type: "(reason: 'cancel' | 'mask' | 'esc' | 'close') => void", description: '取消按钮或浮层关闭请求，不会与 select 同时触发。' }],
    note: 'closeOnSelect=false 时由应用处理选择后的关闭。危险选项通过文字和语义色共同呈现；组件不执行具体业务操作。'
  },
  {
    id: 'dialog', name: 'Dialog', chinese: '对话框', group: '反馈组件',
    description: '移动端确认对话框。支持异步确认、等待状态与就近错误提示，失败不会自动关闭。',
    code: "const show = ref(false)\nasync function beforeConfirm() {\n  await saveSettings() // 失败时抛出 Error，自动呈现错误\n  return true // 返回 false 则保持打开\n}\n\n<NmDialog v-model:show=\"show\" title=\"保存设置\" content=\"确认保存当前修改？\" :before-confirm=\"beforeConfirm\" @confirm=\"onSaved\" @error=\"onError\" />",
    props: [bool('show', '必填，受控显示。', '—'), text('title', '对话框标题。'), text('content', '正文，支持换行。'), text('confirmText', '确认按钮文字。', "'确认'"), text('cancelText', '取消按钮文字。', "'取消'"), bool('showCancel', '显示取消按钮。', 'true'), bool('loading', '外部加载状态，禁止确认与所有用户关闭。'), { name: 'beforeConfirm', type: '() => boolean | void | Promise<boolean | void>', description: '确认前回调。false 保持打开；其余正常结果请求关闭。' }, bool('closeOnClickMask', '默认不允许遮罩关闭。'), bool('closeOnEsc', '允许 Esc 关闭。', 'true'), bool('lockScroll', '锁定页面滚动。', 'true'), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '确认通过或取消时请求关闭。' }, { name: 'confirm', type: '() => void', description: '确认回调正常完成且未返回 false。' }, { name: 'cancel', type: "(reason: 'cancel' | 'mask' | 'esc' | 'close') => void", description: '取消请求。' }, { name: 'error', type: '(error: unknown) => void', description: '确认失败；保留原始错误，同时显示可见错误信息。' }],
    slots: [defaultSlot],
    note: '异步等待期间禁止重复确认、取消、遮罩与 Esc 关闭。父组件仍可主动修改 show；关闭/重新打开或卸载后，旧回调结果不会关闭新对话框。返回 false 时，应用负责解释阻止关闭的原因。'
  },
  {
    id: 'dialog-provider', name: 'DialogProvider', chinese: '对话框管理', group: '反馈组件',
    description: '用 useNmDialog 以函数方式弹出确认框和提示框，返回 Promise。多个对话框依次显示。',
    code: "// App.vue\n<NmDialogProvider><Page /></NmDialogProvider>\n\n// Page.vue <script setup>\nimport { useNmDialog } from 'naive-mobile'\nconst dialog = useNmDialog()\n\nasync function remove() {\n  if (await dialog.confirm({ title: '删除订单？', content: '删除后无法恢复' })) {\n    await deleteOrder()\n    await dialog.alert('已删除')\n  }\n}",
    props: [{ name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }, bool('lockScroll', '锁定页面滚动。', 'true')],
    methods: [
      { name: 'useNmDialog()', type: '() => DialogApi', description: '在 Provider 后代的 setup 中调用。' },
      { name: 'confirm', type: '(options: DialogOptions | string) => Promise<boolean>', description: '确认返回 true；取消、Esc、遮罩关闭返回 false。' },
      { name: 'alert', type: '(options: DialogOptions | string) => Promise<void>', description: '只有确认按钮。' },
      { name: 'destroyAll', type: '() => void', description: '关闭当前和排队中的对话框，均按取消处理。' }
    ],
    slots: [defaultSlot],
    note: 'DialogOptions 包含 title、content、confirmText、cancelText、closeOnClickMask、closeOnEsc、beforeConfirm。beforeConfirm 可返回 Promise，返回 false 或抛错时对话框保持打开。Provider 卸载时未完成的调用按取消处理。需放在 NmConfigProvider 内部以继承主题。'
  },
  {
    id: 'toast', name: 'Toast', chinese: '轻提示', group: '反馈组件',
    description: '非模态轻提示，不抢夺焦点或锁定滚动。支持受控显示、自动关闭、手动关闭与状态图标。',
    code: "const show = ref(false)\n\n<NmButton @click=\"show = true\">显示提示</NmButton>\n<NmToast v-model:show=\"show\" content=\"保存成功\" type=\"success\" :duration=\"3000\" closable />",
    props: [bool('show', '必填，受控显示。', '—'), text('content', '必填，提示内容。'), { name: 'type', type: "'default' | 'success' | 'error' | 'info' | 'warning' | 'loading'", default: "'default'", description: '提示类型。' }, number('duration', '非负有限毫秒数，0 表示持续展示。', '2000'), { name: 'position', type: "'top' | 'center' | 'bottom'", default: "'center'", description: '展示位置。' }, bool('closable', '显示手动关闭按钮。'), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }, number('zIndex', '层级。', '3000')],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '计时结束或手动关闭时请求关闭。' }, { name: 'close', type: "(reason: 'timeout' | 'manual') => void", description: '关闭原因。' }],
    note: '错误提示使用 role=alert，其余使用 role=status；卸载、隐藏与修改 duration 会清理旧计时器。独立 loading 类型仍使用默认 2000ms，持续加载应显式设置 duration=0。'
  },
  {
    id: 'toast-provider', name: 'ToastProvider', chinese: '轻提示管理', group: '反馈组件',
    description: '用 useToast 在后代组件中创建独立提示，支持多条堆叠、按条销毁和全部销毁。每个 Provider 独立管理自己的提示。',
    code: "// App.vue\n<NmToastProvider><Page /></NmToastProvider>\n\n// Page.vue <script setup>\nimport { useToast } from 'naive-mobile'\nconst toast = useToast()\nconst handle = toast.loading('正在同步') // 默认 duration=0\n// 同步结束时\nhandle.destroy()\ntoast.success('同步完成')",
    props: [{ name: 'position', type: "'top' | 'center' | 'bottom'", default: "'center'", description: '堆叠提示的位置。' }, { name: 'to', type: 'string | HTMLElement', default: 'body', description: '堆叠容器的传送目标。' }, number('zIndex', '堆叠容器的层级。', '3000')],
    methods: [
      { name: 'useToast()', type: '() => ToastApi', description: '在 Provider 后代的 setup 中调用；缺少 Provider 时抛出明确错误。' },
      { name: 'create', type: '(options: ToastOptions | string) => ToastHandle', description: '创建普通或指定类型提示，返回 id 和 destroy()。' },
      { name: 'success / error / info / warning', type: "(content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle", description: '对应类型的提示，默认 2000ms。' },
      { name: 'loading', type: "(content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle", description: '加载提示，默认持续展示。' },
      { name: 'destroyAll', type: '() => void', description: '销毁此 Provider 的全部提示及计时器。' },
      { name: 'ToastHandle.destroy', type: '() => void', description: '销毁单条提示，重复调用安全。' }
    ],
    slots: [defaultSlot],
    note: 'ToastOptions 包含 content、type、duration、closable。Provider 卸载时清理所有提示及计时器；不可在卸载后继续创建提示。手机预览中会自动挂载到预览容器。'
  },
  {
    id: 'config-provider', name: 'ConfigProvider', chinese: '全局配置', group: '基础组件',
    description: '移动组件的主题作用域。桥接 NConfigProvider 的公共变量，统一基础控件与移动专属组件的明暗主题。',
    code: 'import { darkTheme } from \'naive-ui\'\n\n<NmConfigProvider :theme="darkTheme">\n  <NmCell title="共享主题" value="深色模式" />\n  <NmButton type="primary">主要操作</NmButton>\n</NmConfigProvider>',
    props: [{ name: 'theme', type: 'GlobalTheme | null', description: '默认继承外层 NConfigProvider；null 为浅色主题。' }, { name: 'themeOverrides', type: 'GlobalThemeOverrides | null', description: 'Naive UI 公共与组件主题覆盖，默认继承外层配置。' }],
    slots: [defaultSlot],
    note: '在应用根部包裹 NmConfigProvider 并显式导入 style.css。可以嵌套主题作用域；不需要额外的全局注册。'
  },
  {
    id: 'button', name: 'Button', chinese: '按钮', group: '基础组件',
    description: '熟悉的色彩与反馈，为触控优化的操作入口。复用 Naive UI Button，默认触控高度 44px。',
    code: '<NmButton type="primary" block @click="save">保存设置</NmButton>\n<NmButton secondary>次要操作</NmButton>\n<NmButton loading>提交中</NmButton>',
    props: [
      { name: 'type', type: "'default' | 'primary' | 'info' | 'success' | 'warning' | 'error' | 'tertiary'", default: "'default'", description: '按钮语义类型。' },
      bool('block', '占满容器宽度。'), bool('secondary', '次级按钮样式。'), bool('round', '圆形边缘。'),
      bool('disabled', '禁止交互。'), bool('loading', '加载状态，同时禁止重复点击。'),
      { name: 'nativeType', type: "'button' | 'submit' | 'reset'", default: "'button'", description: '原生按钮类型。' }
    ],
    events: [{ name: 'click', type: '(event: MouseEvent) => void', description: '点击事件；禁用和加载时不触发。' }],
    slots: [defaultSlot, { name: 'icon', type: '—', description: '前置图标。' }]
  },
  {
    id: 'icon', name: 'Icon', chinese: '图标', group: '基础组件',
    description: '使用 @lucide/vue 的细线图标，统一尺寸与描边。按需导入，不打包整个图标库。',
    code: "import { Heart } from '@lucide/vue'\n\n<NmIcon :icon=\"Heart\" :size=\"24\" />",
    props: [{ name: 'icon', type: 'Component', description: '必填，Lucide Vue 图标组件。' }, number('size', '图标尺寸，单位 px。', '20'), number('strokeWidth', '描边粗细。', '1.75')],
    note: '图标默认为装饰性（aria-hidden）。用于图标按钮时，为外层按钮提供 aria-label。'
  },
  {
    id: 'cell', name: 'Cell', chinese: '单元格', group: '基础组件',
    description: '移动端信息展示与列表入口。仅 clickable 时渲染为可键盘操作的原生按钮。',
    code: '<NmCell title="账户设置" value="查看" clickable arrow @click="openSettings" />\n<NmCell title="版本" value="0.1.0" />',
    props: [text('title', '主标题。'), text('description', '辅助说明。'), { name: 'value', type: 'string | number', description: '右侧内容。' }, bool('clickable', '启用点击交互。'), bool('arrow', '显示右箭头。'), bool('disabled', '禁用点击。')],
    events: [{ name: 'click', type: '(event: MouseEvent) => void', description: '可点击且未禁用时触发。' }],
    slots: [defaultSlot, ...['icon', 'description', 'value', 'right'].map(name => ({ name, type: '—', description: '自定义对应区域。' }))]
  },
  {
    id: 'cell-group', name: 'CellGroup', chinese: '单元格组', group: '基础组件',
    description: '为同类信息建立分组，统一分隔线、背景与小圆角。',
    code: '<NmCellGroup title="个人信息" inset>\n  <NmCell title="昵称" value="Naive 用户" />\n  <NmCell title="通知" value="已开启" />\n</NmCellGroup>',
    props: [text('title', '分组标题。'), text('description', '分组底部说明。'), bool('inset', '添加左右 16px 外边距。')],
    slots: [defaultSlot, { name: 'title', type: '—', description: '自定义分组标题。' }]
  },
  {
    id: 'nav-bar', name: 'NavBar', chinese: '导航栏', group: '导航组件',
    description: '居中标题与返回操作，默认适配顶部安全区。不内置路由，返回行为由应用处理。',
    code: '<NmNavBar title="账户设置" show-back @back="goBack">\n  <template #right><NmButton secondary @click="save">完成</NmButton></template>\n</NmNavBar>',
    props: [text('title', '导航标题。'), bool('showBack', '显示返回按钮。'), text('backLabel', '返回按钮的可访问名称。', "'返回'"), bool('safeArea', '适配顶部安全区。', 'true')],
    events: [{ name: 'back', type: '(event: MouseEvent) => void', description: '返回按钮点击。' }],
    slots: [defaultSlot, { name: 'left', type: '—', description: '替换返回区域。' }, { name: 'right', type: '—', description: '右侧操作区域。' }]
  },
  {
    id: 'tab-bar', name: 'TabBar', chinese: '底部导航', group: '导航组件',
    description: '图标、文字与角标组合的底部导航。支持受控选中态、禁用项和底部安全区。',
    code: "const tab = ref('home')\nconst items = [\n  { name: 'home', label: '首页', icon: Home },\n  { name: 'settings', label: '设置', icon: Settings }\n]\n\n<NmTabBar v-model:value=\"tab\" :items=\"items\" />",
    props: [{ name: 'value', type: 'string | number', description: '必填，选中项的 name。' }, { name: 'items', type: 'TabBarItem[]', description: '必填，含 name、label、可选 icon / badge / disabled。' }, text('label', '导航的可访问名称。', "'底部导航'"), bool('safeArea', '适配底部安全区。', 'true')],
    events: [valueEvent, { name: 'change', type: '(value: string | number) => void', description: '点击未禁用的导航项。' }],
    note: '建议 2–5 个导航项。组件不负责页面路由或 fixed 定位，应用自行控制布局。'
  },
  {
    id: 'badge', name: 'Badge', chinese: '徽标', group: '展示组件',
    description: '沿用 Naive UI Badge 的计数和圆点样式，适合通知与底部导航。',
    code: '<NmBadge :value="12"><NmIcon :icon="Bell" :size="24" /></NmBadge>\n<NmBadge dot><NmIcon :icon="Mail" :size="24" /></NmBadge>',
    props: [{ name: 'value', type: 'string | number', description: '徽标内容。' }, bool('dot', '使用圆点模式。'), number('max', '最大计数，超过显示 max+。', '99'), bool('showZero', '显示零值。')],
    slots: [defaultSlot]
  },
  {
    id: 'tag', name: 'Tag', chinese: '标签', group: '展示组件',
    description: '轻量标记内容状态，复用 Naive UI Tag 的语义色。',
    code: '<NmTag type="success">已完成</NmTag>\n<NmTag type="warning">待处理</NmTag>',
    props: [{ name: 'type', type: "'default' | 'primary' | 'info' | 'success' | 'warning' | 'error'", default: "'default'", description: '语义类型。' }, bool('round', '圆形边缘。'), bool('bordered', '显示边框。')],
    slots: [defaultSlot]
  },
  {
    id: 'divider', name: 'Divider', chinese: '分割线', group: '展示组件',
    description: '在内容之间建立轻量边界，支持文字位置和虚线。',
    code: '<NmDivider>更多内容</NmDivider>\n<NmDivider title-placement="left" dashed>分组标题</NmDivider>',
    props: [{ name: 'titlePlacement', type: "'left' | 'center' | 'right'", default: "'center'", description: '文字位置。' }, bool('dashed', '虚线模式。')],
    slots: [defaultSlot]
  },
  {
    id: 'empty', name: 'Empty', chinese: '空状态', group: '展示组件',
    description: '用清晰说明与下一步操作填补空白，默认使用 Lucide Inbox 图标。',
    code: '<NmEmpty description="还没有收藏">\n  <template #extra><NmButton type="primary" @click="browse">去发现</NmButton></template>\n</NmEmpty>',
    props: [text('description', '空状态说明。', "'暂无数据'")],
    slots: [{ name: 'icon', type: '—', description: '自定义图标。' }, { name: 'extra', type: '—', description: '额外操作。' }]
  },
  {
    id: 'loading', name: 'Loading', chinese: '加载', group: '展示组件',
    description: '轻量的 Lucide 旋转图标与状态提示。尊重减少动态效果偏好，使用 role=status。',
    code: '<NmLoading label="正在加载内容" />',
    props: [text('label', '状态提示。', "'加载中'"), number('size', '图标尺寸。', '22')],
    slots: [defaultSlot]
  },
  {
    id: 'search', name: 'Search', chinese: '搜索', group: '表单组件',
    description: '触控友好的搜索框与清空按钮。Enter 触发搜索，中文输入法组合输入期间不触发。',
    code: "const keyword = ref('')\n\n<NmSearch v-model:value=\"keyword\" placeholder=\"搜索组件\" @search=\"search\" />",
    props: [{ name: 'value', type: 'string', description: '必填，搜索文本。' }, text('label', '输入框可访问名称。', "'搜索'"), text('placeholder', '占位提示。', "'搜索'"), bool('disabled', '禁用输入及清空。')],
    events: [valueEvent, { name: 'search', type: '(value: string) => void', description: 'Enter 确认当前文本。' }, { name: 'clear', type: '() => void', description: '清空按钮点击，同时更新值为字符串空值。' }]
  },
  {
    id: 'field', name: 'Field', chinese: '输入项', group: '表单组件',
    description: '可访问的标签、输入与就近错误提示。复用 Naive UI Input，支持文本、密码和多行输入。',
    code: "const name = ref('')\n\n<NmField v-model:value=\"name\" label=\"昵称\" placeholder=\"输入你的昵称\" required />\n<NmField value=\"\" label=\"手机号\" error=\"请输入有效手机号\" />",
    props: [{ name: 'value', type: 'string', description: '必填，输入值。' }, text('label', '必填，输入标签。'), text('id', '原生输入 ID；默认自动生成 SSR 安全 ID。'), { name: 'type', type: "'text' | 'password' | 'textarea' | 'number' | 'tel'", default: "'text'", description: '输入类型。number / tel 只切换移动键盘，值仍为字符串。' }, text('placeholder', '占位提示。'), bool('disabled', '禁止输入。'), bool('readonly', '只读。'), bool('required', '显示必填标记与原生 required。'), text('error', '错误信息，优先于 hint。'), text('hint', '辅助说明。'), { name: 'inputProps', type: 'InputHTMLAttributes', description: '传递 name、autocomplete、inputmode 等原生输入属性。' }, text('path', '在 NmForm 中的校验字段路径；规则错误显示在输入框下方。')],
    events: [valueEvent, { name: 'blur', type: '(event: FocusEvent) => void', description: '失焦时触发。' }],
    slots: [{ name: 'prefix', type: '—', description: '输入前缀。' }, { name: 'suffix', type: '—', description: '输入后缀。' }],
    note: '组件负责呈现错误，不内置验证规则。可由应用传入 error，或设置 path 交给 NmForm 校验；error 优先于规则错误。'
  },
  {
    id: 'switch', name: 'Switch', chinese: '开关', group: '表单组件',
    description: '沿用 Naive UI Switch 的状态与加载反馈，扩展触控区域。',
    code: "const enabled = ref(true)\n\n<NmSwitch v-model:value=\"enabled\" label=\"接收通知\" />",
    props: [bool('value', '必填，当前状态。', '—'), text('label', '必填，可访问名称。'), bool('disabled', '禁止修改。'), bool('loading', '加载中时禁止修改。')],
    events: [valueEvent]
  },
  {
    id: 'checkbox', name: 'Checkbox', chinese: '复选框', group: '表单组件',
    description: '用于独立的多选项，复用 Naive UI Checkbox，整行标签可点击。',
    code: "const agreed = ref(false)\n\n<NmCheckbox v-model:value=\"agreed\" label=\"我已阅读并同意条款\" />",
    props: [bool('value', '必填，是否选中。', '—'), text('label', '必填，选项文字。'), bool('disabled', '禁止修改。'), bool('indeterminate', '半选状态。')],
    events: [valueEvent], slots: [defaultSlot]
  },
  {
    id: 'radio', name: 'Radio', chinese: '单选框', group: '表单组件',
    description: '基于原生 radio 的可访问单选项，复用 Naive UI Radio。',
    code: "const delivery = ref('standard')\n\n<NmRadio :value=\"delivery === 'standard'\" label=\"标准配送\" @update:value=\"delivery = 'standard'\" />\n<NmRadio :value=\"delivery === 'express'\" label=\"快速配送\" @update:value=\"delivery = 'express'\" />",
    props: [bool('value', '必填，是否选中。', '—'), text('label', '必填，选项文字。'), bool('disabled', '禁止修改。'), text('name', '原生 radio 的分组名称。')],
    events: [valueEvent], slots: [defaultSlot],
    note: 'value 为布尔选中态。多项单选建议使用 RadioGroup。'
  },
  {
    id: 'checkbox-group', name: 'CheckboxGroup', chinese: '复选框组', group: '表单组件',
    description: '用数组管理一组多选项，可限制最多可选数量。',
    code: "const fruits = ref(['apple'])\nconst options = [{ label: '苹果', value: 'apple' }, { label: '香蕉', value: 'banana' }]\n\n<NmCheckboxGroup v-model:value=\"fruits\" :options=\"options\" label=\"水果\" />",
    props: [{ name: 'value', type: '(string | number)[]', description: '必填，已选值。' }, { name: 'options', type: 'SelectionOption[]', description: '必填，含 label、value、可选 disabled；value 需唯一。' }, text('label', '选项组的可访问名称。'), number('max', '最多可选数量，达到后禁用未选项。', '—'), bool('disabled', '禁用整组。')],
    events: [valueEvent]
  },
  {
    id: 'radio-group', name: 'RadioGroup', chinese: '单选框组', group: '表单组件',
    description: '用单个值管理一组单选项，自动共享原生 radio 名称。',
    code: "const delivery = ref('standard')\nconst options = [{ label: '标准配送', value: 'standard' }, { label: '快速配送', value: 'express' }]\n\n<NmRadioGroup v-model:value=\"delivery\" :options=\"options\" label=\"配送方式\" />",
    props: [{ name: 'value', type: 'string | number | null', description: '必填，已选值。' }, { name: 'options', type: 'SelectionOption[]', description: '必填，含 label、value、可选 disabled。' }, text('label', '选项组的可访问名称。'), text('name', '原生 radio 名称，默认自动生成。'), bool('disabled', '禁用整组。')],
    events: [valueEvent]
  },
  {
    id: 'tabs', name: 'Tabs', chinese: '标签页', group: '导航组件',
    description: '页面内顶部标签页，支持方向键与可选的左右滑动切换。',
    code: "const tab = ref('all')\nconst items = [{ name: 'all', label: '全部' }, { name: 'done', label: '已完成' }]\n\n<NmTabs v-model:value=\"tab\" :items=\"items\" swipeable>\n  <template #default=\"{ name }\">当前：{{ name }}</template>\n</NmTabs>",
    props: [{ name: 'value', type: 'string | number', description: '必填，当前标签，必须匹配某个 item.name。' }, { name: 'items', type: 'TabsItem[]', description: '必填，含 name、label、可选 badge / disabled。' }, text('label', '标签栏的可访问名称。'), bool('swipeable', '在内容区左右滑动切换。')],
    events: [valueEvent, { name: 'change', type: '(value) => void', description: '请求切换标签时触发。' }],
    slots: [{ name: 'default', type: '{ name: string | number }', description: '只渲染当前标签的内容。' }]
  },
  {
    id: 'swipe-cell', name: 'SwipeCell', chinese: '滑动单元格', group: '基础组件',
    description: '左右滑动露出操作按钮，也可用方向键打开、Esc 关闭。',
    code: "const open = ref<'left' | 'right' | null>(null)\n\n<NmSwipeCell v-model:value=\"open\">\n  <NmCell title=\"订单\" />\n  <template #right><NmButton type=\"error\" @click=\"remove\">删除</NmButton></template>\n</NmSwipeCell>",
    props: [{ name: 'value', type: "'left' | 'right' | null", description: '必填，当前露出的一侧。' }, bool('disabled', '禁止手势和键盘打开。'), text('label', '可访问名称。')],
    events: [{ ...valueEvent, description: '滑动、键盘、点击内容或点击操作时请求更新。' }],
    slots: [defaultSlot, { name: 'left', type: '—', description: '右滑露出的操作。' }, { name: 'right', type: '—', description: '左滑露出的操作。' }]
  },
  {
    id: 'image-preview', name: 'ImagePreview', chinese: '图片预览', group: '反馈组件',
    description: '全屏看图，支持左右切换、双指缩放和双击缩放。',
    code: "const show = ref(false)\nconst index = ref(0)\n\n<NmImagePreview v-model:show=\"show\" v-model:index=\"index\" :images=\"images\" />",
    props: [bool('show', '必填，受控显示。', '—'), { name: 'images', type: 'string[]', description: '必填，图片地址。' }, number('index', '必填，当前图片下标。', '—'), bool('loop', '首尾循环切换。', 'true'), bool('closeOnEsc', 'Esc 关闭。', 'true'), bool('lockScroll', '锁定页面滚动。', 'true'), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }, number('zIndex', '层级。', '—')],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '请求关闭。' }, { name: 'update:index', type: '(index: number) => void', description: '请求切换图片。' }]
  },
  {
    id: 'time-picker', name: 'TimePicker', chinese: '时间选择器', group: '高级组件',
    description: '基于 Picker 的时、分（可选秒）滚动选择。',
    code: "const time = ref<string | null>('09:30')\n\n<NmTimePicker v-model:value=\"time\" min=\"09:00\" max=\"18:00\" @confirm=\"save\" />",
    props: [{ name: 'value', type: 'string | null', description: '必填，HH:mm；showSeconds 时为 HH:mm:ss。' }, bool('showSeconds', '显示秒列。'), text('min', '最早时间，格式同 value。', "'00:00'"), text('max', '最晚时间，格式同 value。', "'23:59'"), text('defaultTime', '空值时显示的时间，默认当前时间。'), text('title', '工具栏标题。', "'选择时间'"), bool('showToolbar', '显示工具栏。', 'true'), bool('disabled', '禁止修改和确认。')],
    events: [valueEvent, { name: 'confirm', type: '(value: string) => void', description: '确认时间。' }, { name: 'cancel', type: '() => void', description: '取消。' }]
  },
  {
    id: 'sticky', name: 'Sticky', chinese: '吸顶容器', group: '基础组件',
    description: '基于 CSS sticky 的吸顶容器，进入或离开吸顶状态时通知应用。',
    code: '<NmSticky :offset-top="0" @change="fixed = $event">\n  <NmButton type="primary">吸顶按钮</NmButton>\n</NmSticky>',
    props: [number('offsetTop', '吸顶时距离顶部的距离，单位 px。', '0'), number('zIndex', '层级。', '10'),     { name: 'scrollTarget', type: 'HTMLElement | string', description: '滚动容器或选择器，用于判断吸顶状态；默认最近的滚动父级或视口。' }],
    events: [{ name: 'change', type: '(fixed: boolean) => void', description: '吸顶状态变化。' }],
    slots: [defaultSlot],
    note: 'CSS sticky 只在父元素范围内生效，父级设置 overflow: hidden 会使其失效。'
  },
  {
    id: 'index-bar', name: 'IndexBar', chinese: '索引栏', group: '数据组件',
    description: '分组列表与右侧字母索引，支持点击和上下拖动定位。',
    code: '<NmIndexBar :indexes="[\'A\', \'B\']" height="360px">\n  <template #default="{ index }">\n    <NmCell v-for="name in contacts[index]" :key="name" :title="name" />\n  </template>\n</NmIndexBar>',
    props: [{ name: 'indexes', type: 'string[]', description: '必填，分组索引，需唯一。' }, text('height', '组件高度，内部滚动。', "'360px'")],
    events: [{ name: 'change', type: '(index: string) => void', description: '当前分组变化。' }],
    slots: [{ name: 'default', type: '{ index: string }', description: '渲染对应分组内容。' }]
  },
  {
    id: 'notice-bar', name: 'NoticeBar', chinese: '通知栏', group: '反馈组件',
    description: '页面内的提示条，支持关闭和长文本滚动。',
    code: '<NmNoticeBar v-model:show="show" text="系统将于今晚维护" closable scrollable />',
    props: [text('text', '必填，通知内容。'), bool('show', '受控显示。', 'true'), bool('closable', '显示关闭按钮。'), bool('scrollable', '文本超出时滚动，否则换行。减少动画偏好下改为换行。'), number('speed', '滚动速度，px/s。', '50')],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '请求关闭。' }, { name: 'close', type: '() => void', description: '点击关闭。' }],
    slots: [{ name: 'icon', type: '—', description: '自定义左侧图标。' }]
  },
  {
    id: 'dropdown-menu', name: 'DropdownMenu', chinese: '下拉菜单', group: '导航组件',
    description: '列表页常用的筛选与排序菜单。',
    code: "const value = ref({ sort: 'default' })\nconst items = [{ name: 'sort', label: '排序', options: [{ label: '默认排序', value: 'default' }] }]\n\n<NmDropdownMenu v-model:value=\"value\" :items=\"items\" />",
    props: [{ name: 'items', type: 'DropdownMenuItem[]', description: '必填，含 name、label、options、可选 disabled。' }, { name: 'value', type: 'Record<string, string | number>', description: '必填，按 name 保存已选值。' }, number('zIndex', '展开时层级。', '20')],
    events: [valueEvent, { name: 'change', type: '(name: string, value) => void', description: '选择变化。' }]
  },
  {
    id: 'floating-button', name: 'FloatingButton', chinese: '浮动按钮', group: '基础组件',
    description: '固定在屏幕角落的主要操作按钮，可拖动。',
    code: '<NmFloatingButton label="新建" draggable @click="create" />',
    props: [text('label', '必填，可访问名称。'), { name: 'placement', type: "'bottom-right' | 'bottom-left'", default: "'bottom-right'", description: '初始位置。' }, number('gap', '距离侧边，px。', '16'), number('bottom', '距离底部，px。', '80'), bool('draggable', '允许拖动，限制在视口内。'), bool('disabled', '禁用。'), number('zIndex', '层级。', '50')],
    events: [{ name: 'click', type: '(event: MouseEvent) => void', description: '点击；拖动结束不会触发。' }],
    slots: [{ name: 'default', type: '—', description: '自定义图标，默认加号。' }]
  },
  {
    id: 'number-keyboard', name: 'NumberKeyboard', chinese: '数字键盘', group: '表单组件',
    description: '固定在底部的自定义数字键盘，适合金额和验证码输入。',
    code: "const amount = ref('')\nconst show = ref(false)\n\n<NmNumberKeyboard v-model:show=\"show\" v-model:value=\"amount\" extra-key=\".\" :maxlength=\"10\" />",
    props: [bool('show', '必填，受控显示。', '—'), text('value', '必填，当前内容。'), text('extraKey', "左下角按键，如 '.' 或 'X'；小数点只能输入一次。"), number('maxlength', '最大长度。', '—'), text('title', '键盘标题。'), text('closeText', '关闭按钮文字。', "'完成'"), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }, number('zIndex', '层级。', '2000')],
    events: [valueEvent, { name: 'update:show', type: '(show: boolean) => void', description: '请求收起。' }, { name: 'input', type: '(key: string) => void', description: '按下字符键。' }, { name: 'delete', type: '() => void', description: '按下删除键。' }, { name: 'close', type: '() => void', description: '点击关闭。' }]
  },
  {
    id: 'password-input', name: 'PasswordInput', chinese: '密码输入格', group: '表单组件',
    description: '支付密码与验证码的分格展示，可配合 NumberKeyboard，也接受实体键盘。',
    code: '<NmPasswordInput v-model:value="password" label="支付密码" @focus="show = true" @complete="submit" />\n<NmNumberKeyboard v-model:show="show" v-model:value="password" :maxlength="6" />',
    props: [text('value', '必填，已输入内容。'), number('length', '格数。', '6'), bool('mask', '以圆点掩盖内容。', 'true'), text('label', '可访问名称。', "'密码'"), text('error', '错误信息。'), text('hint', '辅助说明。'), bool('disabled', '禁用。')],
    events: [valueEvent, { name: 'complete', type: '(value: string) => void', description: '输入满格。' }, { name: 'focus', type: '() => void', description: '获得焦点，可用于打开键盘。' }, { name: 'blur', type: '() => void', description: '失去焦点。' }]
  },
  {
    id: 'submit-bar', name: 'SubmitBar', chinese: '提交栏', group: '导航组件',
    description: '订单合计与提交按钮。',
    code: '<NmSubmitBar :price="199" button-text="结算" @submit="pay">\n  <NmCheckbox v-model:value="all" label="全选" />\n</NmSubmitBar>',
    props: [number('price', '合计金额（元），省略则不显示。', '—'), text('label', '金额说明。', "'合计：'"), text('currency', '货币符号。', "'¥'"), number('decimals', '小数位。', '2'), text('buttonText', '按钮文字。', "'提交订单'"), text('tip', '上方提示。'), bool('disabled', '禁用提交。'), bool('loading', '提交中。'), bool('safeArea', '适配底部安全区。', 'true')],
    events: [{ name: 'submit', type: '() => void', description: '点击提交按钮。' }],
    slots: [defaultSlot, { name: 'tip', type: '—', description: '自定义提示。' }],
    note: '组件不负责固定定位，应用自行控制布局。'
  },
  {
    id: 'form', name: 'Form', chinese: '表单校验', group: '表单组件',
    description: 'NmForm 与 NmFormItem 封装 Naive UI 表单校验，标签置顶，适合窄屏。',
    code: "const model = reactive({ name: '' })\nconst rules = { name: { required: true, message: '请输入姓名' } }\n\n<NmForm :model=\"model\" :rules=\"rules\" @submit=\"save\">\n  <NmField v-model:value=\"model.name\" path=\"name\" label=\"姓名\" />\n  <NmButton native-type=\"submit\" type=\"primary\" block>提交</NmButton>\n</NmForm>",
    props: [{ name: 'model', type: 'Record<string, unknown>', description: 'NmForm 必填，表单数据。' }, { name: 'rules', type: 'FormRules', description: 'Naive UI 校验规则。' }, bool('disabled', '禁用表单内的 Naive 控件。'), text('path', 'NmFormItem：校验字段路径。'), text('label', 'NmFormItem：标签。'), bool('required', 'NmFormItem：显示必填标记；默认按规则判断。')],
    events: [{ name: 'submit', type: '() => void', description: '原生提交且校验通过。' }, { name: 'failed', type: '(errors: FormValidationError[]) => void', description: '原生提交但校验未通过。' }],
    slots: [defaultSlot],
    methods: [{ name: 'validate()', type: '() => Promise<boolean>', description: '校验并返回是否通过。' }, { name: 'restoreValidation()', type: '() => void', description: '清除校验状态。' }],
    note: 'NmFormItem 内放 Naive UI 控件或 NmSlider、NmRate。NmField 自带标签和错误提示，直接放在 NmForm 中并设置 path，不要嵌套在 NmFormItem 中。'
  },
  {
    id: 'slider', name: 'Slider', chinese: '滑块', group: '表单组件',
    description: '加大触控区域的 Naive UI 滑块，支持区间。',
    code: '<NmSlider v-model:value="volume" label="音量" show-value />\n<NmSlider v-model:value="price" label="价格" range :max="1000" />',
    props: [{ name: 'value', type: 'number | [number, number]', description: '必填；range 时为两个值。' }, text('label', '必填，可访问名称。'), number('min', '最小值。', '0'), number('max', '最大值。', '100'), number('step', '步长。', '1'), bool('range', '区间选择。'), bool('disabled', '禁用。'), bool('showValue', '右侧显示当前值。')],
    events: [valueEvent]
  },
  {
    id: 'rate', name: 'Rate', chinese: '评分', group: '表单组件',
    description: '星级评分，补充了键盘操作。',
    code: '<NmRate v-model:value="score" label="服务评分" allow-half clearable />',
    props: [number('value', '必填，当前分值。', '—'), text('label', '必填，可访问名称。'), number('count', '星数。', '5'), bool('allowHalf', '允许半星。'), bool('clearable', '再次点击清零。'), bool('readonly', '只读。'), bool('disabled', '禁用。')],
    events: [valueEvent]
  },
  {
    id: 'cascader', name: 'Cascader', chinese: '级联选择', group: '高级组件',
    description: '逐级列表选择，适合省市区等层级数据，可放入 Popup。',
    code: '<NmCascader v-model:value="area" :options="options" @finish="close" />',
    props: [{ name: 'options', type: 'CascaderOption[]', description: '必填，含 label、value、可选 disabled / children；同级 value 唯一。' }, { name: 'value', type: '(string | number)[]', description: '必填，从根到叶的路径；未选择为空数组。' },     text('placeholder', '未选层级的标签。', "'请选择'"), { name: 'load', type: '(option, path) => Promise<CascaderOption[]>', description: '按需加载下级。无 children 且未标记 leaf 的选项点击时加载；返回空数组视为叶子。' }],
        events: [valueEvent, { name: 'change', type: '(path) => void', description: '任一层级被点击。' }, { name: 'finish', type: '(value, options: CascaderOption[]) => void', description: '选中叶子节点。' }, { name: 'loadError', type: '(error: unknown, option: CascaderOption) => void', description: '加载下级失败，列表内提供重试。' }]
  },
  {
    id: 'progress', name: 'Progress', chinese: '进度条', group: '展示组件',
    description: '线形与环形进度。',
    code: '<NmProgress :percentage="60" label="上传进度" />\n<NmProgress :percentage="75" label="完成度" type="circle" />',
    props: [number('percentage', '必填，0–100，超出时截断。', '—'), text('label', '必填，可访问名称。'), { name: 'type', type: "'line' | 'circle'", default: "'line'", description: '样式。' }, { name: 'status', type: "'default' | 'success' | 'error' | 'warning' | 'info'", default: "'default'", description: '状态色。' }, bool('showIndicator', '显示数值。', 'true')]
  },
  {
    id: 'steps', name: 'Steps', chinese: '步骤条', group: '展示组件',
    description: '展示流程进度，默认纵向。',
    code: "const items = [{ title: '下单' }, { title: '发货', description: '仓库处理中' }]\n\n<NmSteps :items=\"items\" :current=\"2\" />",
    props: [{ name: 'items', type: 'StepsItem[]', description: '必填，含 title、可选 description。' }, number('current', '必填，当前步骤，从 1 开始。', '—'), { name: 'direction', type: "'vertical' | 'horizontal'", default: "'vertical'", description: '方向。' }, { name: 'status', type: "'process' | 'finish' | 'error' | 'wait'", default: "'process'", description: '当前步骤状态。' }]
  },
  {
    id: 'collapse', name: 'Collapse', chinese: '折叠面板', group: '展示组件',
    description: '按需展开内容，支持手风琴模式。',
    code: "const open = ref(['delivery'])\nconst items = [{ name: 'delivery', title: '配送说明' }]\n\n<NmCollapse v-model:value=\"open\" :items=\"items\" accordion>\n  <template #default=\"{ name }\">{{ content[name] }}</template>\n</NmCollapse>",
    props: [{ name: 'items', type: 'CollapseItem[]', description: '必填，含 name、title、可选 disabled。' }, { name: 'value', type: '(string | number)[]', description: '必填，已展开项。' }, bool('accordion', '同时只展开一项。')],
    events: [valueEvent],
    slots: [{ name: 'default', type: '{ name: string | number }', description: '渲染对应面板内容。' }]
  },
  {
    id: 'skeleton', name: 'Skeleton', chinese: '骨架屏', group: '展示组件',
    description: '内容加载前的占位。',
    code: '<NmSkeleton :loading="loading" avatar :rows="2">\n  <NmCell title="内容" />\n</NmSkeleton>',
    props: [bool('loading', '必填，显示占位。', '—'), number('rows', '段落行数。', '3'), bool('avatar', '显示头像占位。'), bool('title', '显示标题占位。', 'true'), text('label', '可访问名称。', "'内容加载中'")],
    slots: [{ name: 'default', type: '—', description: '加载完成后的内容。' }]
  },
  {
    id: 'stepper', name: 'Stepper', chinese: '步进器', group: '表单组件',
    description: '44px 加减操作、手动输入与键盘上下键。支持小数步长、上下限及显式无效输入事件。',
    code: "const count = ref(1)\n\n<NmStepper v-model:value=\"count\" :min=\"0\" :max=\"10\" label=\"数量\" @invalid=\"handleInvalid\" />",
    props: [number('value', '必填，有限数值。', '—'), number('min', '最小值。', '0'), number('max', '最大值。', 'Infinity'), number('step', '正数步长。', '1'), bool('disabled', '禁止所有交互。'), bool('readonly', '只读，禁止输入与加减。'), text('label', '输入与按钮的可访问名称。', "'数量'")],
    events: [valueEvent, { name: 'invalid', type: '(input: string) => void', description: '空值、非有限数字或运算溢出；保留受控值，应用负责提示用户。' }],
    note: '非法 value、非正 step 或错误 min/max 配置会抛出明确错误。手动输入按范围截断；加减运算保留 15 位有效数字以消除常见小数误差。'
  }
]

export const groups = [...new Set(components.map(item => item.group))]

export const installCode = `# 在本工作区安装依赖并启动文档
# 环境：Node.js >= 20.19（或 >= 22.12），pnpm 10
pnpm install
pnpm dev

# 验证与构建
pnpm lint
pnpm test
pnpm typecheck
pnpm build`

export const pagesCode = `# 仅构建、预览文档，不发布 npm 包
pnpm build:docs
pnpm preview:docs

# 本地模拟仓库子路径，替换 your-repo 为实际路径
VITE_BASE_PATH=/your-repo/ pnpm build:docs
VITE_BASE_PATH=/your-repo/ pnpm preview:docs

# 默认预览地址，端口以命令输出为准
# http://127.0.0.1:4173/your-repo/#guide`

export const publishCode = `# 若 npm 包尚未创建，先手动发布一次（需包名权限和 2FA）
pnpm --filter naive-mobile build
npm login --registry=https://registry.npmjs.org
cd packages/mobile
npm publish --access public --registry=https://registry.npmjs.org
cd ../..

# 配置 Trusted Publisher 后，后续发布先提高子包版本
# 修改 packages/mobile/package.json 的 version，并在 CHANGELOG.md 记录变更
# 提交后创建与版本完全匹配的标签（将 x.y.z 换成实际版本）
git tag vx.y.z
git push origin vx.y.z

# 仅验证：Actions → Publish npm Package → Run workflow
# 保持 dry_run=true，不会实际发布`

export const usageCode = `import { NmConfigProvider, NmButton } from 'naive-mobile'
import 'naive-mobile/style.css'

<NmConfigProvider>
  <NmButton type="primary">开始使用</NmButton>
</NmConfigProvider>`

export const individualCode = `// 单组件路径导入（默认导出）
import NmButton from 'naive-mobile/components/Button'
import NmConfigProvider from 'naive-mobile/components/ConfigProvider'
import 'naive-mobile/style.css'`

export const resolverCode = `// vite.config.ts，需安装 unplugin-vue-components
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { NaiveMobileResolver } from 'naive-mobile/resolver'

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [NaiveMobileResolver()] })]
})`

export const imperativeCode = `// App.vue
<NmConfigProvider>
  <NmToastProvider>
    <NmDialogProvider>
      <Page />
    </NmDialogProvider>
  </NmToastProvider>
</NmConfigProvider>

// Page.vue <script setup>
import { useNmDialog, useToast } from 'naive-mobile'

const dialog = useNmDialog()
const toast = useToast()

async function remove() {
  if (await dialog.confirm({ title: '删除订单？' })) toast.success('已删除')
}`

export const themeCode = `import { darkTheme, NConfigProvider } from 'naive-ui'
import { NmConfigProvider, NmCell } from 'naive-mobile'

<NConfigProvider
  :theme="darkTheme"
  :theme-overrides="{ common: { primaryColor: '#be185d' } }"
>
  <NmConfigProvider>
    <NmCell title="自动继承 Naive UI 的主题" />
  </NmConfigProvider>
</NConfigProvider>`
