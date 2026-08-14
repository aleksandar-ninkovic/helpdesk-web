<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore, extractValidationErrors, type ValidationErrors } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const errors = ref<ValidationErrors>({})
const submitting = ref(false)

async function onSubmit() {
  errors.value = {}
  submitting.value = true

  try {
    await auth.login(email.value, password.value)
    router.push({ name: 'home' })
  } catch (error) {
    errors.value = extractValidationErrors(error) ?? { email: ['Unable to log in.'] }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth-form">
    <h1>Log in</h1>

    <form @submit.prevent="onSubmit">
      <label>
        Email
        <input v-model="email" type="email" autocomplete="email" required />
      </label>
      <p v-if="errors.email" class="error">{{ errors.email[0] }}</p>

      <label>
        Password
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="errors.password" class="error">{{ errors.password[0] }}</p>

      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Logging in…' : 'Log in' }}
      </button>
    </form>

    <p>
      No account? <RouterLink to="/register">Register</RouterLink>
    </p>
  </main>
</template>
