<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const auth = useAuthStore()
const tenant = useTenantStore()

// Built here rather than inline, since interpolating a conditional clause
// mid-sentence in the template needs whitespace-control tags that are far
// harder to read than the string itself.
const signedInAs = computed(() => {
  const email = auth.user?.email
  const workspace = tenant.tenant?.name

  return workspace
    ? `You're signed in as ${email} in ${workspace}.`
    : `You're signed in as ${email}.`
})
</script>

<template>
  <main>
    <template v-if="auth.user">
      <h1>Welcome, {{ auth.user.name }}</h1>
      <p>{{ signedInAs }}</p>
    </template>

    <template v-else-if="auth.initialized">
      <h1>{{ tenant.tenant?.name ?? 'laravel12' }}</h1>
      <p v-if="!tenant.tenant">
        No workspace selected — open a workspace subdomain to work within one.
      </p>
      <p v-else>
        <RouterLink to="/login">Log in</RouterLink> or
        <RouterLink to="/register">register</RouterLink> to continue.
      </p>
    </template>
  </main>
</template>
