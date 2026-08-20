<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAdminStore } from '@/stores/admin'
import type { BusinessHour } from '@/types/helpdesk'

const { t } = useI18n()
const admin = useAdminStore()

/**
 * Edited locally and saved as a whole week.
 *
 * The API replaces the entire schedule in one request, so the screen holds a
 * draft rather than writing on every keystroke. Nothing is saved until the
 * button is pressed, which also means a half-finished week never reaches the
 * server.
 */
const timezone = ref('UTC')
const draft = ref<BusinessHour[]>([])
const saving = ref(false)
const saved = ref(false)

/**
 * Every IANA zone the browser knows, rather than a list shipped with the app.
 * A hardcoded one goes stale as zones are added and renamed, and the API
 * validates against the server's list anyway — so a stale option here would
 * be rejected there rather than silently stored.
 */
const timezones = computed(() =>
  typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : [timezone.value],
)

// Sunday first, matching the API's 0-based day numbering so nothing has to be
// translated between the two.
const days = computed(() =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    label: t(`admin.businessHours.days.${day}`),
    intervals: draft.value.filter((hour) => hour.day_of_week === day),
  })),
)

onMounted(async () => {
  await admin.loadSchedule()
})

watch(
  () => admin.schedule,
  (schedule) => {
    if (!schedule) return

    timezone.value = schedule.timezone ?? 'UTC'
    // Guarded rather than assumed. This runs in a watcher, and a watcher that
    // throws takes the whole screen down — the same failure mode as an
    // uncompilable message, and just as invisible until someone opens the page.
    // Copied rather than referenced, so editing the draft doesn't mutate what
    // the server last told us and leave "unsaved" indistinguishable from
    // "saved".
    draft.value = Array.isArray(schedule.hours) ? schedule.hours.map((hour) => ({ ...hour })) : []
  },
  { immediate: true },
)

function addInterval(day: number): void {
  draft.value = [...draft.value, { day_of_week: day, opens_at: '09:00', closes_at: '17:00' }]
  saved.value = false
}

function removeInterval(interval: BusinessHour): void {
  draft.value = draft.value.filter((entry) => entry !== interval)
  saved.value = false
}

async function save(): Promise<void> {
  saving.value = true
  saved.value = await admin.saveSchedule(timezone.value, draft.value)
  saving.value = false
}

/** Surfaces the first per-interval error; the API keys them by index. */
const intervalError = computed(
  () => Object.entries(admin.errors).find(([key]) => key.startsWith('hours'))?.[1][0],
)
</script>

<template>
  <div>
    <AdminNav />

    <!-- The shared admin-page wrapper carries the padding and max width for
         every screen in this section. AdminNav sits outside it, with its own,
         which is why the two can't share a container. -->
    <main class="admin-page">
      <h1>{{ $t('admin.businessHours.title') }}</h1>

      <p v-if="admin.schedule" class="muted status">
        {{
          admin.schedule.open_now
            ? $t('admin.businessHours.openNow')
            : $t('admin.businessHours.closedNow')
        }}
      </p>

      <label class="timezone">
        {{ $t('admin.businessHours.timezone') }}
        <select v-model="timezone" @change="saved = false">
          <option v-for="zone in timezones" :key="zone" :value="zone">{{ zone }}</option>
        </select>
      </label>

      <p class="muted hint">{{ $t('admin.businessHours.timezoneHint') }}</p>

      <ul class="days">
        <li v-for="day in days" :key="day.day">
          <div class="day-name">{{ day.label }}</div>

          <div class="intervals">
            <p v-if="day.intervals.length === 0" class="muted closed">
              {{ $t('admin.businessHours.closed') }}
            </p>

            <div v-for="(interval, index) in day.intervals" :key="index" class="interval">
              <input v-model="interval.opens_at" type="time" @change="saved = false" />
              <span class="muted">–</span>
              <input v-model="interval.closes_at" type="time" @change="saved = false" />
              <button
                type="button"
                class="remove"
                :aria-label="$t('common.remove')"
                @click="removeInterval(interval)"
              >
                ×
              </button>
            </div>

            <button type="button" class="add" @click="addInterval(day.day)">
              {{ $t('admin.businessHours.addInterval') }}
            </button>
          </div>
        </li>
      </ul>

      <p v-if="intervalError" class="error">{{ intervalError }}</p>
      <p v-if="admin.errors.timezone" class="error">{{ admin.errors.timezone[0] }}</p>
      <p v-if="admin.errors.general" class="error">{{ admin.errors.general[0] }}</p>

      <div class="actions">
        <AppButton variant="primary" :disabled="saving" @click="save">
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </AppButton>
        <span v-if="saved" class="muted">{{ $t('common.saved') }}</span>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* Spacing and width come from the shared .admin-page wrapper, as on every
   other screen here. An earlier version padded this component's own root,
   which sat outside that wrapper and so moved AdminNav out of line with the
   other tabs. */
.status {
  margin-bottom: 1rem;
}

.timezone {
  display: block;
  margin-bottom: 0.25rem;
}

.timezone select {
  display: block;
  margin-top: 0.25rem;
  max-width: 22rem;
  width: 100%;
}

.hint {
  font-size: 0.8125rem;
  margin-bottom: 1.25rem;
}

.days {
  list-style: none;
  padding: 0;
  margin: 0 0 1.25rem;
}

.days > li {
  display: grid;
  /* A fixed first column so the time fields line up down the week; without it
     "Wednesday" pushes its own row out of step with the others. */
  grid-template-columns: 7rem 1fr;
  gap: 0.75rem;
  padding: 0.6rem 0;
  border-bottom: 1px solid var(--color-border);
  align-items: start;
}

.day-name {
  padding-top: 0.35rem;
}

.intervals {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.interval {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.closed {
  margin: 0;
  padding-top: 0.35rem;
}

.remove,
.add {
  border: 0;
  background: none;
  padding: 0 0.25rem;
  color: var(--color-text-dim);
  cursor: pointer;
  font-size: 0.8125rem;
}

.remove {
  font-size: 1rem;
  line-height: 1;
}

.remove:hover,
.add:hover {
  color: var(--color-heading);
}

.add {
  text-decoration: underline;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
