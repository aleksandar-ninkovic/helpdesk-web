/**
 * Every user-visible string in the agent console.
 *
 * Keys are structured by where the text appears, not by what it says. Using
 * the English text as its own key reads well until the copy changes, then
 * every key changes with it, and a translation file that was correct becomes
 * a file of orphans nobody notices.
 *
 * There is one locale and no language switcher. That is the point: extraction
 * is what gets expensive as screens accumulate, so it happens now, while
 * translation can wait until someone actually asks for a second language.
 */
export default {
  common: {
    loading: 'Loading…',
    save: 'Save',
    saving: 'Saving…',
    saved: 'Saved',
    cancel: 'Cancel',
    remove: 'Remove',
    unknown: 'Unknown',
    none: 'None',
    never: 'never',
  },

  app: {
    name: 'Helpdesk',
    unknownWorkspace: {
      title: 'Unknown workspace',
      body: "There's no workspace at this address.",
    },
    goToConversations: 'Go to conversations',
    noWorkspace: 'No workspace selected. Open a workspace subdomain to work within one.',
    logInToContinue: 'Log in to continue.',
  },

  auth: {
    login: {
      title: 'Log in',
      email: 'Email',
      password: 'Password',
      submit: 'Log in',
      submitting: 'Logging in…',
      failed: 'Unable to log in.',
    },
    logout: 'Log out',
    invitation: {
      checking: 'Checking invitation…',
      joinTitle: 'Join {tenant}',
      /** The address is interpolated, so no literal @ reaches the compiler. */
      setup: 'Setting up {email} as {role}.',
      invalidTitle: 'Invitation not valid',
      invalidBody: 'This invitation has expired or has already been used.',
      name: 'Your name',
      password: 'Password',
      passwordConfirmation: 'Confirm password',
      submitting: 'Joining…',
      failed: 'Unable to accept this invitation.',
    },
  },

  nav: {
    conversations: 'Conversations',
    admin: 'Admin',
    savedReplies: 'Saved replies',
    people: 'People',
    inboxes: 'Inboxes',
    invitations: 'Invitations',
    businessHours: 'Business hours',
    tags: 'Tags',
    company: 'Company',
    auditLog: 'Audit log',
    profile: 'Your profile',
    theme: {
      auto: 'Auto',
      light: 'Light',
      dark: 'Dark',
      /** The title reports the current setting and says it can be changed. */
      title: 'Theme: {label}. Click to change.',
    },
  },

  notifications: {
    title: 'Notifications',
    /** Pluralised on the count, so the label reads correctly with one. */
    open: 'Notifications, nothing new | Notifications, {count} unread',
    none: 'Nothing new.',
    replyFrom: '{name} replied',
    noteFrom: '{name} left a note',
    mute: 'Mute sound',
    unmute: 'Unmute',
  },

  conversations: {
    empty: 'Nothing here. Try widening the filters.',
    placeholder: 'Pick a conversation on the left.',
    notAvailable: 'That conversation isn’t available.',
    noSubject: '(no subject)',
    unknownContact: 'Unknown contact',
    search: {
      placeholder: 'Search conversations…',
      label: 'Search conversations',
      clear: 'Clear search',
    },
    filters: {
      inbox: 'Inbox',
      status: 'Status',
      assignee: 'Assignee',
      allInboxes: 'All inboxes',
      anyStatus: 'Any status',
      anyone: 'Anyone',
      unassigned: 'Unassigned',
    },
    snooze: {
      action: 'Snooze',
      /** The heading of the little menu, not a sentence. */
      until: 'Bring it back',
      laterToday: 'Later today',
      tomorrow: 'Tomorrow morning',
      nextWeek: 'Next week',
      custom: 'Pick a time…',
      confirm: 'Snooze',
      /** Shown on a snoozed thread in place of the button. */
      snoozedUntil: 'Snoozed until {when}',
      wake: 'Bring back now',
      hint: 'It leaves the list and comes back at that time. A reply from the contact brings it back sooner.',
      failed: 'That could not be snoozed.',
    },
    related: {
      /**
       * A real plural form rather than "(s)". vue-i18n splits on the pipe and
       * picks by the count passed as the second argument.
       */
      heading:
        'This contact has another open conversation. | This contact has {count} other open conversations.',
      merge: 'Merge this one into it',
      confirm: 'Move every message from this conversation into that one?',
      yes: 'Merge',
      merging: 'Merging…',
    },
    toolbar: {
      status: 'Status',
      priority: 'Priority',
      assignee: 'Assigned to',
    },
    time: {
      justNow: 'just now',
      minutes: '{count}m ago',
      hours: '{count}h ago',
      days: '{count}d ago',
    },
  },

  message: {
    contact: 'contact',
    agent: 'agent',
    internalNote: 'internal note',
    quoted: {
      show: 'Show quoted text',
      hide: 'Hide quoted text',
    },
    attachments: {
      label: 'Attach files',
      remove: 'Remove {name}',
    },
  },

  tags: {
    title: 'Tags',
    add: 'Add tag',
    search: 'Find or create…',
    create: 'Create "{name}"',
    remove: 'Remove {name}',
    none: 'No tags yet.',
    usage: 'Used {count} times',
    unused: 'Unused',
    rename: 'Rename',
    merge: 'Merge into…',
    mergeInto: 'Merge "{name}" into',
    mergeConfirm: 'Merge',
    delete: 'Delete',
    deleteWarning: 'Deleting removes it from everything that carries it. Merge keeps them.',
    tidyHint:
      'Tags used once are usually duplicates of something above. Merge folds one into another and keeps every tagging.',
  },

  cannedResponses: {
    title: 'Saved replies',
    insert: 'Saved replies',
    search: 'Filter replies…',
    none: 'No saved replies yet.',
    shared: 'Shared',
    mine: 'Mine',
    ownedBy: 'by {name}',
    preview: 'Preview',
    inserting: 'Loading…',
    add: 'New reply',
    edit: 'Edit',
    name: 'Name',
    shortcode: 'Shortcode',
    shortcodeHint: 'Optional. Lowercase letters, numbers and hyphens.',
    body: 'Reply',
    bodyHint: 'Type {trigger} for placeholders.',
    makeShared: 'Share with the whole team',
    promote: 'Share with team',
    promoted: 'Shared with the team.',
    delete: 'Delete',
    showAll: "Show everyone's replies",
    failedToRender: 'Could not load that reply.',
  },

  composer: {
    reply: 'Reply',
    note: 'Internal note',
    replyPlaceholder: 'Reply to the contact…',
    notePlaceholder: 'Note for colleagues…',
    send: 'Send reply',
    addNote: 'Add note',
    sending: 'Sending…',
    failed: 'Could not post that message.',
    signature: 'Signed:',
  },

  admin: {
    people: {
      title: 'People',
      name: 'Name',
      email: 'Email',
      role: 'Role',
      lastSeen: 'Last seen',
      deactivated: 'deactivated',
      deactivate: 'Deactivate',
      reactivate: 'Reactivate',
      seen: {
        today: 'today',
        yesterday: 'yesterday',
        days: '{count} days ago',
        longAgo: 'over a month ago',
      },
    },
    inboxes: {
      title: 'Inboxes',
      name: 'Name',
      namePlaceholder: 'Billing',
      address: 'Address',
      // The @ is escaped through literal interpolation: vue-i18n reads a bare
      // one as its linked-message syntax (@:some.key) and refuses to compile
      // the message, which takes the whole screen down rather than just the
      // string. Any message containing an email address needs this.
      addressPlaceholder: "billing{'@'}acme.test",
      create: 'Create inbox',
      creating: 'Creating…',
      delete: 'Delete',
      members: 'Agents who work this inbox',
      assignment: 'New conversations go to',
      assignmentHint:
        'Only ever applies to a conversation nobody has taken. Agents who work this inbox are eligible; anyone deactivated or not currently taking work is skipped.',
      strategies: {
        manual: 'Nobody, until someone picks it up',
        roundRobin: 'Each agent in turn',
        leastBusy: 'Whoever has the least on',
      },
      signature: 'Signature',
      signatureHint:
        'Appended to every public reply from this inbox. Internal notes never get one. Placeholders work here.',
      // Braces escaped as literals. A bare {name} here would be interpolated
      // and render as nothing, and the whole point of this string is to show
      // what a token looks like.
      signaturePlaceholder: "— {'{{agent.first_name}}'}, {'{{tenant.name}}'}",
    },
    businessHours: {
      title: 'Business hours',
      timezone: 'Timezone',
      timezoneHint: 'Hours are local to this timezone. Daylight saving is handled automatically.',
      openNow: 'Open right now.',
      closedNow: 'Closed right now.',
      closed: 'Closed',
      addInterval: 'Add hours',
      days: {
        0: 'Sunday',
        1: 'Monday',
        2: 'Tuesday',
        3: 'Wednesday',
        4: 'Thursday',
        5: 'Friday',
        6: 'Saturday',
      },
    },
    invitations: {
      title: 'Invitations',
      email: 'Email',
      emailPlaceholder: "colleague{'@'}example.com",
      role: 'Role',
      send: 'Send invitation',
      sending: 'Sending…',
      pending: 'Pending',
      none: 'No invitations waiting to be accepted.',
      expires: 'Expires',
      revoke: 'Revoke',
    },
    company: {
      title: 'Company details',
      // The braces are escaped through literal interpolation. vue-i18n reads a
      // bare {tenant} as a named placeholder and renders it as nothing, which
      // is how a sentence about placeholders loses the placeholder it names.
      hint: "How customers are told to reach you. These fill the {'{{tenant.*}}'} placeholders in signatures and saved replies.",
      legalName: 'Public name',
      legalNameHint: 'Left empty, replies sign off as "{name}".',
      supportEmail: 'Support email',
      supportPhone: 'Support phone',
      website: 'Website',
      websiteHint: 'Include https://, or the link will not work in a customer\u2019s mail client.',
      address: 'Address',
    },
    auditLog: {
      title: 'Audit log',
      hint: 'Who changed access or configuration, and when. Entries are never edited or removed.',
      none: 'Nothing has been recorded yet.',
      filter: 'Show',
      all: 'Everything',
      system: 'System',
      loadMore: 'Load older',
      showing: 'Showing {count} of {total}',
      subject: 'on {type} #{id}',
      // Each action gets a written label rather than the stored value under a
      // CSS capitalize. That shortcut put the raw enum on screen once already,
      // which made the English the database value by accident.
      //
      // Keyed in camelCase, not by the action value. vue-i18n splits a key
      // path on dots, so a literal 'user.role_changed' key is looked up as
      // actions → user → role_changed, finds nothing, and renders the path,
      // which is the raw enum again, by a different route. The view converts.
      actions: {
        userRoleChanged: 'Changed a role',
        userDeactivated: 'Deactivated someone',
        userReactivated: 'Reactivated someone',
        invitationIssued: 'Invited someone',
        invitationRevoked: 'Revoked an invitation',
        invitationAccepted: 'Accepted an invitation',
        inboxCreated: 'Created an inbox',
        inboxUpdated: 'Changed an inbox',
        inboxDeleted: 'Deleted an inbox',
        tagDeleted: 'Deleted a tag',
        tagMerged: 'Merged tags',
        conversationMerged: 'Merged conversations',
        businessHoursUpdated: 'Changed business hours',
        tenantProfileUpdated: 'Changed company details',
        cannedResponsePromoted: 'Shared a saved reply',
        cannedResponseDeleted: 'Deleted a saved reply',
      },
    },
  },

  profile: {
    title: 'Your profile',
    hint: 'Your name as colleagues and customers see it, and how the team reaches you.',
    name: 'Display name',
    nameHint: 'Shown on your messages and in the audit log.',
    firstName: 'First name',
    lastName: 'Last name',
    partsHint:
      'Used by signatures and saved replies. Left empty, your display name is split at the first space.',
    phone: 'Phone',
    phoneHint: 'Visible to colleagues only. It is never shown to customers and has no placeholder.',
    emailNotifications: 'Also email me about new messages',
    emailNotificationsHint:
      'Off by default. Notifications appear in the app; turn this on if you want them in your inbox as well.',
    acceptsAssignments: 'Send me new conversations',
    acceptsAssignmentsHint:
      'Turn this off while you are away. Inboxes that hand out work automatically will skip you, and you keep everything you are already holding.',
    failed: 'Those details could not be saved.',
  },

  status: {
    open: 'Open',
    pending: 'Pending',
    snoozed: 'Snoozed',
    resolved: 'Resolved',
    closed: 'Closed',
  },

  priority: {
    low: 'Low',
    normal: 'Normal',
    high: 'High',
    urgent: 'Urgent',
  },

  /** Labels for the stored role values, so no screen renders the enum itself. */
  role: {
    owner: 'Owner',
    admin: 'Admin',
    agent: 'Agent',
  },
}
