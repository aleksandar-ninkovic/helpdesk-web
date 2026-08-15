<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const auth = useAuthStore()
const tenant = useTenantStore()
</script>

<template>
  <main class="p-6">
    <template v-if="auth.user">
      <h1 class="text-xl font-medium text-heading">
        {{ tenant.tenant?.name ?? 'Helpdesk' }}
      </h1>
      <p class="mt-2">
        <RouterLink :to="{ name: 'conversations' }">Go to conversations</RouterLink>
      </p>
    </template>

    <template v-else-if="auth.initialized">
      <h1 class="text-xl font-medium text-heading">
        {{ tenant.tenant?.name ?? 'Helpdesk' }}
      </h1>
      <p v-if="!tenant.tenant" class="muted mt-2">
        No workspace selected — open a workspace subdomain to work within one.
      </p>
      <p v-else class="mt-2">
        <RouterLink :to="{ name: 'login' }">Log in</RouterLink> to continue.
      </p>
    </template>
  </main>
</template>
