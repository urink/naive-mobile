# 更新日志

## 0.9.0 - 2027-01-01

### 新增
- `NmCalendar` 支持左右滑动切换月份。
- `NmCalendar` 增加 `switchMode`：`month`（默认）、`year-month`、`none`（平铺全部月份），以及平铺时的 `height`。
- `NmDialogProvider` 与 `useNmDialog()`：以函数方式调用 `confirm`、`alert`。
- `useToast()` 增加 `info`、`warning`，`NmToast` 支持对应类型。

### 改进
- `NmPicker`、`NmDatePicker`、`NmTimePicker` 改为滚轮样式：选中行固定在中间、用上下细线标示，其余选项在渐变遮罩下滚动。

### 修复
- `NmSwipeCell` 操作按钮点击时不再出现描边。

## 0.8.0 - 2027-01-01

### 新增
- `NmField` 增加 `path` 属性，可在 `NmForm` 中参与校验。
- `NmCascader` 支持 `load` 按需加载下级选项，含加载中、失败重试和过期结果丢弃；新增 `loadError` 事件和 `CascaderOption.leaf`。
- `naive-mobile/resolver`：供 `unplugin-vue-components` 使用的按需引入解析器。
- MIT 许可证。

### 改进
- `NmSlider` 的每个滑块按钮都有可访问名称，区间模式区分最小值和最大值。

### 修复
- `NmForm` 中带原生 `required` 的输入框不再被浏览器校验拦截提交。

## 0.7.0 - 2027-01-01

### 新增
- 组件：Form、FormItem、Slider、Rate、Progress、Steps、Collapse、Skeleton、Cascader。

## 0.6.0 - 2027-01-01

### 新增
- 组件：Sticky、IndexBar、NoticeBar、DropdownMenu、FloatingButton、NumberKeyboard、PasswordInput、SubmitBar。

## 0.5.0 - 2026-12-31

### 新增
- 组件：CheckboxGroup、RadioGroup、Tabs、SwipeCell、ImagePreview、TimePicker。
- `NmField` 支持 `number` 和 `tel` 类型。
- 组件包 README。

## 0.4.0 - 2026-12-31

首个发布版本，包含 30 个组件：

- 基础与导航：ConfigProvider、Button、Icon、Cell、CellGroup、NavBar、TabBar。
- 展示：Badge、Tag、Divider、Empty、Loading。
- 表单：Search、Field、Switch、Checkbox、Radio、Stepper。
- 反馈：Popup、ActionSheet、Dialog、Toast、ToastProvider。
- 高级与数据：Picker、DatePicker、Calendar、Swipe、PullRefresh、InfiniteList、Upload。
