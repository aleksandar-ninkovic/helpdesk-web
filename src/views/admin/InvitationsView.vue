<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { useAdminStore } from '@/stores/admin'
import type { UserRole } from '@/types/helpdesk'

const { t } = useI18n()

const admin = useAdminStore()

const email = ref('')
const role = ref<string | number>('agent')
const sending = ref(false)

onMounted(admin.loadAll)

// Owner is absent on purpose: a tenant has exactly one, set when it was
// provisioned, and moving it is a transfer rather than an invitation.
const roleOptions = [
  { value: 'agent', label: 'Agent' },
  { value: 'admin', label: 'Admin' },
]

async function send() {
  sending.value = true

  const ok = await admin.invite(email.value, role.value as UserRole)

  if (ok) {
    email.value = ''
  }

  sending.value = false
}

function when(iso: string): string {
  return new Date(iso).toLocaleDateString()
}
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('admin.invitations.title') }}</h1>

      <form class="invite" @submit.prevent="send">
        <label class="field-label">
          <span>{{ $t('admin.invitations.email') }}</span>
          <input
            v-model="email"
            type="email"
            required
            :placeholder="$t('admin.invitations.emailPlaceholder')"
          />
        </label>

        <AppSelect v-model="role" :label="$t('admin.invitations.role')" :options="roleOptions" />

        <AppButton type="submit" variant="primary" :disabled="sending || email.trim() === ''">
          {{ sending ? t('admin.invitations.sending') : t('admin.invitations.send') }}
        </AppButton>
      </form>

      <p v-if="admin.errors.email" class="error">{{ admin.errors.email[0] }}</p>
      <p v-else-if="admin.errors.general" class="error">{{ admin.errors.general[0] }}</p>

      <h2>{{ $t('admin.invitations.pending') }}</h2>

      <p v-if="admin.invitations.length === 0" class="muted">
        {{ $t('admin.invitations.none') }}
      </p>

      <table v-else class="panel">
        <thead>
          <tr>
            <th>{{ $t('admin.invitations.email') }}</th>
            <th>{{ $t('admin.invitations.role') }}</th>
            <th>{{ $t('admin.invitations.expires') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="invitation in admin.invitations" :key="invitation.id">
            <td>{{ invitation.email }}</td>
            <td class="role">{{ invitation.role }}</td>
            <td class="muted">{{ when(invitation.expires_at) }}</td>
            <td>
              <AppButton @click="admin.revokeInvitation(invitation)">{{
                $t('admin.invitations.revoke')
              }}</AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </main>
  </div>
</template>

<style scoped>
.invite {
  display: flex;
  align-items: flex-end;
  gap: 0.75rem;
  margin: 1rem 0;
  flex-wrap: wrap;
}

h2 {
  margin-top: 2rem;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 0.75rem;
}

th,
td {
  text-align: left;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

th {
  font-size: 0.8rem;
  color: var(--color-text-dim);
  font-weight: 500;
}

.role {
  text-transform: capitalize;
}
</style>
