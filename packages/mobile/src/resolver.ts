// Resolver for unplugin-vue-components. Kept free of Vue and CSS imports so it can run in a Vite config.
const components = new Set([
  'ConfigProvider', 'Button', 'Icon', 'Cell', 'CellGroup', 'NavBar', 'TabBar', 'Badge', 'Tag', 'Divider', 'Empty',
  'Loading', 'Search', 'Field', 'Switch', 'Checkbox', 'Radio', 'Stepper', 'Popup', 'ActionSheet', 'Dialog', 'Toast',
  'ToastProvider', 'Picker', 'DatePicker', 'Calendar', 'Swipe', 'PullRefresh', 'InfiniteList', 'Upload',
  'CheckboxGroup', 'RadioGroup', 'Tabs', 'SwipeCell', 'ImagePreview', 'TimePicker', 'Sticky', 'IndexBar',
  'NoticeBar', 'DropdownMenu', 'FloatingButton', 'NumberKeyboard', 'PasswordInput', 'SubmitBar', 'Form', 'FormItem',
  'Slider', 'Rate', 'Progress', 'Steps', 'Collapse', 'Skeleton', 'Cascader', 'DialogProvider'
])

export interface NaiveMobileResolverOptions {
  /** Also import the library stylesheet. Defaults to true. */
  importStyle?: boolean
}

export function NaiveMobileResolver(options: NaiveMobileResolverOptions = {}) {
  return {
    type: 'component' as const,
    resolve(name: string) {
      if (!name.startsWith('Nm') || !components.has(name.slice(2))) return
      return {
        name: 'default',
        from: `naive-mobile/components/${name.slice(2)}`,
        ...(options.importStyle === false ? {} : { sideEffects: 'naive-mobile/style.css' })
      }
    }
  }
}
