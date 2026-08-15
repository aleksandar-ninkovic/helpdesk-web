<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const router = useRouter()
const auth = useAuthStore()
const tenant = useTenantStore()

async function onLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <!-- A subdomain that maps to no tenant: don't render the app shell at all,
       since there's no API behind it to talk to. -->
  <main v-if="tenant.unknown" class="p-10 text-center">
    <h1 class="text-xl font-medium text-heading">Unknown workspace</h1>
    <p class="muted">There's no workspace at this address.</p>
  </main>

  <template v-else>
    <header class="flex items-center gap-4 border-b border-line px-4 py-2">
      <nav class="flex items-center gap-3">
        <RouterLink v-if="auth.user" :to="{ name: 'conversations' }" class="text-sm">
          Conversations
        </RouterLink>
        <RouterLink v-else-if="auth.initialized" :to="{ name: 'login' }" class="text-sm">
          Log in
        </RouterLink>
      </nav>

      <span v-if="tenant.tenant" class="muted ml-auto">{{ tenant.tenant.name }}</span>

      <template v-if="auth.user">
        <span class="muted">{{ auth.user.name }}</span>
        <AppButton @click="onLogout">Log out</AppButton>
      </template>
    </header>

    <RouterView />
  </template>
</template>
