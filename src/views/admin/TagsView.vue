<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminNav from '@/components/admin/AdminNav.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useTagsStore } from '@/stores/tags'
import type { Tag } from '@/types/helpdesk'

const store = useTagsStore()

const renaming = ref<Tag | null>(null)
const draftName = ref('')

const merging = ref<Tag | null>(null)
const mergeInto = ref<number | ''>('')

const busy = ref(false)

onMounted(() => store.load())

/** Everything except the tag being folded away — it cannot merge into itself. */
const mergeTargets = computed(() =>
  store.list
    .filter((tag) => tag.id !== merging.value?.id)
    .map((tag) => ({ value: tag.id, label: tag.name })),
)

function startRename(tag: Tag): void {
  renaming.value = tag
  draftName.value = tag.name
  merging.value = null
  store.errors = {}
}

function startMerge(tag: Tag): void {
  merging.value = tag
  mergeInto.value = ''
  renaming.value = null
  store.errors = {}
}

function cancel(): void {
  renaming.value = null
  merging.value = null
  store.errors = {}
}

async function submitRename(): Promise<void> {
  if (!renaming.value) return

  busy.value = true
  const ok = await store.rename(renaming.value, draftName.value)
  busy.value = false

  if (ok) cancel()
}

async function submitMerge(): Promise<void> {
  const winner = store.list.find((tag) => tag.id === mergeInto.value)

  if (!merging.value || !winner) return

  busy.value = true
  const ok = await store.merge(merging.value, winner)
  busy.value = false

  if (ok) cancel()
}
</script>

<template>
  <div>
    <AdminNav />

    <main class="admin-page">
      <h1>{{ $t('tags.title') }}</h1>

      <!-- Says what to look for and what to do about it. The list below is
           ordered most-used first, so the duplicates are at the bottom. -->
      <p class="muted hint">{{ $t('tags.tidyHint') }}</p>

      <p v-if="store.errors.general" class="error">{{ store.errors.general[0] }}</p>
      <p v-if="store.loading" class="muted">{{ $t('common.loading') }}</p>
      <p v-else-if="store.list.length === 0" class="muted">{{ $t('tags.none') }}</p>

      <ul v-else class="tags">
        <li v-for="tag in store.list" :key="tag.id" class="panel">
          <div class="row">
            <span class="name">{{ tag.name }}</span>

            <span class="muted count" :class="{ unused: !tag.usage_count }">
              {{
                tag.usage_count ? $t('tags.usage', { count: tag.usage_count }) : $t('tags.unused')
              }}
            </span>

            <span v-if="tag.curatable" class="actions">
              <button type="button" @click="startRename(tag)">{{ $t('tags.rename') }}</button>
              <button type="button" @click="startMerge(tag)">{{ $t('tags.merge') }}</button>
              <button type="button" @click="store.remove(tag)">{{ $t('tags.delete') }}</button>
            </span>
          </div>

          <form v-if="renaming?.id === tag.id" class="editor" @submit.prevent="submitRename">
            <input v-model="draftName" type="text" required />
            <AppButton type="submit" variant="primary" :disabled="busy">
              {{ $t('common.save') }}
            </AppButton>
            <AppButton @click="cancel">{{ $t('common.cancel') }}</AppButton>
          </form>

          <form v-if="merging?.id === tag.id" class="editor" @submit.prevent="submitMerge">
            <label class="merge-label">
              {{ $t('tags.mergeInto', { name: tag.name }) }}
              <select v-model="mergeInto" required>
                <option value="" disabled>—</option>
                <option v-for="option in mergeTargets" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </label>

            <AppButton type="submit" variant="primary" :disabled="busy || mergeInto === ''">
              {{ $t('tags.mergeConfirm') }}
            </AppButton>
            <AppButton @click="cancel">{{ $t('common.cancel') }}</AppButton>
          </form>

          <p
            v-if="(renaming?.id === tag.id || merging?.id === tag.id) && store.errors.name"
            class="error"
          >
            {{ store.errors.name[0] }}
          </p>
          <p v-if="merging?.id === tag.id && store.errors.into" class="error">
            {{ store.errors.into[0] }}
          </p>
          <p v-if="merging?.id === tag.id" class="muted small">{{ $t('tags.deleteWarning') }}</p>
        </li>
      </ul>
    </main>
  </div>
</template>

<style scoped>
.hint {
  font-size: 0.8125rem;
  margin: 0.5rem 0 1.25rem;
}

.tags {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.5rem;
}

.tags > li {
  padding: 0.6rem 0.9rem;
}

.row {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
}

.name {
  font-weight: 500;
}

.count {
  font-size: 0.75rem;
}

/* The tail is the point of this screen, so it is marked rather than merely
   ordered last. */
.unused {
  color: var(--warning);
}

.actions {
  margin-left: auto;
  display: flex;
  gap: 0.75rem;
}

.actions button {
  border: 0;
  background: none;
  padding: 0;
  font-size: 0.8125rem;
  color: var(--color-text-dim);
  cursor: pointer;
  text-decoration: underline;
}

.actions button:hover {
  color: var(--color-heading);
}

.editor {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.6rem;
}

.merge-label {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.8125rem;
}

.small {
  font-size: 0.75rem;
  margin: 0.4rem 0 0;
}
</style>
