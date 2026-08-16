<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAdminStore } from '@/stores/admin'
import type { Inbox } from '@/types/helpdesk'

const admin = useAdminStore()

const name = ref('')
const address = ref('')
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

function isMember(inbox: Inbox, userId: number): boolean {
  return (inbox.members ?? []).some((member) => member.id === userId)
}

/**
 * Membership is sent as the whole list, so a toggle rebuilds it rather than
 * sending a delta — which matches what the API does with it (a sync).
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
      <h1>Inboxes</h1>

      <form class="create" @submit.prevent="create">
        <label class="field-label">
          <span>Name</span>
          <input v-model="name" type="text" required placeholder="Billing" />
        </label>

        <label class="field-label">
          <span>Address</span>
          <input v-model="address" type="email" required placeholder="billing@acme.test" />
        </label>

        <AppButton type="submit" variant="primary" :disabled="creating || name.trim() === ''">
          {{ creating ? 'Creating…' : 'Create inbox' }}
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
          <AppButton @click="admin.deleteInbox(inbox)">Delete</AppButton>
        </header>

        <p class="muted">Agents who work this inbox</p>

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
