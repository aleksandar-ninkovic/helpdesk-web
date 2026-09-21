/**
 * The shapes the API actually returns.
 *
 * These mirror the Laravel resources one-for-one. ConversationResource,
 * MessageResource and so on. When an API resource changes, this file is the
 * one place to follow it, and TypeScript will point at every component that
 * cared.
 */

/** Matches App\Enums\ConversationStatus. */
export type ConversationStatus = 'open' | 'pending' | 'snoozed' | 'resolved' | 'closed'

/** Matches App\Enums\SnoozePreset. */
export type SnoozePreset = 'later_today' | 'tomorrow' | 'next_week'

/** Matches App\Enums\ConversationPriority. */
export type ConversationPriority = 'low' | 'normal' | 'high' | 'urgent'

/** Matches App\Enums\MessageVisibility. */
export type MessageVisibility = 'public' | 'internal'

export interface Inbox {
  id: number
  name: string
  channel: string
  address: string
  /** The raw template, tokens and all. Rendering needs a conversation. */
  signature?: string | null
  assignment_strategy: AssignmentStrategy
  /** Only loaded by the admin screen; the conversation filter has no use for it. */
  members?: Array<{ id: number; name: string }>
}

/** Mirrors the API enum. Manual is the default and means nobody is picked. */
export type AssignmentStrategy = 'manual' | 'round_robin' | 'least_busy'

export interface Contact {
  id: number
  name: string | null
  email: string
}

/** Matches App\Enums\UserRole. */
export type UserRole = 'owner' | 'admin' | 'agent' | 'platform_admin'

export interface TenantUser {
  id: number
  name: string
  /** Both null until someone fills them in; the API falls back to splitting `name`. */
  first_name?: string | null
  last_name?: string | null
  /** Absent from the assignee picker's payload, present on the admin screen. */
  email?: string
  /** Staff reaching each other. Never rendered to a contact: there is no token for it. */
  phone?: string | null
  role: UserRole
  /** Non-null means they can no longer sign in, but keep their name on history. */
  deactivated_at?: string | null
  /** Maintained to a five-minute window, so treat it as "recently", not exact. */
  last_seen_at?: string | null
}

export interface Invitation {
  id: number
  email: string
  role: UserRole
  expires_at: string
  accepted_at: string | null
  invited_by?: { id: number | null; name: string | null }
}

export interface MessageAuthor {
  /** 'contact' for inbound, 'agent' for anyone on the team. */
  kind: 'contact' | 'agent'
  name: string
}

export interface Tag {
  id: number
  name: string
  colour: string
  /** Only on the listing, which counts it. */
  usage_count?: number
  /** Whether this agent may rename, merge or delete it. */
  curatable: boolean
}

export interface CannedResponse {
  id: number
  name: string
  shortcode: string | null
  /** The raw template, placeholders and all. Rendering needs a conversation. */
  body: string
  shared: boolean
  /** Present on the admin listing; null for shared ones. */
  owner_name?: string | null
  editable: boolean
  promotable: boolean
}

/** One interval a tenant is open, in their own local time. */
export interface BusinessHour {
  /** 0 = Sunday, matching the API and Carbon. */
  day_of_week: number
  /** 'HH:MM' local wall clock. */
  opens_at: string
  closes_at: string
}

export interface BusinessSchedule {
  timezone: string
  hours: BusinessHour[]
  open_now: boolean
  next_opening_at: string | null
}

export interface Attachment {
  id: number
  filename: string
  mime_type: string | null
  size_bytes: number
}

export interface Message {
  id: number
  visibility: MessageVisibility
  /** What the person actually wrote, with any quoted thread split off. */
  body_text: string
  /** The thread quoted underneath, or null when there was none. */
  body_quoted: string | null
  body_html: string | null
  /** Excludes inline images, which are part of the body rather than files. */
  attachments?: Attachment[]
  author?: MessageAuthor
  created_at: string
}

export interface Conversation {
  id: number
  subject: string | null
  status: ConversationStatus
  priority: ConversationPriority
  last_message_at: string | null
  /** Set only while snoozed; the thread shows when it comes back. */
  snoozed_until?: string | null
  created_at: string
  inbox?: Inbox
  contact?: Contact
  tags?: Tag[]
  assignee?: { id: number | null; name: string | null }
  /** Only present on the detail endpoint, not in the list. */
  messages?: Message[]
  /**
   * Only present on search results. Contains <mark> around the matched terms
   * and is escaped by the API, so it is safe to render as HTML.
   */
  search_snippet?: string | null
}

/** What GET /api/conversations returns: a paginated resource collection. */
export interface Paginated<T> {
  data: T[]
  meta?: { current_page: number; last_page: number; total: number }
}

/**
 * The tenant's own published contact details: what a signature tells a
 * customer. Organisational, not personal, which is why these are safe to
 * render into outbound mail where a staff phone number is not.
 */
export interface TenantProfile {
  name: string
  legal_name: string | null
  /** legal_name, falling back to name. Resolved server-side so callers agree. */
  public_name: string
  support_email: string | null
  support_phone: string | null
  website_url: string | null
  address: string | null
}

/**
 * One in-app notification. Named AppNotification because `Notification` is a
 * DOM global, and shadowing it in a component is a debugging afternoon nobody
 * needs.
 */
export interface AppNotification {
  id: string
  conversation_id: number | null
  subject: string | null
  author_name: string | null
  /** 'internal' marks a colleague's note rather than a customer's reply. */
  visibility: 'public' | 'internal' | null
  read_at: string | null
  created_at: string
}

/**
 * What the audit log records. Kept in step with the API's AuditAction enum by
 * hand: a value arriving that isn't here renders as its own string rather
 * than breaking, which is the failure worth having.
 */
export type AuditAction =
  | 'user.role_changed'
  | 'user.deactivated'
  | 'user.reactivated'
  | 'invitation.issued'
  | 'invitation.revoked'
  | 'invitation.accepted'
  | 'inbox.created'
  | 'inbox.updated'
  | 'inbox.deleted'
  | 'tag.deleted'
  | 'tag.merged'
  | 'conversation.merged'
  | 'business_hours.updated'
  | 'tenant.profile_updated'
  | 'canned_response.promoted'
  | 'canned_response.deleted'

export interface AuditEntry {
  id: number
  action: AuditAction
  /** Null when the system acted, or when the actor no longer exists. */
  actor: { id: number; name: string } | null
  /** The morph alias, 'user', 'inbox', 'tag', not a class name. */
  subject_type: string | null
  subject_id: number | null
  /** Ids, enum values and counts. Never a name or an address, by design. */
  meta: Record<string, unknown> | null
  created_at: string
}
