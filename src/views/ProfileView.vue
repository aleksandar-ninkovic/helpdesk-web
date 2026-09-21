<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const name = ref('')
const firstName = ref('')
const lastName = ref('')
const phone = ref('')
const emailNotifications = ref(false)
const acceptsAssignments = ref(true)
const saving = ref(false)
const saved = ref(false)
const failed = ref(false)

/**
 * Copied into a draft rather than bound to the store.
 *
 * The header renders `auth.user.name`, so binding it directly would rewrite
 * the header on every keystroke and show a name nobody has saved yet.
 */
onMounted(() => {
  name.value = auth.user?.name ?? ''
  firstName.value = auth.user?.first_name ?? ''
  lastName.value = auth.user?.last_name ?? ''
  phone.value = auth.user?.phone ?? ''
  emailNotifications.value = auth.user?.email_notifications ?? false
  // Defaults to true, matching the column: somebody who has never touched
  // this is available for work.
  acceptsAssignments.value = auth.user?.accepts_assignments ?? true
})

async function submit(): Promise<void> {
  saving.value = true
  saved.value = false
  failed.value = false

  // Empty means "not set", not "set to an empty string": the API columns are
  // nullable and a person genuinely may have one name.
  const ok = await auth.updateProfile({
    name: name.value,
    first_name: firstName.value || null,
    last_name: lastName.value || null,
    phone: phone.value || null,
    email_notifications: emailNotifications.value,
    accepts_assignments: acceptsAssignments.value,
  })

  saving.value = false
  saved.value = ok
  failed.value = !ok
}
</script>

<template>
  <main class="admin-page">
    <h1>{{ $t('profile.title') }}</h1>
    <p class="muted hint">{{ $t('profile.hint') }}</p>

    <form class="panel form" @submit.prevent="submit">
      <label class="field">
        <span class="field-label">{{ $t('profile.name') }}</span>
        <input v-model="name" type="text" required maxlength="255" />
        <span class="muted small">{{ $t('profile.nameHint') }}</span>
      </label>

      <div class="pair">
        <label class="field">
          <span class="field-label">{{ $t('profile.firstName') }}</span>
          <input v-model="firstName" type="text" maxlength="255" />
        </label>

        <label class="field">
          <span class="field-label">{{ $t('profile.lastName') }}</span>
          <input v-model="lastName" type="text" maxlength="255" />
        </label>
      </div>

      <p class="muted small">{{ $t('profile.partsHint') }}</p>

      <label class="field">
        <span class="field-label">{{ $t('profile.phone') }}</span>
        <input v-model="phone" type="tel" maxlength="32" />
        <!-- Says plainly where this does and does not go. It is the one field
             here a customer must never see. -->
        <span class="muted small">{{ $t('profile.phoneHint') }}</span>
      </label>

      <label class="check">
        <input v-model="emailNotifications" type="checkbox" />
        <span>
          {{ $t('profile.emailNotifications') }}
          <!-- Says what the default is and why, so turning it on is a choice
               rather than a discovery. -->
          <span class="muted small block">{{ $t('profile.emailNotificationsHint') }}</span>
        </span>
      </label>

      <label class="check">
        <input v-model="acceptsAssignments" type="checkbox" />
        <span>
          {{ $t('profile.acceptsAssignments') }}
          <!-- Says what turning it off does and, just as importantly, what it
               does not do: nothing already assigned moves. -->
          <span class="muted small block">{{ $t('profile.acceptsAssignmentsHint') }}</span>
        </span>
      </label>

      <div class="actions">
        <AppButton type="submit" variant="primary" :disabled="saving">
          {{ saving ? $t('common.saving') : $t('common.save') }}
        </AppButton>
        <span v-if="saved" class="muted small">{{ $t('common.saved') }}</span>
        <span v-if="failed" class="error">{{ $t('profile.failed') }}</span>
      </div>
    </form>
  </main>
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

.pair {
  display: grid;
  /* minmax(0, …) so the two inputs share the row instead of one refusing to
     shrink below its content. */
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
}

.small {
  font-size: 0.75rem;
}

.block {
  display: block;
}

.check {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.check input {
  margin-top: 0.2rem;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
