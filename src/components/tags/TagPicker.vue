<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useTagsStore } from '@/stores/tags'
import type { Tag } from '@/types/helpdesk'

const props = defineProps<{
  subject: 'conversations' | 'contacts'
  subjectId: number
  applied: Tag[]
}>()

const emit = defineEmits<{ changed: [tags: Tag[]] }>()

const store = useTagsStore()

const open = ref(false)
const draft = ref('')
const busy = ref(false)

onMounted(() => {
  if (store.list.length === 0) void store.load()
})

const appliedIds = computed(() => new Set(props.applied.map((tag) => tag.id)))

/**
 * Existing tags first, filtered as they type, with anything already applied
 * left out.
 *
 * The order matters more than it looks: most duplicates are an agent who
 * didn't know the tag existed, so what exists has to be the obvious thing to
 * pick and "create new" the quieter one below it.
 */
const suggestions = computed(() => {
  const term = draft.value.trim().toLowerCase()

  return store.list
    .filter((tag) => !appliedIds.value.has(tag.id))
    .filter((tag) => term === '' || tag.name.includes(term))
    .slice(0, 8)
})

/** Whether what they typed would be a genuinely new tag rather than an existing one. */
const wouldCreate = computed(() => {
  const term = draft.value.trim().toLowerCase()

  return term !== '' && !store.list.some((tag) => tag.name === term)
})

async function apply(name: string): Promise<void> {
  busy.value = true

  const tags = await store.applyTo(props.subject, props.subjectId, name)

  busy.value = false

  if (tags) {
    emit('changed', tags)
    draft.value = ''
    open.value = false
  }
}

async function detach(tag: Tag): Promise<void> {
  if (await store.removeFrom(props.subject, props.subjectId, tag)) {
    emit(
      'changed',
      props.applied.filter((applied) => applied.id !== tag.id),
    )
  }
}
</script>

<template>
  <div class="tags">
    <span v-for="tag in applied" :key="tag.id" class="tag">
      {{ tag.name }}
      <button
        type="button"
        class="detach"
        :aria-label="$t('tags.remove', { name: tag.name })"
        @click="detach(tag)"
      >
        ×
      </button>
    </span>

    <div class="add">
      <AppButton :aria-expanded="open" @click="open = !open">
        {{ $t('tags.add') }}
      </AppButton>

      <div v-if="open" class="panel menu">
        <input
          v-model="draft"
          type="search"
          class="input"
          :placeholder="$t('tags.search')"
          :aria-label="$t('tags.search')"
          @keydown.enter.prevent="draft.trim() && apply(draft)"
        />

        <p v-if="busy" class="muted empty">{{ $t('common.loading') }}</p>

        <ul v-else class="options">
          <li v-for="tag in suggestions" :key="tag.id">
            <button type="button" class="option" @click="apply(tag.name)">
              {{ tag.name }}
              <span v-if="tag.usage_count" class="muted count">{{ tag.usage_count }}</span>
            </button>
          </li>

          <!-- Deliberately last and quieter. Creating is meant to be possible,
               not the first thing the eye lands on. -->
          <li v-if="wouldCreate">
            <button type="button" class="option create" @click="apply(draft)">
              {{ $t('tags.create', { name: draft.trim().toLowerCase() }) }}
            </button>
          </li>

          <li v-if="suggestions.length === 0 && !wouldCreate" class="muted empty">
            {{ $t('tags.none') }}
          </li>
        </ul>

        <p v-if="store.errors.name" class="error empty">{{ store.errors.name[0] }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

/* Tinted with the brand colour rather than grey. Grey is what this UI uses
   for de-emphasis, and a tag is a deliberate label on the record — the same
   treatment search highlights get, for the same reason. */
.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.15rem 0.25rem 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.75rem;
  background: color-mix(in srgb, var(--brand) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--brand) 32%, transparent);
  color: var(--color-heading);
}

.detach {
  border: 0;
  background: none;
  cursor: pointer;
  color: inherit;
  opacity: 0.7;
  padding: 0 0.15rem;
  font-size: 0.9rem;
  line-height: 1;
}

.detach:hover {
  opacity: 1;
}

.add {
  position: relative;
}

.menu {
  position: absolute;
  top: calc(100% + 0.3rem);
  left: 0;
  z-index: 10;
  width: 16rem;
  padding: 0.4rem;
}

.menu .input {
  width: 100%;
  margin-bottom: 0.3rem;
}

.options {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 13rem;
  overflow-y: auto;
}

.option {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  width: 100%;
  text-align: left;
  border: 0;
  background: none;
  padding: 0.3rem 0.35rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8125rem;
}

.option:hover {
  background: var(--color-background-mute);
}

.count {
  margin-left: auto;
  font-size: 0.7rem;
}

.create {
  color: var(--color-text-dim);
}

.empty {
  margin: 0.3rem 0.25rem;
  font-size: 0.8125rem;
}
</style>
