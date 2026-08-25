<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import AppButton from '@/components/ui/AppButton.vue'
import NotificationBell from '@/components/ui/NotificationBell.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'
import { useAuthStore } from '@/stores/auth'
import { useTenantStore } from '@/stores/tenant'

const router = useRouter()
const auth = useAuthStore()
const tenant = useTenantStore()

// Presentation only — every admin endpoint enforces its own policy.
const canAdminister = computed(() => auth.user?.role === 'owner' || auth.user?.role === 'admin')

async function onLogout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <!-- A subdomain that maps to no tenant: don't render the app shell at all,
       since there's no API behind it to talk to. -->
  <main v-if="tenant.unknown" class="notice">
    <h1>{{ $t('app.unknownWorkspace.title') }}</h1>
    <p class="muted">{{ $t('app.unknownWorkspace.body') }}</p>
  </main>

  <template v-else>
    <header>
      <nav>
        <RouterLink v-if="auth.user" :to="{ name: 'conversations' }">{{
          $t('nav.conversations')
        }}</RouterLink>
        <RouterLink v-if="auth.user" :to="{ name: 'cannedResponses' }">{{
          $t('nav.savedReplies')
        }}</RouterLink>
        <RouterLink v-if="canAdminister" :to="{ name: 'admin.people' }">{{
          $t('nav.admin')
        }}</RouterLink>
        <!-- Not v-else on the admin check: that showed "Log in" to every
             signed-in agent, because not being an admin is not the same as
             not being logged in. -->
        <RouterLink v-if="auth.initialized && !auth.user" :to="{ name: 'login' }">{{
          $t('auth.login.submit')
        }}</RouterLink>
      </nav>

      <span v-if="tenant.tenant" class="muted tenant">{{ tenant.tenant.name }}</span>

      <!-- Only while signed in: it polls, and there is nothing to poll for
           without a session. -->
      <NotificationBell v-if="auth.user" />

      <ThemeToggle />

      <template v-if="auth.user">
        <RouterLink class="muted" :to="{ name: 'profile' }" :title="$t('nav.profile')">{{
          auth.user.name
        }}</RouterLink>
        <AppButton @click="onLogout">{{ $t('auth.logout') }}</AppButton>
      </template>
    </header>

    <RouterView />
  </template>
</template>

<style scoped>
header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--color-border);
}

nav {
  display: flex;
  gap: 0.75rem;
  font-size: 0.9rem;
}

/* Pushes everything after it to the right-hand end of the bar. */
.tenant {
  margin-left: auto;
}
</style>
