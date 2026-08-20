<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAdminStore } from '@/stores/admin'

const admin = useAdminStore()

const legalName = ref('')
const supportEmail = ref('')
const supportPhone = ref('')
const websiteUrl = ref('')
const address = ref('')
const saving = ref(false)
const saved = ref(false)

onMounted(() => {
  void admin.loadTenantProfile()
})

/**
 * Copied out of the store rather than bound to it, so an unsaved edit is never
 * mistaken for what the server holds. Guarded because a watcher that throws
 * takes the whole screen down with it.
 */
watch(
  () => admin.tenantProfile,
  (profile) => {
    if (!profile) return

    legalName.value = profile.legal_name ?? ''
    supportEmail.value = profile.support_email ?? ''
    supportPhone.value = profile.support_phone ?? ''
    websiteUrl.value = profile.website_url ?? ''
    address.value = profile.address ?? ''
  },
  { immediate: true },
)

async function submit(): Promise<void> {
  saving.value = true
  saved.value = false

  // Null rather than '' so clearing a field is "not published" rather than
  // "published as nothing", which is what a signature would then render.
  saved.value = await admin.saveTenantProfile({
    legal_name: legalName.value || null,
    support_email: supportEmail.value || null,
    support_phone: supportPhone.value || null,
    website_url: websiteUrl.value || null,
    address: address.value || null,
  })

  saving.value = false
}
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('admin.company.title') }}</h1>
      <p class="muted hint">{{ $t('admin.company.hint') }}</p>

      <form class="panel form" @submit.prevent="submit">
        <label class="field">
          <span class="field-label">{{ $t('admin.company.legalName') }}</span>
          <input v-model="legalName" type="text" maxlength="255" />
          <span class="muted small">
            {{ $t('admin.company.legalNameHint', { name: admin.tenantProfile?.name ?? '' }) }}
          </span>
        </label>

        <label class="field">
          <span class="field-label">{{ $t('admin.company.supportEmail') }}</span>
          <input v-model="supportEmail" type="email" maxlength="255" />
        </label>

        <label class="field">
          <span class="field-label">{{ $t('admin.company.supportPhone') }}</span>
          <input v-model="supportPhone" type="tel" maxlength="32" />
        </label>

        <label class="field">
          <span class="field-label">{{ $t('admin.company.website') }}</span>
          <input v-model="websiteUrl" type="url" maxlength="255" placeholder="https://" />
          <span class="muted small">{{ $t('admin.company.websiteHint') }}</span>
        </label>

        <label class="field">
          <span class="field-label">{{ $t('admin.company.address') }}</span>
          <textarea v-model="address" rows="4" maxlength="1000"></textarea>
        </label>

        <p v-if="admin.errors.general" class="error">{{ admin.errors.general[0] }}</p>
        <p v-if="admin.errors.website_url" class="error">{{ admin.errors.website_url[0] }}</p>
        <p v-if="admin.errors.support_email" class="error">{{ admin.errors.support_email[0] }}</p>

        <div class="actions">
          <AppButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? $t('common.saving') : $t('common.save') }}
          </AppButton>
          <span v-if="saved" class="muted small">{{ $t('common.saved') }}</span>
        </div>
      </form>
    </main>
  </div>
</template>

<style scoped>
.hint {
  font-size: 0.8125rem;
  margin: 0.5rem 0 1.25rem;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
  max-width: 34rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.small {
  font-size: 0.75rem;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
