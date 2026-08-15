<script setup lang="ts">
/**
 * Two looks: `primary` for the one action a screen is about, `plain` for
 * everything else.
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
  <button :type="type" :disabled="disabled" :class="variant">
    <slot />
  </button>
</template>

<style scoped>
button {
  font-size: 0.875rem;
}

.primary {
  background: var(--brand);
  border-color: var(--brand);
  color: white;
}

.primary:hover:not(:disabled) {
  opacity: 0.9;
}
</style>
