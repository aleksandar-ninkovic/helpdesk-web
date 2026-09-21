<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAdminStore } from '@/stores/admin'
import type { AssignmentStrategy, Inbox } from '@/types/helpdesk'

const { t } = useI18n()

const admin = useAdminStore()

const name = ref('')
const address = ref('')
const savedSignatureFor = ref<number | null>(null)
const creating = ref(false)

onMounted(admin.loadAll)

async function create() {
  creating.value = true

  const ok = await admin.createInbox(name.value, address.value)

  if (ok) {
    name.value = ''
    address.value = ''
  }

  creating.value = false
}

/**
 * Saved on blur rather than on every keystroke: a signature is a paragraph,
 * and a request per character would be one per character.
 */
async function saveSignature(inbox: Inbox, value: string): Promise<void> {
  // Empty means "no signature", not "a signature that is blank": the column
  // is nullable and the API treats the two differently.
  const ok = await admin.setInboxSignature(inbox, value.trim() === '' ? null : value)

  savedSignatureFor.value = ok ? inbox.id : null
}

/**
 * The stored value paired with its label key, so the option list and the enum
 * cannot drift apart silently. Keyed in camelCase because vue-i18n splits a
 * key path on dots and underscores are not the convention here.
 */
const STRATEGIES: Array<{ value: AssignmentStrategy; key: string }> = [
  { value: 'manual', key: 'manual' },
  { value: 'round_robin', key: 'roundRobin' },
  { value: 'least_busy', key: 'leastBusy' },
]

function isMember(inbox: Inbox, userId: number): boolean {
  return (inbox.members ?? []).some((member) => member.id === userId)
}

/**
 * Membership is sent as the whole list, so a toggle rebuilds it rather than
 * sending a delta, which matches what the API does with it (a sync).
 */
function toggleMember(inbox: Inbox, userId: number): void {
  const current = (inbox.members ?? []).map((member) => member.id)

  const next = current.includes(userId)
    ? current.filter((id) => id !== userId)
    : [...current, userId]

  admin.setInboxMembers(inbox, next)
}

// Deactivated people can't be given new work, so they aren't offered here
// even though they remain listed on the People screen.
function staffable() {
  return admin.people.filter((person) => !person.deactivated_at)
}
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('admin.inboxes.title') }}</h1>

      <form class="create" @submit.prevent="create">
        <label class="field-label">
          <span>{{ $t('admin.inboxes.name') }}</span>
          <input
            v-model="name"
            type="text"
            required
            :placeholder="$t('admin.inboxes.namePlaceholder')"
          />
        </label>

        <label class="field-label">
          <span>{{ $t('admin.inboxes.address') }}</span>
          <input
            v-model="address"
            type="email"
            required
            :placeholder="$t('admin.inboxes.addressPlaceholder')"
          />
        </label>

        <AppButton type="submit" variant="primary" :disabled="creating || name.trim() === ''">
          {{ creating ? t('admin.inboxes.creating') : t('admin.inboxes.create') }}
        </AppButton>
      </form>

      <p v-if="admin.errors.address" class="error">{{ admin.errors.address[0] }}</p>
      <p v-else-if="admin.errors.general" class="error">{{ admin.errors.general[0] }}</p>

      <section v-for="inbox in admin.inboxes" :key="inbox.id" class="panel inbox">
        <header>
          <div>
            <strong>{{ inbox.name }}</strong>
            <span class="muted">{{ inbox.address }}</span>
          </div>
          <AppButton @click="admin.deleteInbox(inbox)">{{ $t('admin.inboxes.delete') }}</AppButton>
        </header>

        <details class="signature">
          <summary>{{ $t('admin.inboxes.signature') }}</summary>
          <p class="muted small">{{ $t('admin.inboxes.signatureHint') }}</p>
          <textarea
            :value="inbox.signature ?? ''"
            rows="4"
            maxlength="2000"
            :placeholder="$t('admin.inboxes.signaturePlaceholder')"
            @change="saveSignature(inbox, ($event.target as HTMLTextAreaElement).value)"
          ></textarea>
          <p v-if="savedSignatureFor === inbox.id" class="muted small">{{ $t('common.saved') }}</p>
        </details>

        <label class="assignment">
          <span class="muted">{{ $t('admin.inboxes.assignment') }}</span>
          <select
            :value="inbox.assignment_strategy"
            @change="
              admin.setInboxAssignmentStrategy(
                inbox,
                ($event.target as HTMLSelectElement).value as AssignmentStrategy,
              )
            "
          >
            <option v-for="strategy in STRATEGIES" :key="strategy.value" :value="strategy.value">
              {{ $t(`admin.inboxes.strategies.${strategy.key}`) }}
            </option>
          </select>
        </label>
        <p class="muted small assignment-hint">{{ $t('admin.inboxes.assignmentHint') }}</p>

        <p class="muted">{{ $t('admin.inboxes.members') }}</p>

        <div class="members">
          <label v-for="person in staffable()" :key="person.id" class="member">
            <input
              type="checkbox"
              :checked="isMember(inbox, person.id)"
              @change="toggleMember(inbox, person.id)"
            />
            {{ person.name }}
          </label>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.create {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
  margin: 1rem 0 1.5rem;
  flex-wrap: wrap;
}

.inbox {
  padding: 0.75rem 1rem;
  margin-bottom: 0.75rem;
}

.inbox header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.5rem;
}

.inbox header span {
  margin-left: 0.5rem;
}

.assignment {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

/* The select carries the longest strings on this screen, so it is given room
   rather than being allowed to stretch the panel. */
.assignment select {
  min-width: 0;
  max-width: 18rem;
}

.assignment-hint {
  margin: 0.35rem 0 0;
}

.signature {
  margin: 0.5rem 0 0.75rem;
}

.signature summary {
  cursor: pointer;
  font-size: 0.875rem;
}

.signature textarea {
  width: 100%;
  /* Without this a textarea refuses to shrink below its cols attribute and
     pushes the panel wider than the page. */
  min-width: 0;
  font-family: inherit;
}

.small {
  font-size: 0.75rem;
}

.members {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.35rem;
}

.member {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.9rem;
}

.member input {
  padding: 0;
}
</style>
