<script setup lang="ts">
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const router = useRouter()
const auth = useAuthStore()
const tenant = useTenantStore()

async function onLogout() {
  await auth.logout()
  router.push({ name: 'home' })
}
</script>

<template>
  <!-- A subdomain that maps to no tenant: don't render the app shell at all,
       since there's no API behind it to talk to. -->
  <main v-if="tenant.unknown" class="notice">
    <h1>Unknown workspace</h1>
    <p>There's no workspace at this address.</p>
  </main>

  <template v-else>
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

        <span v-if="tenant.tenant" class="tenant-badge">{{ tenant.tenant.name }}</span>
      </nav>
    </header>

    <RouterView />
  </template>
</template>
