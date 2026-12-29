# Email app for Mailflare

<img src="screenshots/cover.png" alt="Mail">

<table>
  <tr>
    <td align="center" valign="top"><img src="screenshots/inbox.png" alt="Inbox" width="320"><br>Inbox</td>
    <td align="center" valign="top"><img src="screenshots/assistant.png" alt="Manage domains" width="320"><br>Assistant</td>
    <td align="center" valign="top"><img src="screenshots/user-settings.png" alt="Calendar" width="320"><br>Settings</td>
    <td align="center" valign="top"><img src="screenshots/extensions.png" alt="Booking" width="320"><br>Extensions</td>
  </tr>
</table>

The mail app for [Mailflare](https://github.com/coworkinc/mailflare): email on your own domains, for you and your team.

## What you get

- Personal and shared mailboxes, with aliases and access control
- Inbox with conversations, folders, labels, search and snooze
- Drafts, scheduled send, undo send, templates and follow-up reminders
- Spam filtering, promotions sorting, inbox rules and auto-replies
- Use other mail apps through JMAP

## Settings

| Settings | What you can change |
| --- | --- |
| Inbox | Reading layout, writing defaults, signature, shortcuts, spam, promotions, images, trash and auto-reply |
| Subscriptions | Mailing lists you receive |
| Rules | Sort incoming mail automatically |
| Send as | Other addresses you can send from, when allowed |
| Mailboxes | Your mailboxes and aliases, if you have permission |

## Admin settings

| Admin | What you can change |
| --- | --- |
| General | Attachment limits, link expiry, send-as and spam brand names |
| Mailboxes | Create and manage mailboxes |
| Deliverability | DMARC and TLS reports, MTA-STS, blocked recipients |
| Routing | Reject, forward or catch-all rules for a domain |
| Webhooks | Notify other services |

## Providers

Choose how each domain sends and receives.

| Provider | Send | Receive |
| --- | --- | --- |
| [Cloudflare Email](https://github.com/coworkinc/plugin-email-cloudflare) | Yes | Yes |
| [Resend](https://github.com/coworkinc/plugin-email-resend) | Yes | Yes |
| [Amazon SES](https://github.com/coworkinc/plugin-email-ses) | Yes | Yes |
| [SMTP](https://github.com/coworkinc/plugin-email-smtp) | Yes | No |
| [IMAP](https://github.com/coworkinc/plugin-email-imap) | No | Yes |

## Plugins

| Plugin | What it adds |
| --- | --- |
| [Spam model (SpamML)](https://github.com/coworkinc/plugin-email-spamml) | Better spam detection (included by default) |
| [Spam filter (SpamLite)](https://github.com/coworkinc/plugin-email-spamlite) | Rule-based spam filter, instead of SpamML |
| [Read receipts](https://github.com/coworkinc/plugin-email-tracking) | See when a sent message is opened |
| [Conversation notes](https://github.com/coworkinc/plugin-email-notes) | Notes shared with your team |
| [Unified inbox](https://github.com/coworkinc/plugin-email-unified-inbox) | All inboxes in one menu |
| [Email accounts](https://github.com/coworkinc/plugin-email-client) | Add Gmail, Outlook or any IMAP account |

## Install

List it in Mailflare's `mailflare.config.json`; the build downloads it:

```json
{ "plugins": { "app-email": "1.1.1" } }
```

To work on it, clone this repository into `extensions/plugin-app-email` of a Mailflare checkout (a folder with `.git` is never replaced). Tests run from Mailflare's folder with `npm test`.
