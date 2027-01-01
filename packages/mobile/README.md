# naive-mobile

基于 Vue 3 和 [Naive UI](https://www.naiveui.com/) 的移动端组件库。沿用 Naive UI 的主题和 API 风格，补齐移动端布局与触控体验。

- 移动优先：44px 触控目标与安全区适配
- 主题与 Naive UI 一致，支持亮色和暗色
- ESM、TypeScript 类型声明、按需导入

## 安装

```sh
pnpm add naive-mobile naive-ui vue
# 或
npm install naive-mobile naive-ui vue
```

`vue`（^3.5.0）和 `naive-ui`（^2.45.3）是 peerDependencies。

## 使用

样式需要显式导入一次。

```vue
<script setup lang="ts">
import { NmConfigProvider, NmButton } from 'naive-mobile'
import 'naive-mobile/style.css'
</script>

<template>
  <NmConfigProvider>
    <NmButton type="primary">开始使用</NmButton>
  </NmConfigProvider>
</template>
```

### 按组件路径导入

每个组件也可以从独立路径默认导入。命名导入同样支持 tree-shaking。

```ts
import NmButton from 'naive-mobile/components/Button'
import NmConfigProvider from 'naive-mobile/components/ConfigProvider'
import 'naive-mobile/style.css'
```

### 主题

`NmConfigProvider` 接受 `theme` 和 `themeOverrides`，未传入时继承外层 `NConfigProvider`。

```vue
<script setup lang="ts">
import { darkTheme, NConfigProvider } from 'naive-ui'
import { NmConfigProvider, NmCell } from 'naive-mobile'
import 'naive-mobile/style.css'
</script>

<template>
  <NConfigProvider :theme="darkTheme" :theme-overrides="{ common: { primaryColor: '#be185d' } }">
    <NmConfigProvider>
      <NmCell title="自动继承 Naive UI 的主题" />
    </NmConfigProvider>
  </NConfigProvider>
</template>
```

### 命令式轻提示

`useToast()` 需要在 `NmToastProvider` 后代组件的 `setup` 中调用。

```vue
<!-- App.vue -->
<script setup lang="ts">
import { NmToastProvider } from 'naive-mobile'
import 'naive-mobile/style.css'
import Page from './Page.vue'
</script>

<template>
  <NmToastProvider>
    <Page />
  </NmToastProvider>
</template>
```

```vue
<!-- Page.vue -->
<script setup lang="ts">
import { NmButton, useToast } from 'naive-mobile'

const toast = useToast()
</script>

<template>
  <NmButton @click="toast.success('已保存')">保存</NmButton>
</template>
```

### 在表单中校验

`NmField` 设置 `path` 后参与 `NmForm` 校验，规则错误显示在输入框下方。

```vue
<NmForm :model="model" :rules="{ name: { required: true, message: '请输入姓名' } }" @submit="save">
  <NmField v-model:value="model.name" path="name" label="姓名" />
  <NmButton native-type="submit" type="primary" block>提交</NmButton>
</NmForm>
```

### 自动按需引入

配合 [`unplugin-vue-components`](https://github.com/unplugin/unplugin-vue-components) 可以不写 `import`：

```ts
// vite.config.ts
import Components from 'unplugin-vue-components/vite'
import { NaiveMobileResolver } from 'naive-mobile/resolver'

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [NaiveMobileResolver()] })]
})
```

样式会自动引入；已经全局引入过样式时可传 `NaiveMobileResolver({ importStyle: false })`。

## 组件

导入时组件名带 `Nm` 前缀，例如 `NmButton`。

| 分类 | 组件 |
| --- | --- |
| 基础 | ConfigProvider、Button、Icon、Cell、CellGroup、SwipeCell、Sticky、FloatingButton |
| 导航 | NavBar、TabBar、Tabs、DropdownMenu、SubmitBar |
| 展示 | Badge、Tag、Divider、Empty、Loading、Progress、Steps、Collapse、Skeleton |
| 表单 | Search、Field、Switch、Checkbox、CheckboxGroup、Radio、RadioGroup、Stepper、NumberKeyboard、PasswordInput、Form、FormItem、Slider、Rate |
| 反馈 | Popup、ActionSheet、Dialog、Toast、ToastProvider、ImagePreview、NoticeBar |
| 高级 | Picker、DatePicker、TimePicker、Calendar、Swipe、Cascader |
| 数据 | PullRefresh、InfiniteList、Upload、IndexBar |

图标使用 [`@lucide/vue`](https://lucide.dev/)。如果应用代码直接导入图标，请把它加为应用自己的依赖。
