<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <main>
    <template v-if="auth.user">
      <h1>Welcome, {{ auth.user.name }}</h1>
      <p>You're logged in as {{ auth.user.email }}.</p>
    </template>
    <template v-else-if="auth.initialized">
      <h1>laravel12</h1>
      <p>
        <RouterLink to="/login">Log in</RouterLink> or
        <RouterLink to="/register">register</RouterLink> to continue.
      </p>
    </template>
  </main>
</template>
