<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAuditLogStore } from '@/stores/auditLog'
import type { AuditAction, AuditEntry } from '@/types/helpdesk'

const { t, locale } = useI18n()
const store = useAuditLogStore()

const ACTIONS: AuditAction[] = [
  'user.role_changed',
  'user.deactivated',
  'user.reactivated',
  'invitation.issued',
  'invitation.revoked',
  'invitation.accepted',
  'inbox.created',
  'inbox.updated',
  'inbox.deleted',
  'tag.deleted',
  'tag.merged',
  'conversation.merged',
  'business_hours.updated',
  'tenant.profile_updated',
  'canned_response.promoted',
  'canned_response.deleted',
]

onMounted(() => {
  void store.load()
})

/**
 * Absolute, to the second, and never relative.
 *
 * "3 days ago" is friendlier and useless here: the entire point of the screen
 * is reconstructing a sequence, and two entries written in the same request
 * share a timestamp to the second — which is why the API breaks that tie by id
 * and the list preserves the order it was given.
 */
function formatTime(value: string): string {
  return new Date(value).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'medium' })
}

/**
 * Action values are dotted and snake_cased; message keys cannot be.
 *
 * vue-i18n resolves a key by splitting it on dots, so 'user.role_changed' as a
 * literal key is looked up as actions → user → role_changed and never found.
 * The messages are keyed in camelCase and converted here instead.
 */
function keyFor(action: string): string {
  return action.replace(/[._](\w)/g, (_match, character: string) => character.toUpperCase())
}

/**
 * An unrecognised action renders as its own value rather than blank. The list
 * here is kept in step with the API by hand, so the failure mode when it drifts
 * should be an ugly row, not a missing one.
 */
function labelFor(action: string): string {
  const key = `admin.auditLog.actions.${keyFor(action)}`
  const label = t(key)

  return label === key ? action : label
}

/** meta is heterogeneous by design, so it is shown as it is rather than parsed. */
function metaPairs(entry: AuditEntry): Array<[string, string]> {
  if (!entry.meta) return []

  return Object.entries(entry.meta).map(([key, value]) => [
    key,
    Array.isArray(value) ? (value.length ? value.join(', ') : '—') : String(value),
  ])
}

const showing = computed(() =>
  t('admin.auditLog.showing', { count: store.entries.length, total: store.total }),
)
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('admin.auditLog.title') }}</h1>
      <p class="muted hint">{{ $t('admin.auditLog.hint') }}</p>

      <label class="filter">
        {{ $t('admin.auditLog.filter') }}
        <select
          :value="store.action"
          @change="store.filterBy(($event.target as HTMLSelectElement).value as AuditAction | '')"
        >
          <option value="">{{ $t('admin.auditLog.all') }}</option>
          <option v-for="action in ACTIONS" :key="action" :value="action">
            {{ labelFor(action) }}
          </option>
        </select>
      </label>

      <p v-if="store.error" class="error">{{ store.error }}</p>
      <p v-if="store.loading && store.entries.length === 0" class="muted">
        {{ $t('common.loading') }}
      </p>
      <p v-else-if="store.entries.length === 0" class="muted">{{ $t('admin.auditLog.none') }}</p>

      <template v-else>
        <ol class="entries">
          <li v-for="entry in store.entries" :key="entry.id" class="panel entry">
            <div class="row">
              <span class="action">{{ labelFor(entry.action) }}</span>
              <time class="muted when" :datetime="entry.created_at">
                {{ formatTime(entry.created_at) }}
              </time>
            </div>

            <p class="muted who">
              <!-- Resolved from the live user row by the API, so an erased
                   person disappears from every entry at once. -->
              {{ entry.actor?.name ?? $t('admin.auditLog.system') }}
              <span v-if="entry.subject_type && entry.subject_id">
                {{
                  $t('admin.auditLog.subject', { type: entry.subject_type, id: entry.subject_id })
                }}
              </span>
            </p>

            <dl v-if="metaPairs(entry).length" class="meta">
              <template v-for="[key, value] in metaPairs(entry)" :key="key">
                <dt>{{ key }}</dt>
                <dd>{{ value }}</dd>
              </template>
            </dl>
          </li>
        </ol>

        <div class="footer">
          <span class="muted small">{{ showing }}</span>
          <AppButton
            v-if="store.page < store.lastPage"
            :disabled="store.loading"
            @click="store.loadMore()"
          >
            {{ store.loading ? $t('common.loading') : $t('admin.auditLog.loadMore') }}
          </AppButton>
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
/* Matching TagsView rather than inventing spacing: the admin screens share a
   heading-then-hint shape, and one drifting looks like a bug. */
.hint {
  font-size: 0.8125rem;
  margin: 0.5rem 0 1.25rem;
}

.filter {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 1rem 0;
}

/* A select won't shrink below its longest option unless told to, and the
   action labels are long enough to push the row wide. */
.filter select {
  min-width: 0;
  max-width: 20rem;
}

.entries {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.entry {
  padding: 0.75rem 1rem;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
}

.action {
  font-weight: 500;
  color: var(--color-heading);
}

.when {
  font-size: 0.85rem;
  white-space: nowrap;
}

.who {
  margin: 0.25rem 0 0;
  font-size: 0.9rem;
}

.meta {
  display: grid;
  /* minmax(0, …) so a long value wraps instead of widening the whole row. */
  grid-template-columns: auto minmax(0, 1fr);
  gap: 0.15rem 0.75rem;
  margin: 0.5rem 0 0;
  font-size: 0.85rem;
}

.meta dt {
  color: var(--color-text-muted);
}

.meta dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1rem;
}

.small {
  font-size: 0.85rem;
}
</style>
