<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '@/lib/api'
import { useAuthStore } from '@/stores/auth'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'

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
    // Expired, already used, or issued by another tenant — all 404, and all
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
      name: ['Unable to accept this invitation.'],
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main v-if="loading" class="notice">
    <p>Checking invitation…</p>
  </main>

  <main v-else-if="!invitation" class="notice">
    <h1>Invitation not valid</h1>
    <p>This invitation has expired or has already been used.</p>
  </main>

  <main v-else class="auth-form">
    <h1>Join {{ invitation.tenant }}</h1>
    <p>Setting up {{ invitation.email }} as {{ invitation.role }}.</p>

    <form @submit.prevent="onSubmit">
      <label>
        Your name
        <input v-model="name" type="text" autocomplete="name" required />
      </label>
      <p v-if="errors.name" class="error">{{ errors.name[0] }}</p>

      <label>
        Password
        <input v-model="password" type="password" autocomplete="new-password" required />
      </label>
      <p v-if="errors.password" class="error">{{ errors.password[0] }}</p>

      <label>
        Confirm password
        <input
          v-model="passwordConfirmation"
          type="password"
          autocomplete="new-password"
          required
        />
      </label>

      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Joining…' : 'Join' }}
      </button>
    </form>
  </main>
</template>
