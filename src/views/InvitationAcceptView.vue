<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/lib/api'
import { useAuthStore } from '@/stores/auth'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'

const { t } = useI18n()

interface InvitationPreview {
  email: string
  role: string
  tenant: string
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const token = String(route.params.token)
const invitation = ref<InvitationPreview | null>(null)
// null while we're still looking it up, so the form doesn't flash before we
// know whether the token is even valid.
const loading = ref(true)

const name = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errors = ref<ValidationErrors>({})
const submitting = ref(false)

onMounted(async () => {
  try {
    const { data } = await api.get<InvitationPreview>(`/api/invitations/token/${token}`)
    invitation.value = data
  } catch {
    // Expired, already used, or issued by another tenant: all 404, and all
    // mean the same thing to whoever is holding the link.
    invitation.value = null
  } finally {
    loading.value = false
  }
})

async function onSubmit() {
  errors.value = {}
  submitting.value = true

  try {
    await auth.acceptInvitation(token, name.value, password.value, passwordConfirmation.value)
    router.push({ name: 'home' })
  } catch (error) {
    errors.value = extractValidationErrors(error) ?? {
      name: [t('auth.invitation.failed')],
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main v-if="loading" class="notice">
    <p>{{ $t('auth.invitation.checking') }}</p>
  </main>

  <main v-else-if="!invitation" class="notice">
    <h1>{{ $t('auth.invitation.invalidTitle') }}</h1>
    <p>{{ $t('auth.invitation.invalidBody') }}</p>
  </main>

  <main v-else class="auth-form">
    <h1>{{ $t('auth.invitation.joinTitle', { tenant: invitation.tenant }) }}</h1>
    <p>
      {{
        $t('auth.invitation.setup', {
          email: invitation.email,
          role: $t(`role.${invitation.role}`),
        })
      }}
    </p>

    <form @submit.prevent="onSubmit">
      <label>
        {{ $t('auth.invitation.name') }}
        <input v-model="name" type="text" autocomplete="name" required />
      </label>
      <p v-if="errors.name" class="error">{{ errors.name[0] }}</p>

      <label>
        {{ $t('auth.invitation.password') }}
        <input v-model="password" type="password" autocomplete="new-password" required />
      </label>
      <p v-if="errors.password" class="error">{{ errors.password[0] }}</p>

      <label>
        {{ $t('auth.invitation.passwordConfirmation') }}
        <input
          v-model="passwordConfirmation"
          type="password"
          autocomplete="new-password"
          required
        />
      </label>

      <button type="submit" :disabled="submitting">
        {{ submitting ? t('auth.invitation.submitting') : 'Join' }}
      </button>
    </form>
  </main>
</template>
