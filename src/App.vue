<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

async function onLogout() {
  await auth.logout()
  router.push({ name: 'home' })
}
</script>

<template>
  <header>
    <nav>
      <RouterLink to="/">Home</RouterLink>

      <template v-if="auth.user">
        <button type="button" @click="onLogout">Log out</button>
      </template>
      <template v-else-if="auth.initialized">
        <RouterLink to="/login">Log in</RouterLink>
        <RouterLink to="/register">Register</RouterLink>
      </template>
    </nav>
  </header>

  <RouterView />
</template>
