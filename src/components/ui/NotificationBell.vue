<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useNotificationsStore } from '@/stores/notifications'
import type { AppNotification } from '@/types/helpdesk'

const { t, locale } = useI18n()
const router = useRouter()
const notifications = useNotificationsStore()

const open = ref(false)
const panel = ref<HTMLElement | null>(null)

/**
 * A short tone, generated rather than shipped as a file.
 *
 * The Web Audio API avoids an asset request and a binary in the repository for
 * something that is two sine tones. Created on demand because a context made
 * before any user interaction starts suspended.
 */
function chime(): void {
  if (notifications.muted) return

  try {
    const context = new AudioContext()
    const gain = context.createGain()

    gain.gain.setValueAtTime(0.04, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35)
    gain.connect(context.destination)

    const tone = context.createOscillator()
    tone.type = 'sine'
    tone.frequency.setValueAtTime(880, context.currentTime)
    tone.frequency.setValueAtTime(1174, context.currentTime + 0.09)
    tone.connect(gain)
    tone.start()
    tone.stop(context.currentTime + 0.36)
  } catch {
    // Browsers refuse audio until the page has been interacted with, so the
    // first arrival after a fresh load can be silent. That is a limitation to
    // live with, not a failure worth surfacing.
  }
}

function onOutsideClick(event: MouseEvent): void {
  if (open.value && panel.value && !panel.value.contains(event.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  notifications.startPolling((arrived) => {
    if (arrived > 0) chime()
  })

  document.addEventListener('click', onOutsideClick)
})

onBeforeUnmount(() => {
  notifications.stopPolling()
  document.removeEventListener('click', onOutsideClick)
})

/** Opening the list is the act that answers "is there anything new". */
async function toggle(): Promise<void> {
  open.value = !open.value

  if (open.value) {
    await notifications.load()
    void notifications.markAllRead()
  }
}

function go(notification: AppNotification): void {
  open.value = false

  if (notification.conversation_id !== null) {
    void router.push({ name: 'conversation', params: { id: notification.conversation_id } })
  }
}

function when(value: string): string {
  return new Date(value).toLocaleString(locale.value, { dateStyle: 'short', timeStyle: 'short' })
}
</script>

<template>
  <div ref="panel" class="bell-wrap">
    <button
      type="button"
      class="bell"
      :aria-label="t('notifications.open', notifications.unread)"
      @click="toggle"
    >
      <!-- Inline rather than an icon font: one glyph does not justify a
           dependency, and this inherits colour from the header. -->
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d="M12 2a6 6 0 0 0-6 6v3.6l-1.7 3.2A1 1 0 0 0 5.2 16h13.6a1 1 0 0 0 .9-1.2L18 11.6V8a6 6 0 0 0-6-6Zm0 20a3 3 0 0 0 3-3H9a3 3 0 0 0 3 3Z"
          fill="currentColor"
        />
      </svg>
      <span v-if="notifications.unread > 0" class="badge">
        {{ notifications.unread > 9 ? '9+' : notifications.unread }}
      </span>
    </button>

    <div v-if="open" class="panel">
      <div class="panel-head">
        <span class="muted small">{{ $t('notifications.title') }}</span>
        <button type="button" class="link" @click="notifications.setMuted(!notifications.muted)">
          {{ notifications.muted ? $t('notifications.unmute') : $t('notifications.mute') }}
        </button>
      </div>

      <p v-if="notifications.list.length === 0" class="muted small empty">
        {{ $t('notifications.none') }}
      </p>

      <ul v-else class="list">
        <li v-for="item in notifications.list" :key="item.id">
          <button type="button" class="item" @click="go(item)">
            <span class="subject">{{ item.subject || $t('conversations.noSubject') }}</span>
            <span class="muted small meta">
              {{
                item.visibility === 'internal'
                  ? $t('notifications.noteFrom', { name: item.author_name })
                  : $t('notifications.replyFrom', { name: item.author_name })
              }}
              · {{ when(item.created_at) }}
            </span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.bell-wrap {
  position: relative;
  display: inline-flex;
}

.bell {
  position: relative;
  border: 0;
  background: none;
  padding: 0.25rem;
  color: var(--color-text-dim);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
}

.bell:hover {
  color: var(--color-heading);
}

.badge {
  position: absolute;
  top: -2px;
  right: -4px;
  min-width: 1rem;
  padding: 0 0.2rem;
  border-radius: 999px;
  background: var(--color-danger, #b85450);
  color: #fff;
  font-size: 0.65rem;
  line-height: 1rem;
  text-align: center;
}

.panel {
  position: absolute;
  top: calc(100% + 0.4rem);
  right: 0;
  z-index: 20;
  width: 22rem;
  /* Taller than the viewport is possible on a busy desk, so it scrolls itself
     rather than pushing the page. */
  max-height: 24rem;
  overflow-y: auto;
  background: var(--color-background-soft);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  box-shadow: 0 6px 20px rgb(0 0 0 / 25%);
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-border);
}

.empty {
  padding: 0.75rem;
  margin: 0;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.list li + li {
  border-top: 1px solid var(--color-border);
}

.item {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  width: 100%;
  text-align: left;
  border: 0;
  background: none;
  padding: 0.55rem 0.75rem;
  cursor: pointer;
  color: inherit;
}

.item:hover {
  background: var(--color-background-mute, rgb(255 255 255 / 4%));
}

.subject {
  overflow-wrap: anywhere;
}

.meta {
  display: block;
}

.small {
  font-size: 0.75rem;
}

.link {
  border: 0;
  background: none;
  padding: 0;
  font-size: 0.75rem;
  color: var(--color-text-dim);
  cursor: pointer;
  text-decoration: underline;
}
</style>
