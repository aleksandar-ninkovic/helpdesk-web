<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ConversationFilters from '@/components/conversations/ConversationFilters.vue'
import ConversationSearchBar from '@/components/conversations/ConversationSearchBar.vue'
import ConversationList from '@/components/conversations/ConversationList.vue'
import ConversationThread from '@/components/conversations/ConversationThread.vue'
import ConversationToolbar from '@/components/conversations/ConversationToolbar.vue'
import MessageComposer from '@/components/conversations/MessageComposer.vue'
import RelatedConversations from '@/components/conversations/RelatedConversations.vue'
import { useConversationsStore } from '@/stores/conversations'
import { useLookupsStore } from '@/stores/lookups'
import type { MessageVisibility, SnoozePreset, Tag } from '@/types/helpdesk'

const route = useRoute()
const router = useRouter()
const conversations = useConversationsStore()
const lookups = useLookupsStore()

const composer = ref<InstanceType<typeof MessageComposer> | null>(null)

/**
 * The route owns which conversation is open, not local state. That way the
 * URL is shareable, the back button works, and the list can stay mounted
 * while the right pane changes, so replying doesn't lose your place.
 */
const openId = computed(() => (route.params.id ? Number(route.params.id) : null))

lookups.load()
conversations.loadList()

watch(
  openId,
  (id) => {
    if (id === null) {
      conversations.close()
    } else {
      conversations.open(id)
    }
  },
  { immediate: true },
)

// Refetch when a filter changes. Deep, because the filters object is replaced
// field by field rather than wholesale.
watch(() => conversations.filters, conversations.loadList, { deep: true })

/**
 * Applied to the open conversation only. The picker already reloaded the
 * vocabulary, which is a separate thing: a new tag has to appear for
 * everything else too, not just here.
 */
function onTagsChanged(tags: Tag[]): void {
  if (conversations.current) {
    conversations.current.tags = tags
  }
}

/**
 * Snoozing takes a thread out of the default list, so the list is reloaded
 * rather than only the row being dropped: the page that was showing 25 now
 * shows 24, and the one that would have been 26th belongs on it.
 */
async function onSnooze(options: { preset?: SnoozePreset; until?: string }): Promise<void> {
  if (await conversations.snooze(options)) {
    void conversations.loadList()
  }
}

/**
 * After a merge the open conversation is a tombstone holding no messages, so
 * the only sensible place to be is the thread that now holds them. The list is
 * reloaded because the merged-away one has to disappear from it.
 */
async function onMerged(winnerId: number): Promise<void> {
  await router.push({ name: 'conversation', params: { id: winnerId } })

  void conversations.loadList()
}

async function send(body: string, visibility: MessageVisibility, files: File[]): Promise<void> {
  const posted = await conversations.reply(body, visibility, files)

  // Only clear the box if it actually sent; otherwise the text stays put and
  // the error is shown beneath it.
  if (posted) {
    composer.value?.reset()
  } else {
    composer.value?.finish()
  }
}
</script>

<template>
  <!-- Two panes side by side on a wide screen. On a narrow one the list is
       hidden as soon as a conversation is open, so the thread gets the room. -->
  <div class="screen">
    <section class="pane list-pane" :class="{ hidden: openId !== null }">
      <ConversationSearchBar
        v-model="conversations.query"
        @search="conversations.loadList()"
        @clear="conversations.clearSearch()"
      />

      <!-- Hidden while searching: results are ranked by relevance across the
           whole tenant, so leaving the filters visible would suggest they
           narrow them when they don't. -->
      <ConversationFilters
        v-if="!conversations.searching"
        v-model="conversations.filters"
        :inboxes="lookups.inboxes"
        :users="lookups.users"
      />
      <ConversationList
        :conversations="conversations.list"
        :loading="conversations.listLoading"
        :selected-id="openId"
      />
    </section>

    <section class="pane">
      <p v-if="openId === null" class="muted placeholder">{{ $t('conversations.placeholder') }}</p>

      <p v-else-if="conversations.currentLoading" class="muted placeholder">
        {{ $t('common.loading') }}
      </p>

      <p v-else-if="conversations.current === null" class="muted placeholder">
        {{ $t('conversations.notAvailable') }}
      </p>

      <template v-else>
        <ConversationToolbar
          :conversation="conversations.current"
          :users="lookups.users"
          @tags-changed="onTagsChanged"
          @update="conversations.update"
          @snooze="onSnooze"
          @wake="conversations.wake"
        />
        <RelatedConversations @merged="onMerged" />

        <ConversationThread :conversation="conversations.current" />
        <MessageComposer
          ref="composer"
          :errors="conversations.errors"
          :conversation-id="conversations.current.id"
          @send="send"
        />
      </template>
    </section>
  </div>
</template>

<style scoped>
.screen {
  flex: 1;
  min-height: 0;
  display: grid;
}

.pane {
  display: flex;
  flex-direction: column;
  /* Both minimums are needed for a grid child that scrolls: without them it
     grows to fit its content rather than its column, and the overflow spills
     into the neighbouring pane. */
  min-height: 0;
  min-width: 0;
}

.list-pane {
  border-right: 1px solid var(--color-border);
}

.placeholder {
  padding: 1.5rem;
}

@media (min-width: 48rem) {
  .screen {
    grid-template-columns: 22rem 1fr;
  }
}

/* Below that width there is only room for one pane, so opening a conversation
   replaces the list rather than squeezing beside it. */
@media (max-width: 47.99rem) {
  .list-pane.hidden {
    display: none;
  }
}
</style>
