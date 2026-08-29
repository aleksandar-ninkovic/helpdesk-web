<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed, onMounted } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import { useAdminStore } from '@/stores/admin'
import { useAuthStore } from '@/stores/auth'
import type { TenantUser, UserRole } from '@/types/helpdesk'

const { t } = useI18n()

const admin = useAdminStore()
const auth = useAuthStore()

onMounted(admin.loadAll)

/**
 * Coarse on purpose. The column it reads is maintained to a five-minute
 * window, so anything more precise than this would be claiming accuracy the
 * data doesn't have, and a seat's usefulness is a question about weeks, not
 * seconds.
 */
function lastSeen(iso: string | null | undefined): string {
  if (!iso) return t('common.never')

  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)

  if (days < 1) return t('admin.people.seen.today')
  if (days === 1) return t('admin.people.seen.yesterday')
  if (days < 30) return t('admin.people.seen.days', { count: days })

  return t('admin.people.seen.longAgo')
}

/** Owner is absent on purpose: a tenant has exactly one, set at provisioning. */
const roleOptions = computed(() => [
  { value: 'agent', label: t('role.agent') },
  { value: 'admin', label: t('role.admin') },
])

/**
 * Mirrors the API's authority rule so the UI doesn't offer actions that would
 * be refused. This is presentation only: the API enforces the same rule, and
 * hiding a button is not authorization.
 */
function mayManage(target: TenantUser): boolean {
  const actor = auth.user

  if (!actor || actor.id === target.id) return false
  if (target.role === 'owner') return false

  return actor.role === 'owner' || target.role === 'agent'
}

/** Only the owner may hand out admin, so agents see no role control. */
function mayChangeRole(target: TenantUser): boolean {
  return mayManage(target) && auth.user?.role === 'owner'
}

function onRoleChange(user: TenantUser, role: string | number) {
  admin.setRole(user, role as UserRole)
}
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('admin.people.title') }}</h1>
      <p v-if="admin.errors.general" class="error">{{ admin.errors.general[0] }}</p>

      <p v-if="admin.loading" class="muted">{{ $t('common.loading') }}</p>

      <table v-else class="panel">
        <thead>
          <tr>
            <th>{{ $t('admin.people.name') }}</th>
            <th>{{ $t('admin.people.email') }}</th>
            <th>{{ $t('admin.people.role') }}</th>
            <th>{{ $t('admin.people.lastSeen') }}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="person in admin.people"
            :key="person.id"
            :class="{ inactive: person.deactivated_at }"
          >
            <td>
              {{ person.name }}
              <span v-if="person.deactivated_at" class="muted">{{
                $t('admin.people.deactivated')
              }}</span>
            </td>
            <td class="muted">{{ person.email }}</td>
            <td>
              <AppSelect
                v-if="mayChangeRole(person)"
                :model-value="person.role"
                label=""
                :options="roleOptions"
                @update:model-value="onRoleChange(person, $event)"
              />
              <span v-else class="role">{{ person.role }}</span>
            </td>
            <td class="muted">{{ lastSeen(person.last_seen_at) }}</td>
            <td>
              <AppButton
                v-if="mayManage(person)"
                @click="admin.setActive(person, !!person.deactivated_at)"
              >
                {{
                  person.deactivated_at
                    ? t('admin.people.reactivate')
                    : t('admin.people.deactivate')
                }}
              </AppButton>
            </td>
          </tr>
        </tbody>
      </table>
    </main>
  </div>
</template>

<style scoped>
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}

th,
td {
  text-align: left;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
}

th {
  font-size: 0.8rem;
  color: var(--color-text-dim);
  font-weight: 500;
}

/* Deactivated people stay listed, they keep their name on history, but
   shouldn't read as active staff. */
.inactive td {
  opacity: 0.55;
}

.role {
  text-transform: capitalize;
}
</style>
