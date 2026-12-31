<script setup lang="ts">
defineProps<{ title?: string; description?: string; inset?: boolean }>()
</script>

<template>
  <section class="nm-cell-group" :class="{ 'nm-cell-group--inset': inset }">
    <h3 v-if="title || $slots.title" class="nm-cell-group__title"><slot name="title">{{ title }}</slot></h3>
    <div class="nm-cell-group__content"><slot /></div>
    <p v-if="description" class="nm-cell-group__description">{{ description }}</p>
  </section>
</template>
