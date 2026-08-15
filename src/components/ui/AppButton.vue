<script setup lang="ts">
/**
 * Wraps the button utility clusters so templates don't repeat them. Two looks:
 * `primary` for the one action a screen is about, `plain` for everything else.
 */
withDefaults(
  defineProps<{
    variant?: 'primary' | 'plain'
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'plain', type: 'button', disabled: false },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="rounded px-3 py-1.5 text-sm transition disabled:cursor-default disabled:opacity-50"
    :class="
      variant === 'primary'
        ? 'bg-brand text-white hover:opacity-90'
        : 'border border-line bg-surface-soft text-body hover:border-line-strong'
    "
  >
    <slot />
  </button>
</template>
