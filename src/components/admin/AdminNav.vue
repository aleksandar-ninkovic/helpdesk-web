<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <nav class="admin-nav">
    <RouterLink :to="{ name: 'admin.people' }">{{ $t('nav.people') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.invitations' }">{{ $t('nav.invitations') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.inboxes' }">{{ $t('nav.inboxes') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.businessHours' }">{{ $t('nav.businessHours') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.tags' }">{{ $t('nav.tags') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.company' }">{{ $t('nav.company') }}</RouterLink>
    <RouterLink :to="{ name: 'admin.auditLog' }">{{ $t('nav.auditLog') }}</RouterLink>
  </nav>
</template>

<style scoped>
.admin-nav {
  display: flex;
  gap: 1rem;
  padding: 0.75rem 1.5rem;
  border-bottom: 1px solid var(--color-border);
}

/* router-link-active is added by vue-router to whichever link matches. */
.admin-nav a.router-link-active {
  color: var(--color-heading);
  font-weight: 500;
}
</style>
