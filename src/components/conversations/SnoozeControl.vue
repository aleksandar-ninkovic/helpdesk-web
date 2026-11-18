<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import type { Conversation, SnoozePreset } from '@/types/helpdesk'

const { t, locale } = useI18n()

const props = defineProps<{ conversation: Conversation }>()

const emit = defineEmits<{
  snooze: [options: { preset?: SnoozePreset; until?: string }]
  wake: []
}>()

const open = ref(false)
const custom = ref('')

const PRESETS: Array<{ value: SnoozePreset; key: string }> = [
  { value: 'later_today', key: 'laterToday' },
  { value: 'tomorrow', key: 'tomorrow' },
  { value: 'next_week', key: 'nextWeek' },
]

const isSnoozed = computed(() => props.conversation.status === 'snoozed')

/**
 * The earliest a custom time may be, in the format datetime-local wants.
 *
 * A floor on the picker rather than only a message after the fact: the API
 * refuses a time that has passed, and being told so after choosing one is a
 * worse way to find out than not being offered it.
 */
const earliest = computed(() => {
  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)

  return now.toISOString().slice(0, 16)
})

const snoozedUntilLabel = computed(() => {
  if (!props.conversation.snoozed_until) return ''

  return t('conversations.snooze.snoozedUntil', {
    when: new Date(props.conversation.snoozed_until).toLocaleString(locale.value, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  })
})

function choose(preset: SnoozePreset): void {
  open.value = false
  emit('snooze', { preset })
}

function chooseCustom(): void {
  if (custom.value === '') return

  open.value = false

  // Sent as an instant rather than as the local string the input holds: the
  // API stores UTC, and a naive "2026-09-03T09:00" would be read as UTC and
  // land at the wrong hour for anybody not on it.
  emit('snooze', { until: new Date(custom.value).toISOString() })
  custom.value = ''
}
</script>

<template>
  <div class="snooze">
    <template v-if="isSnoozed">
      <span class="muted small">{{ snoozedUntilLabel }}</span>
      <AppButton @click="emit('wake')">{{ $t('conversations.snooze.wake') }}</AppButton>
    </template>

    <template v-else>
      <AppButton :aria-expanded="open" @click="open = !open">
        {{ $t('conversations.snooze.action') }}
      </AppButton>

      <div v-if="open" class="menu panel">
        <p class="muted small heading">{{ $t('conversations.snooze.until') }}</p>

        <button
          v-for="preset in PRESETS"
          :key="preset.value"
          type="button"
          class="preset"
          @click="choose(preset.value)"
        >
          {{ $t(`conversations.snooze.${preset.key}`) }}
        </button>

        <label class="custom">
          <span class="muted small">{{ $t('conversations.snooze.custom') }}</span>
          <input v-model="custom" type="datetime-local" :min="earliest" />
        </label>

        <AppButton variant="primary" :disabled="custom === ''" @click="chooseCustom">
          {{ $t('conversations.snooze.confirm') }}
        </AppButton>

        <p class="muted small hint">{{ $t('conversations.snooze.hint') }}</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.snooze {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  /* The toolbar's other controls are a label stacked above a select, so they
     are two rows tall and this is one. Without this the button centres against
     that taller block and floats between the label row and the select row.
     Bottom-aligning puts it on the same line as the things you actually
     click. */
  align-self: flex-end;
}

.menu {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 20;
  margin-top: 0.35rem;
  padding: 0.6rem;
  min-width: 15rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.heading {
  margin: 0 0 0.15rem;
}

/* Plain buttons rather than AppButton: these are menu rows, and a column of
   bordered buttons reads as a toolbar rather than as a list of choices. */
.preset {
  text-align: left;
  background: none;
  border: none;
  border-radius: 4px;
  padding: 0.35rem 0.45rem;
  color: var(--color-text);
  cursor: pointer;
  font: inherit;
}

.preset:hover {
  background: var(--color-background-mute);
}

.custom {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  margin-top: 0.35rem;
}

.hint {
  margin: 0.25rem 0 0;
}
</style>
