<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const auth = useAuthStore()
const tenant = useTenantStore()
</script>

<template>
  <main class="home">
    <template v-if="auth.user">
      <h1>
        {{ tenant.tenant?.name ?? 'Helpdesk' }}
      </h1>
      <p>
        <RouterLink :to="{ name: 'conversations' }">Go to conversations</RouterLink>
      </p>
    </template>

    <template v-else-if="auth.initialized">
      <h1>
        {{ tenant.tenant?.name ?? 'Helpdesk' }}
      </h1>
      <p v-if="!tenant.tenant" class="muted">
        No workspace selected — open a workspace subdomain to work within one.
      </p>
      <p v-else><RouterLink :to="{ name: 'login' }">Log in</RouterLink> to continue.</p>
    </template>
  </main>
</template>

<style scoped>
.home {
  padding: 1.5rem;
}

.home p {
  margin-top: 0.5rem;
}
</style>
