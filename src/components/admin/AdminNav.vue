<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <nav class="admin-nav">
    <RouterLink :to="{ name: 'admin.people' }">People</RouterLink>
    <RouterLink :to="{ name: 'admin.invitations' }">Invitations</RouterLink>
    <RouterLink :to="{ name: 'admin.inboxes' }">Inboxes</RouterLink>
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
