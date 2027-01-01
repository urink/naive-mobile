<script setup lang="ts">
import { reactive, ref } from 'vue'
import { NInput } from 'naive-ui'
import {
  NmButton, NmCascader, NmCell, NmCollapse, NmForm, NmFormItem, NmProgress, NmRate, NmSkeleton,
  NmSlider, NmSteps
} from 'naive-mobile'
import type { MobileValue } from 'naive-mobile'

defineProps<{ componentId: string }>()
const feedback = ref('')
const model = reactive({ name: '', score: 0 })
const rules = {
  name: { required: true, message: '请输入姓名', trigger: ['input', 'blur'] },
  score: { type: 'number' as const, min: 1, message: '请评分', trigger: 'change' }
}
const volume = ref<number | [number, number]>(30)
const price = ref<number | [number, number]>([200, 600])
const score = ref(3.5)
const area = ref<MobileValue[]>([])
const areas = [
  { label: '浙江', value: 'zj', children: [{ label: '杭州', value: 'hz', children: [{ label: '西湖区', value: 'xh' }, { label: '滨江区', value: 'bj' }] }, { label: '宁波', value: 'nb' }] },
  { label: '上海', value: 'sh', children: [{ label: '浦东新区', value: 'pd' }, { label: '徐汇区', value: 'xuh' }] }
]
const percentage = ref(60)
const steps = [{ title: '提交订单', description: '订单已创建' }, { title: '仓库发货', description: '正在打包' }, { title: '确认收货' }]
const current = ref(2)
const open = ref<MobileValue[]>(['delivery'])
const panels = [{ name: 'delivery', title: '配送说明' }, { name: 'service', title: '售后服务' }, { name: 'gift', title: '赠品（已结束）', disabled: true }]
const panelText: Record<string, string> = { delivery: '下单后 48 小时内发货。', service: '支持 7 天无理由退换。' }
const loading = ref(true)
</script>

<template>
  <div class="advanced-demo">
    <template v-if="componentId === 'form'">
      <NmForm :model="model" :rules="rules" @submit="feedback = '提交成功（演示）'" @failed="feedback = '请检查表单'">
        <NmFormItem label="姓名" path="name"><NInput v-model:value="model.name" placeholder="输入姓名" /></NmFormItem>
        <NmFormItem label="评分" path="score"><NmRate v-model:value="model.score" label="评分" /></NmFormItem>
        <NmButton native-type="submit" type="primary" block>提交</NmButton>
      </NmForm>
    </template>
    <template v-else-if="componentId === 'slider'">
      <NmSlider v-model:value="volume" label="音量" show-value />
      <NmSlider v-model:value="price" label="价格" range :max="1000" :step="50" show-value />
      <NmSlider :value="50" label="禁用" disabled />
    </template>
    <template v-else-if="componentId === 'rate'">
      <NmRate v-model:value="score" label="服务评分" allow-half />
      <p class="demo-caption">当前 {{ score }} 分；聚焦后可用方向键</p>
      <NmRate :value="4" label="只读评分" readonly />
    </template>
    <template v-else-if="componentId === 'cascader'">
      <NmCascader v-model:value="area" :options="areas" @finish="(value) => feedback = `已选择：${value.join(' / ')}`" />
    </template>
    <template v-else-if="componentId === 'progress'">
      <NmProgress :percentage="percentage" label="上传进度" />
      <NmProgress :percentage="percentage" label="完成度" type="circle" />
      <div class="demo-wrap">
        <NmButton @click="percentage = Math.max(0, percentage - 20)">减少</NmButton>
        <NmButton type="primary" @click="percentage = Math.min(100, percentage + 20)">增加</NmButton>
      </div>
    </template>
    <template v-else-if="componentId === 'steps'">
      <NmSteps :items="steps" :current="current" />
      <NmButton secondary @click="current = current % steps.length + 1">下一步</NmButton>
    </template>
    <template v-else-if="componentId === 'collapse'">
      <NmCollapse v-model:value="open" :items="panels">
        <template #default="{ name }"><p class="demo-caption">{{ panelText[name] }}</p></template>
      </NmCollapse>
    </template>
    <template v-else-if="componentId === 'skeleton'">
      <NmSkeleton :loading="loading" avatar :rows="2"><NmCell title="订单 1024" description="内容已加载" /></NmSkeleton>
      <NmButton secondary @click="loading = !loading">{{ loading ? '完成加载' : '重新加载' }}</NmButton>
    </template>
    <p v-if="feedback" class="demo-feedback" role="status">{{ feedback }}</p>
  </div>
</template>
