<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { extractValidationErrors, type ValidationErrors } from '@/lib/validation'

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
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

    // Set when a session expired mid-visit, so logging back in returns to
    // whatever was on screen rather than the top of the app. Only ever a path
    // within this app — it comes from our own router, never from user input.
    const redirect = route.query.redirect

    // The second test is not redundant: "//evil.example" starts with a slash
    // and is a protocol-relative URL, so it would leave the site entirely.
    if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
      router.push(redirect)
    } else {
      router.push({ name: 'home' })
    }
  } catch (error) {
    errors.value = extractValidationErrors(error) ?? { email: [t('auth.login.failed')] }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="auth-form">
    <h1>{{ $t('auth.login.title') }}</h1>

    <form @submit.prevent="onSubmit">
      <label>
        {{ $t('auth.login.email') }}
        <input v-model="email" type="email" autocomplete="email" required />
      </label>
      <p v-if="errors.email" class="error">{{ errors.email[0] }}</p>

      <label>
        {{ $t('auth.login.password') }}
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>
      <p v-if="errors.password" class="error">{{ errors.password[0] }}</p>

      <button type="submit" :disabled="submitting">
        {{ submitting ? t('auth.login.submitting') : t('auth.login.submit') }}
      </button>
    </form>
  </main>
</template>
