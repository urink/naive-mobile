<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { darkTheme } from 'naive-ui'
import { ArrowRight, Check, Code, Layers, Menu, Moon, Search, Smartphone, Sun, X } from '@lucide/vue'
import { NmConfigProvider, NmIcon, NmNavBar, NmTag } from 'naive-mobile'
import ComponentDemo from './ComponentDemo.vue'
import { components, groups, imperativeCode, individualCode, installCode, pagesCode, publishCode, resolverCode, themeCode, usageCode } from './catalog'
import packageInfo from '../../../packages/mobile/package.json'

const knownPages = new Set(['guide', 'theme', 'roadmap', ...components.map(item => item.id)])
function pageFromHash() {
  const hash = location.hash.slice(1)
  return knownPages.has(hash) ? hash : 'button'
}
const selected = ref(pageFromHash())
const dark = ref(false)
const menuOpen = ref(false)
const query = ref('')
const copied = ref(false)
const copyError = ref('')
const accent = ref('#18a058')
const phoneOverlay = ref<HTMLElement>()
const doc = computed(() => components.find(item => item.id === selected.value))
const filtered = computed(() => components.filter(item =>
  `${item.name} ${item.chinese}`.toLowerCase().includes(query.value.toLowerCase())
))
const overrides = computed(() => accent.value === '#18a058' ? undefined : {
  common: { primaryColor: accent.value, primaryColorHover: accent.value, primaryColorPressed: accent.value }
})
const currentCode = computed(() => selected.value === 'guide' ? usageCode : selected.value === 'theme' ? themeCode : doc.value?.code || '')
watch(selected, () => {
  copied.value = false
  copyError.value = ''
  window.scrollTo({ top: 0 })
})

function navigate(id: string) {
  selected.value = id
  location.hash = id
  menuOpen.value = false
}
function syncHash() {
  const hash = location.hash.slice(1)
  if (knownPages.has(hash)) selected.value = hash
}
onMounted(() => window.addEventListener('hashchange', syncHash))
onUnmounted(() => window.removeEventListener('hashchange', syncHash))

async function copyCode() {
  copyError.value = ''
  try {
    await navigator.clipboard.writeText(currentCode.value)
    copied.value = true
  } catch (error) {
    console.error('[Naive Mobile Docs] Clipboard write failed', error)
    copyError.value = '复制失败，请手动选择代码复制。'
  }
}
</script>

<template>
  <NmConfigProvider :theme="dark ? darkTheme : null" :theme-overrides="overrides">
    <div class="docs-shell" :class="{ 'docs-shell--dark': dark }">
      <a class="skip-link" href="#main-content">跳到文档正文</a>
      <header class="site-header">
        <button class="brand" aria-label="Naive Mobile 首页" @click="navigate('button')">
          <span class="brand-symbol"><NmIcon :icon="Smartphone" :size="24" /></span>
          <span>Naive <strong>Mobile</strong></span><span class="version">{{ packageInfo.version }}</span>
        </button>
        <nav class="header-nav" aria-label="文档导航">
          <button :class="{ active: !!doc }" @click="navigate('button')">组件</button>
          <button :class="{ active: selected === 'guide' }" @click="navigate('guide')">快速开始</button>
          <button :class="{ active: selected === 'roadmap' }" @click="navigate('roadmap')">路线图</button>
        </nav>
        <div class="header-actions">
          <span class="vue-label">Vue 3 · TypeScript</span>
          <button class="icon-button" :aria-label="dark ? '切换浅色主题' : '切换深色主题'" @click="dark = !dark"><NmIcon :icon="dark ? Sun : Moon" /></button>
          <button class="icon-button mobile-menu" :aria-expanded="menuOpen" aria-controls="component-sidebar" aria-label="组件菜单" @click="menuOpen = !menuOpen"><NmIcon :icon="menuOpen ? X : Menu" /></button>
        </div>
      </header>

      <button v-if="menuOpen" class="sidebar-mask" aria-label="关闭组件菜单" @click="menuOpen = false" />
      <aside id="component-sidebar" class="sidebar" :class="{ 'sidebar--open': menuOpen }">
        <label class="sidebar-search"><NmIcon :icon="Search" :size="16" /><input v-model="query" type="search" placeholder="搜索组件…" aria-label="搜索组件文档" /></label>
        <div class="sidebar-heading">开始使用</div>
        <button class="sidebar-link" :class="{ active: selected === 'guide' }" @click="navigate('guide')">安装与使用<ArrowRight :size="14" /></button>
        <button class="sidebar-link" :class="{ active: selected === 'theme' }" @click="navigate('theme')">主题定制<span class="small-dot" /></button>
        <nav aria-label="组件列表">
          <template v-for="group in groups" :key="group">
            <div v-if="filtered.some(item => item.group === group)" class="sidebar-heading">{{ group }}</div>
            <button v-for="item in filtered.filter(item => item.group === group)" :key="item.id" class="sidebar-link"
              :class="{ active: selected === item.id }" :aria-current="selected === item.id ? 'page' : undefined" @click="navigate(item.id)">
              <span>{{ item.name }} <span class="sidebar-chinese">{{ item.chinese }}</span></span>
              <span v-if="selected === item.id" class="small-dot" />
            </button>
          </template>
          <p v-if="!filtered.length" class="sidebar-empty">没有匹配的组件</p>
        </nav>
        <div class="sidebar-footer"><span class="small-dot" />{{ components.length }} 个组件 · 第八阶段</div>
      </aside>

      <main id="main-content" class="workspace" tabindex="-1">
        <div class="documentation">
          <template v-if="doc">
            <div class="breadcrumb">组件 <span>/</span> {{ doc.group }} <span>/</span> {{ doc.name }}</div>
            <div class="page-title"><h1>{{ doc.name }} <span>{{ doc.chinese }}</span></h1><NmTag type="success">API · {{ packageInfo.version }}</NmTag></div>
            <p class="page-description">{{ doc.description }}</p>
            <div class="section-title"><h2>代码演示</h2><span>LIVE EXAMPLE</span></div>
            <section class="example-card" :aria-label="`${doc.chinese}交互示例`">
              <div class="example-heading"><span><span class="small-dot" />基础用法</span><span>试着点击或输入</span></div>
              <ComponentDemo :key="doc.id" :component-id="doc.id" />
            </section>
          </template>

          <template v-else-if="selected === 'guide'">
            <div class="breadcrumb">开始使用 <span>/</span> 安装与使用</div>
            <h1>熟悉的 Naive。<br /><span class="green-text">为触控而生。</span></h1>
            <p class="page-description">基于 Vue 3、Naive UI 与 @lucide/vue 的移动端组件库。保持熟悉的 API 和视觉语言，补齐移动端布局与触控体验。</p>
            <div class="feature-grid"><div><Smartphone /><h3>移动优先</h3><p>44px 触控目标与安全区适配</p></div><div><Layers /><h3>同一套主题</h3><p>复用 NConfigProvider 的主题配置</p></div><div><Code /><h3>类型友好</h3><p>ESM、TypeScript 声明、按需导入</p></div></div>
            <h2>安装</h2><pre class="code-block">pnpm add naive-mobile naive-ui vue</pre>
            <h2>本地开发</h2><pre class="code-block">{{ installCode }}</pre>
            <p class="page-description">文档站通过 workspace 引用组件源码，组件包构建产物位于 packages/mobile/dist；可在包目录执行 pnpm pack 生成本地安装包。</p>
            <h2>在应用中使用</h2>
          </template>

          <template v-else-if="selected === 'theme'">
            <div class="breadcrumb">开始使用 <span>/</span> 主题定制</div>
            <h1>主题 <span>与 Naive UI 一致</span></h1>
            <p class="page-description">NmConfigProvider 自动读取外层 NConfigProvider 的公共主题变量。基础控件与移动专属组件共享主色、文本、背景、边框与圆角。</p>
            <section class="theme-options"><h2>试试你的主色</h2><div class="demo-wrap"><button v-for="color in ['#18a058', '#be185d', '#2563eb', '#b45309']" :key="color" class="color-option" :style="{ background: color }" :aria-label="`主色 ${color}`" :aria-pressed="accent === color" @click="accent = color"><NmIcon v-if="accent === color" :icon="Check" /></button></div><p>右侧预览与整个文档站会同步更新。明暗主题可通过右上角按钮切换。</p></section>
            <h2>继承主题</h2>
          </template>

          <template v-else-if="selected === 'roadmap'">
            <div class="breadcrumb">项目 <span>/</span> 路线图</div>
            <h1>从基础，到完整。</h1><p class="page-description">完整移动组件库分阶段交付。以下为实际进度，不将计划中的组件当作已实现功能。</p>
            <div class="roadmap">
              <section><NmTag type="success">阶段 01 · 已完成</NmTag><h2>主题、基础、导航与表单</h2><p>18 个真实组件、交互文档、类型声明与自动化测试。</p></section>
              <section><NmTag type="success">阶段 02 · 已完成</NmTag><h2>反馈与浮层</h2><p>Popup、ActionSheet、Toast、ToastProvider、Dialog 与 useToast；焦点管理、滚动锁定、异步确认与退出交互。</p></section>
              <section><NmTag type="success">阶段 03 · 已完成</NmTag><h2>高级选择与手势</h2><p>Picker 滚动选择、DatePicker 日期联动、Calendar 单选/范围与 Swipe 触控轮播。</p></section>
              <section><NmTag type="success">阶段 04 · 已完成</NmTag><h2>数据与上传</h2><p>PullRefresh 顶部刷新、InfiniteList 自动/手动加载、Upload 校验与可取消请求。</p></section>
              <section><NmTag type="success">阶段 05 · 已完成</NmTag><h2>常用移动交互</h2><p>CheckboxGroup、RadioGroup、Tabs、SwipeCell、ImagePreview、TimePicker，Field 支持 number / tel。</p></section>
              <section><NmTag type="success">阶段 06 · 已完成</NmTag><h2>页面布局与输入扩展</h2><p>Sticky、IndexBar、NoticeBar、DropdownMenu、FloatingButton、NumberKeyboard、PasswordInput、SubmitBar。</p></section>
              <section><NmTag type="success">阶段 07 · 已完成</NmTag><h2>移动端封装</h2><p>Form 表单校验、Slider、Rate、Progress、Steps、Collapse、Skeleton、Cascader。</p></section>
              <section><NmTag type="success">阶段 08 · 已完成</NmTag><h2>打磨与发布准备</h2><p>MIT 许可证、NmField 接入表单校验、滑块无障碍、级联异步加载、更新日志与 lint、按需引入解析器；选择器滚轮样式、日历切换模式、useNmDialog、信息与警告提示。</p></section>
            </div>
          </template>

          <template v-if="currentCode">
            <section class="code-section"><div class="code-heading"><span>使用示例</span><button class="copy-button" @click="copyCode"><NmIcon :icon="copied ? Check : Code" :size="15" />{{ copied ? '已复制' : '复制代码' }}</button></div><pre class="code-block"><code>{{ currentCode }}</code></pre><p v-if="copyError" role="alert">{{ copyError }}</p></section>
          </template>
          <template v-if="selected === 'guide'">
            <h2 class="import-heading">按组件路径导入</h2>
            <pre class="code-block">{{ individualCode }}</pre>
            <p class="doc-note">命名导入同样支持 tree-shaking。无论哪种导入方式，都需要显式导入全局样式。vue 和 naive-ui 是 peerDependencies，使用应用中的同一份实例。</p>
            <h2 class="import-heading">自动按需引入</h2>
            <pre class="code-block">{{ resolverCode }}</pre>
            <p class="doc-note">配置后模板中使用 Nm 组件无需手写 import，样式自动引入；已全局引入样式时可传 NaiveMobileResolver({ importStyle: false })。useToast、useNmDialog 等函数仍需手动导入。</p>
            <h2 class="import-heading">函数式调用</h2>
            <pre class="code-block">{{ imperativeCode }}</pre>
            <p class="doc-note">useToast 与 useNmDialog 需在对应 Provider 后代组件的 setup 中调用。完整 API 见 ToastProvider 与 DialogProvider。本项目使用 MIT 许可证，版本变更记录见组件包的 CHANGELOG.md。</p>
            <h2 class="import-heading">部署 GitHub Pages 文档</h2>
            <p class="page-description">在 GitHub 仓库 Settings → Pages 中，将 Source 设为 GitHub Actions。提交工作流 .github/workflows/pages.yml 后，推送 main 分支会自动部署，也可在 Actions 中手动运行 Deploy Docs。</p>
            <pre class="code-block">{{ pagesCode }}</pre>
            <p class="doc-note">工作流读取 configure-pages 的 base_path，自动适配仓库子路径、用户名站点和自定义域名；本地默认使用根路径。文档使用 hash 导航，无需 SPA 路由回退。不要提交 dist 产物，工作流会构建并上传 apps/docs/dist；文档演示不提供真实上传服务。</p>
            <h2 class="import-heading">发布 npm 组件包</h2>
            <p class="page-description">发布工作流为 .github/workflows/publish.yml。v* 标签触发真实发布；手动运行默认 dry_run=true，只验证和打包。真实手动发布仅允许仓库默认分支。稳定版本发布到 latest，预发布版本发布到 next。</p>
            <pre class="code-block">{{ publishCode }}</pre>
            <p class="doc-note">在 npm 包 Settings → Trusted Publisher 中选择 GitHub Actions，填写 GitHub 用户/组织、仓库名、文件名 publish.yml 和环境名 npm，并明确允许 npm publish。新配置须在 2 天内完成首次可信发布；首次创建包仍需手工发布。建议在 GitHub 的 npm 环境启用审批。工作流使用 OIDC，不需要 NPM_TOKEN；发布任务只使用已验证的 tarball，不执行项目脚本。不要重复发布同一个包名和版本。</p>
          </template>
          <p v-if="doc?.note" class="doc-note">{{ doc.note }}</p>
          <template v-if="doc">
            <div class="section-title api-title"><h2>API</h2><span>TYPESCRIPT READY</span></div>
            <template v-for="section in [{ title: 'Props', rows: doc.props }, { title: 'Events', rows: doc.events }, { title: 'Slots', rows: doc.slots }, { title: 'Methods', rows: doc.methods }]" :key="section.title">
              <section v-if="section.rows?.length" class="api-section">
                <h3>{{ section.title }}</h3>
                <div class="table-scroll"><table><thead><tr><th>名称</th><th>类型</th><th v-if="section.title === 'Props'">默认值</th><th>说明</th></tr></thead><tbody>
                  <tr v-for="row in section.rows" :key="row.name"><td><code>{{ row.name }}</code></td><td><code>{{ row.type }}</code></td><td v-if="section.title === 'Props'"><code>{{ row.default || '—' }}</code></td><td>{{ row.description }}</td></tr>
                </tbody></table></div>
              </section>
            </template>
          </template>
          <footer class="document-footer">Naive Mobile <span>基于 Naive UI · Made for touch</span></footer>
        </div>

        <aside class="preview-column" aria-label="移动端预览">
          <div class="preview-heading"><span><NmIcon :icon="Smartphone" :size="16" />移动端预览</span><span>触控演示</span></div>
          <div class="phone">
            <div class="phone-status" aria-hidden="true"><span>9:41</span><span class="phone-notch" /><span>••• ▰</span></div>
            <NmNavBar :title="doc ? `${doc.name} ${doc.chinese}` : 'Naive Mobile'" :safe-area="false" />
            <div class="phone-content">
              <ComponentDemo :key="`${selected}-phone`" :component-id="doc?.id || 'button'" :overlay-to="phoneOverlay" />
              <div ref="phoneOverlay" class="phone-overlays" />
            </div>
            <div class="phone-bottom" aria-hidden="true"><span /></div>
          </div>
          <p class="preview-tip">真实组件 · 可以直接交互</p>
          <div class="preview-meta"><span class="small-dot" />与桌面端共享 Naive UI 主题</div>
        </aside>
      </main>
    </div>
  </NmConfigProvider>
</template>
