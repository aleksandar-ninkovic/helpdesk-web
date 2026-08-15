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
  <label class="field-label">
    <span>{{ label }}</span>
    <select v-model="model">
      <option v-for="option in options" :key="option.value" :value="option.value">
        {{ option.label }}
      </option>
    </select>
  </label>
</template>

<style scoped>
select {
  /* Both are needed: width caps it at the column, min-width lets it go below
     its intrinsic content size instead of forcing the column wider. */
  width: 100%;
  min-width: 0;
}
</style>
