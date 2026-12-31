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
    id: 'picker', name: 'Picker', chinese: '滚动选择器', group: '高级组件',
    description: '受控多列选择器。44px 选项、滚动吸附与方向键选择，支持禁用项、空列、确认和取消。',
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
    description: '单选或完整日期范围选择，支持月份切换、禁用日期和键盘导航。范围中的不可选日期不会被静默跨过。',
    code: "const value = ref(null)\nconst month = ref('2027-01')\n\n<NmCalendar v-model:value=\"value\" v-model:month=\"month\" mode=\"range\"\n  min=\"2027-01-01\" max=\"2027-01-31\"\n  :disabled-date=\"date => date === '2027-01-15'\"\n  show-confirm @confirm=\"onConfirm\" @invalid=\"onInvalid\"\n/>",
    props: [
      { name: 'value', type: 'string | [string, string] | null', description: '必填，单选为日期字符串，范围为有序双日期数组，空值为 null。' },
      { name: 'mode', type: "'single' | 'range'", default: "'single'", description: '选择模式。' },
      text('month', '可选，受控展示月份 YYYY-MM；省略时组件自行管理。'),
      text('min', '最早可选日期。', "'1900-01-01'"), text('max', '最晚可选日期。', "'2100-12-31'"),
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
    note: '默认最大高度为容器的 85%，左右浮层使用容器完整高度，内容可独立滚动。手机预览指定 to 并关闭页面滚动锁；真实页面默认挂载到 body，保持锁定。'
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
    id: 'toast', name: 'Toast', chinese: '轻提示', group: '反馈组件',
    description: '非模态轻提示，不抢夺焦点或锁定滚动。支持受控显示、自动关闭、手动关闭与状态图标。',
    code: "const show = ref(false)\n\n<NmButton @click=\"show = true\">显示提示</NmButton>\n<NmToast v-model:show=\"show\" content=\"保存成功\" type=\"success\" :duration=\"3000\" closable />",
    props: [bool('show', '必填，受控显示。', '—'), text('content', '必填，提示内容。'), { name: 'type', type: "'default' | 'success' | 'error' | 'loading'", default: "'default'", description: '提示类型。' }, number('duration', '非负有限毫秒数，0 表示持续展示。', '2000'), { name: 'position', type: "'top' | 'center' | 'bottom'", default: "'center'", description: '展示位置。' }, bool('closable', '显示手动关闭按钮。'), { name: 'to', type: 'string | HTMLElement', default: 'body', description: '传送目标。' }, number('zIndex', '层级。', '3000')],
    events: [{ name: 'update:show', type: '(show: boolean) => void', description: '计时结束或手动关闭时请求关闭。' }, { name: 'close', type: "(reason: 'timeout' | 'manual') => void", description: '关闭原因。' }],
    note: '错误提示使用 role=alert，其余使用 role=status；卸载、隐藏与修改 duration 会清理旧计时器。独立 loading 类型仍使用默认 2000ms，持续加载应显式设置 duration=0。'
  },
  {
    id: 'toast-provider', name: 'ToastProvider', chinese: '轻提示管理', group: '反馈组件',
    description: '用 useToast 在后代组件中创建独立提示，支持多条堆叠、按条销毁和全部销毁。每个 Provider 独立管理自己的提示。',
    code: "// App.vue\n<NmToastProvider><Page /></NmToastProvider>\n\n// Page.vue <script setup>\nimport { useToast } from '@naive-mobile/components'\nconst toast = useToast()\nconst handle = toast.loading('正在同步') // 默认 duration=0\n// 同步结束时\nhandle.destroy()\ntoast.success('同步完成')",
    props: [{ name: 'position', type: "'top' | 'center' | 'bottom'", default: "'center'", description: '堆叠提示的位置。' }, { name: 'to', type: 'string | HTMLElement', default: 'body', description: '堆叠容器的传送目标。' }, number('zIndex', '堆叠容器的层级。', '3000')],
    methods: [
      { name: 'useToast()', type: '() => ToastApi', description: '在 Provider 后代的 setup 中调用；缺少 Provider 时抛出明确错误。' },
      { name: 'create', type: '(options: ToastOptions | string) => ToastHandle', description: '创建普通或指定类型提示，返回 id 和 destroy()。' },
      { name: 'success / error', type: "(content: string, options?: Omit<ToastOptions, 'content' | 'type'>) => ToastHandle", description: '成功/错误提示，默认 2000ms。' },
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
    props: [{ name: 'value', type: 'string', description: '必填，输入值。' }, text('label', '必填，输入标签。'), text('id', '原生输入 ID；默认自动生成 SSR 安全 ID。'), { name: 'type', type: "'text' | 'password' | 'textarea'", default: "'text'", description: '输入类型。' }, text('placeholder', '占位提示。'), bool('disabled', '禁止输入。'), bool('readonly', '只读。'), bool('required', '显示必填标记与原生 required。'), text('error', '错误信息，优先于 hint。'), text('hint', '辅助说明。'), { name: 'inputProps', type: 'InputHTMLAttributes', description: '传递 name、autocomplete、inputmode 等原生输入属性。' }],
    events: [valueEvent, { name: 'blur', type: '(event: FocusEvent) => void', description: '失焦时触发。' }],
    slots: [{ name: 'prefix', type: '—', description: '输入前缀。' }, { name: 'suffix', type: '—', description: '输入后缀。' }],
    note: '组件负责呈现错误，不内置验证规则。由应用计算 error，标签自动关联输入与错误信息。'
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
    note: 'value 为布尔选中态。多项单选使用应用层的共享值，按示例计算每项状态；本期不提供 RadioGroup。'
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
pnpm test
pnpm typecheck
pnpm build`

export const usageCode = `import { NmConfigProvider, NmButton } from '@naive-mobile/components'
import '@naive-mobile/components/style.css'

<NmConfigProvider>
  <NmButton type="primary">开始使用</NmButton>
</NmConfigProvider>`

export const individualCode = `// 单组件路径导入（默认导出）
import NmButton from '@naive-mobile/components/components/Button'
import NmConfigProvider from '@naive-mobile/components/components/ConfigProvider'
import '@naive-mobile/components/style.css'`

export const themeCode = `import { darkTheme, NConfigProvider } from 'naive-ui'
import { NmConfigProvider, NmCell } from '@naive-mobile/components'

<NConfigProvider
  :theme="darkTheme"
  :theme-overrides="{ common: { primaryColor: '#be185d' } }"
>
  <NmConfigProvider>
    <NmCell title="自动继承 Naive UI 的主题" />
  </NmConfigProvider>
</NConfigProvider>`
