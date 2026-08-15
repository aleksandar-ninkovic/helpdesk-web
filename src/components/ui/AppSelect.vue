<script setup lang="ts">
/**
 * A labelled select bound with v-model. Options are {value,label} pairs so a
 * caller never has to render <option> itself.
 */
defineProps<{
  label: string
  options: Array<{ value: string | number; label: string }>
}>()

const model = defineModel<string | number>({ required: true })
</script>

<template>
  <label class="flex flex-col gap-1">
    <span class="muted">{{ label }}</span>
    <select v-model="model" class="field">
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </label>
</template>
