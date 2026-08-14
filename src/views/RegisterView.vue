<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore, extractValidationErrors, type ValidationErrors } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

const name = ref('')
const email = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errors = ref<ValidationErrors>({})
const submitting = ref(false)

async function onSubmit() {
  errors.value = {}
  submitting.value = true

  try {
    await auth.register(name.value, email.value, password.value, passwordConfirmation.value)
    router.push({ name: 'home' })
  } catch (error) {
    errors.value = extractValidationErrors(error) ?? { name: ['Unable to register.'] }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth-form">
    <h1>Register</h1>

    <form @submit.prevent="onSubmit">
      <label>
        Name
        <input v-model="name" type="text" autocomplete="name" required />
      </label>
      <p v-if="errors.name" class="error">{{ errors.name[0] }}</p>

      <label>
        Email
        <input v-model="email" type="email" autocomplete="email" required />
      </label>
      <p v-if="errors.email" class="error">{{ errors.email[0] }}</p>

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
        {{ submitting ? 'Registering…' : 'Register' }}
      </button>
    </form>

    <p>Already have an account? <RouterLink to="/login">Log in</RouterLink></p>
  </main>
</template>
