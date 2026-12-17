# Feedback form patterns in shipped products

Dated 2026-12-17. What fields appear in real in-app feedback forms, in what
order, with what defaults, plus the form UX evidence behind those choices.
It exists to ground the redesign of the Feedback Form widget (picker plus name
and email, not only Bug / Idea / Other plus a note).

## How to read this

- Every claim carries a URL. "Unverified" means no primary source was found or
  the page could not be opened. Nothing marked unverified is guessed.
- Sources are official docs, help centres, SDK source on GitHub, and live DOM
  reads of docs sites. Sentry's constants and GitHub Docs' strings were
  re-checked directly against their source files
  ([Sentry constants](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/feedback/src/constants/index.ts),
  [GitHub docs ui.yml](https://raw.githubusercontent.com/github/docs/main/data/ui.yml)).
- Where a fact came from a search summary or a third-party page, it is flagged
  "secondary".
- Hotjar's help centre blocked automated reads (HTTP 403), so its row is
  secondary. Linear, Notion, Slack, Figma, Loom, Stack Overflow, MDN and the
  Vercel dashboard feedback are unverified (login-gated or no widget found).
- Live DOM reads of Supabase and GitHub Docs clicked the "No" vote, which posts
  on click. Two real votes were probably sent. No form was submitted.

## 1. Comparison table

Order is the order on screen. "Opt" is optional, "Req" is required.
Dashes mean the product has no such field. "?" is unverified.

### A. Bug-report and contact widgets

| Product                                                                                           | Fields in order                                                                                                                                                                                       | Required                                                                                     | Identity (name/email)                                                                                                                                                                                                                               | Type control                                                                                                                                           | Rating                                                                                     | Screenshot / attach                                                                   | Submit / cancel                                                                                                                                            | Thank-you                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Sentry User Feedback](https://docs.sentry.io/platforms/javascript/user-feedback/configuration/)  | Name, Email, Description, "Add a screenshot" ([Form.tsx](https://github.com/getsentry/sentry-javascript/blob/develop/packages/feedback/src/modal/components/Form.tsx); screenshot position secondary) | Description always. Name and email opt by default (`isNameRequired`/`isEmailRequired` false) | Both shown by default (`showName`/`showEmail` true). `Sentry.setUser()` prefills them but does not hide them. Hidden only if `showX` is false, then a hidden input still sends the value                                                            | None                                                                                                                                                   | None                                                                                       | `enableScreenshot` default true, auto-hidden on mobile                                | "Send Bug Report" / "Cancel" ([constants](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/feedback/src/constants/index.ts)) | "Thank you for your report!" for 5000 ms ([Dialog.tsx](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/feedback/src/modal/components/Dialog.tsx)) |
| [Vercel Toolbar comments](https://vercel.com/docs/comments/using-comments.md)                     | One comment composer (mentions, emoji, Markdown)                                                                                                                                                      | ?                                                                                            | No fields. "You must be logged in to create a comment"                                                                                                                                                                                              | None                                                                                                                                                   | None                                                                                       | Plus icon uploads a file. Camera icon and drag-select screenshot (need the extension) | ?                                                                                                                                                          | ?                                                                                                                                                                                |
| [Userback](https://support.userback.io/en/articles/10660327-create-and-edit-your-userback-widget) | Default set starts Header, Name, Email, Description. Admin can add Rating, Title, Category, Priority, Custom ([add field](https://support.userback.io/knowledge/add-a-custom-field-to-your-widget))   | Per-field toggle, defaults ?                                                                 | `Userback.name`/`.email` prefill ([prefill](https://docs.userback.io/docs/prefill-fields.md)). Hiding when prefilled ?                                                                                                                              | Bug / Idea / General each has its own form. With AI Assist (default on) the type is auto-classified, reporter picks nothing. Reporter-facing control ? | 1 to 5 numeric field ([changelog](https://docs.userback.io/changelog/1-5-feedback-rating)) | Tools toggles: Screenshot, Screen Recording, Attachment                               | ?                                                                                                                                                          | ?                                                                                                                                                                                |
| [Usersnap](https://help.usersnap.com/docs/form)                                                   | Header, user email, assignee, checkboxes, poll options, raters, disclaimer, screenshots, custom fields. Order and defaults ?                                                                          | ?                                                                                            | Email prefilled from `api.init` ([examples](https://help.usersnap.com/docs/website-widget-api-examples)). Docs suggest removing email for signed-in users ([best practices](https://help.usersnap.com/docs/how-to-increase-your-feedback-traffic))  | Bug / Idea / Question not confirmed                                                                                                                    | NPS, CSAT, CES ([types](https://help.usersnap.com/docs/project-types))                     | Screenshot element                                                                    | ?                                                                                                                                                          | ?                                                                                                                                                                                |
| [Marker.io](https://help.marker.io/en/articles/4406960-widget-forms)                              | Mirrors the connected tracker's fields. Guest form is simpler than Member form. Order ?                                                                                                               | Mandatory fields get an asterisk (tracker-defined)                                           | Name and email asked only when the reporter is unrecognised. Skipped for logged-in users, `markerConfig.reporter`, `Marker.setReporter()` ([how-to](https://help.marker.io/en/articles/7211928-how-to-report-issues-without-asking-for-name-email)) | ?                                                                                                                                                      | ?                                                                                          | ?                                                                                     | ?                                                                                                                                                          | ?                                                                                                                                                                                |
| [BugHerd public feedback](https://bugherd.com/blog/customising-the-public-feedback-tab)           | Option menu, then comment ("write a comment or describe a problem"), email ("your email address")                                                                                                     | Email opt by default, `required: "true"` makes it mandatory                                  | Email only, no name field. `reporter` prefills it                                                                                                                                                                                                   | "Choose an option": specific part of the page, or the page as a whole. Not bug/idea                                                                    | None                                                                                       | The widget takes none                                                                 | "send feedback" / ?                                                                                                                                        | "Your feedback was sent." plus "close"                                                                                                                                           |

### B. Support and contact widgets

| Product                                                                                                                            | Fields in order                                                                                                                                                                                                                                                                                                                                             | Required                                                                                 | Identity                                                                                                                                                                                                                                                                                                                                                          | Type control                                                                                                                                                                            | Rating | Attach                                   | Submit / cancel                                                                                                                                                           | Thank-you      |
| ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| [Zendesk Web Widget (Classic)](https://developer.zendesk.com/api-reference/widget/contact_form/)                                   | Name, email, description ("How can we help you?"), custom ticket fields. No subject unless `subject` is set ([settings](https://developer.zendesk.com/api-reference/widget/settings/); [help](https://support.zendesk.com/hc/en-us/articles/4408834218522-Using-custom-ticket-fields-and-ticket-forms-with-the-Web-Widget-Classic)). Defaults of required ? | Name can be removed or made required. Others ?                                           | Messaging widget takes name/email from end-user authentication ([help](https://support.zendesk.com/hc/en-us/articles/4408831209754-How-do-I-prefill-the-user-contact-form-in-the-widget)). A [community post](https://community.zendesk.com/chat-messaging-13/authenticated-users-are-still-asked-for-name-and-email-13044) says signed-in users were still asked | With ticket forms on, a first step "Please select your issue". Control ?                                                                                                                | None   | `attachments` boolean                    | ?                                                                                                                                                                         | ?              |
| [Intercom Messenger](https://www.intercom.com/help/en/articles/2301967-require-leads-to-give-their-email-to-start-a-conversation)  | Message, then an email collector for leads                                                                                                                                                                                                                                                                                                                  | Email required when the setting is on. Send stays disabled until email and message exist | Asked only of leads and logged-out users. Known users come from app identity ([install](https://www.intercom.com/help/en/articles/168-install-intercom-on-your-web-app-to-support-and-onboard-logged-in-users))                                                                                                                                                   | ?                                                                                                                                                                                       | ?      | ?                                        | ?                                                                                                                                                                         | ?              |
| [Help Scout Beacon](https://docs.helpscout.com/article/1233-manage-contact-settings)                                               | Name (toggle), email (always), subject (toggle), message, attachments. Custom fields up to 5 (plan-gated)                                                                                                                                                                                                                                                   | Name and subject required when enabled. Inbox-required custom fields stay required       | `identify` prefills and hides name and email. `prefill` keeps them visible and editable ([Beacon API](https://developer.helpscout.com/beacon-2/web/javascript-api/))                                                                                                                                                                                              | Custom field, can act as a category. Control ?                                                                                                                                          | None   | "Allow attachments": 3 files, 10 MB each | Beacon 2 defaults, secondary and not re-checked: "Send a message"; heading "We're on it!" ([API](https://developer.helpscout.com/beacon-2/web/javascript-api/)). Cancel ? | "We're on it!" |
| [Freshdesk help widget](https://support.freshdesk.com/support/solutions/articles/239273)                                           | Simple form: name, email, subject, description. Or all ticket fields from a chosen ticket form                                                                                                                                                                                                                                                              | ?                                                                                        | Identify API fills name and email ([customising](https://support.freshdesk.com/support/solutions/articles/50000000032-customizing-the-help-widget)). Hidden or disabled mandatory fields must be prefilled ([API](https://developers.freshdesk.com/widget-api))                                                                                                   | Ticket form chooser. Control ?                                                                                                                                                          | None   | 5 files, 25 MB. "Take screenshot" button | Strings configurable via `setLabels`, defaults ?                                                                                                                          | ?              |
| [Jira Service Management widget](https://support.atlassian.com/jira-service-management-cloud/docs/embed-a-widget-onto-a-web-page/) | One admin-picked default request type's fields. A community answer lists Summary, Description, Priority, Components, Fix Versions, Attachments ([community](https://community.atlassian.com/forums/Jira-Service-Management/Customizable-Widget/qaa-p/3170123), not official)                                                                                | Widget errors until unrenderable required fields are made optional                       | Open portals need no login. Email prefill ?                                                                                                                                                                                                                                                                                                                       | Users can search request types and KB articles ([community](https://community.atlassian.com/forums/Jira-Service-Management/Widget-request-type/qaq-p/1505016), not official). Control ? | ?      | Attachments (community)                  | ?                                                                                                                                                                         | ?              |

### C. Surveys and feedback boards

| Product                                                                                         | Fields in order                                                                                                                                                                                                                           | Required                                              | Identity                                                                                                                                           | Type control                     | Rating                                                                      | Attach                                                 | Submit / cancel                 | Thank-you                                                                  |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------- | -------------------------------------------------------------------------- |
| [HubSpot surveys](https://knowledge.hubspot.com/customer-feedback/create-a-custom-survey)       | Admin builds it. Types include star rating, radio, single-line text, dropdown. Follow-up text appears through dependent fields ([logic](https://knowledge.hubspot.com/customer-feedback/use-dependent-fields-in-custom-feedback-surveys)) | "Make this field required" toggle, default not stated | No email question type documented. Respondents match through the trigger or email send                                                             | Radio or dropdown, admin-built   | Star or circle icon, "Reverse scale" option. NPS and CSAT are fixed modules | None documented                                        | ?                               | Header and body text, optional image                                       |
| [Hotjar Feedback](https://planet4.greenpeace.org/manage/integrate/hotjar/feedback/) (secondary) | Q1 "How would you rate your experience?" with rating, Q2 optional email ask, Q3 thank-you text                                                                                                                                            | Not stated                                            | Email asked in Q2. Prefill ?                                                                                                                       | None found                       | Emoji or star, 1 to 5 ([tips](https://www.hotjar.com/feedback/tips))        | Automatic or user-chosen screenshot, highlight an area | ?                               | Q3 editable message                                                        |
| [PostHog surveys](https://posthog.com/docs/surveys/creating-surveys.md)                         | Per question: type, label, choices, description, button text                                                                                                                                                                              | ?                                                     | No name or email question type. Identity from the identified user or `distinct_id`                                                                 | Single and multiple choice       | Emoji and number types                                                      | None documented                                        | Button text editable, default ? | Confirmation message editable, auto-hides after 5 s (an appearance option) |
| [Canny](https://help.canny.io/en/articles/5754243-the-create-post-form)                         | Per board. API suggests title, details, optional category ([API](https://canny.io/docs/api)). Default labels and order ?                                                                                                                  | ?                                                     | ?                                                                                                                                                  | Category when enabled. Control ? | None                                                                        | "Link to a file" custom field, Pro plans               | ?                               | ?                                                                          |
| [Featurebase widget](https://help.featurebase.app/articles/4711831-feedback-widget)             | Title, Description, then per-category custom fields (text, select, file, ...) ([custom fields](https://help.featurebase.app/articles/9231869-custom-fields-for-post-form))                                                                | "Required field" toggle per custom field. Built-ins ? | Identify call or JWT links the user ([install](https://help.featurebase.app/articles/1261560-feedback-widget-installation)). What the form shows ? | Board/category picker, control ? | None                                                                        | "Take a screenshot" button                             | ?                               | "Portal link" shown after submit (option)                                  |

### D. Page-helpful prompts and OS feedback

| Product                                                                                                                                                                                       | Fields in order                                                                                                                                                       | Required                                                   | Identity                         | Type control                                                                       | Rating        | Attach                        | Submit / cancel                          | Thank-you                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------------- | ------------- | ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------ |
| [Stripe docs](https://docs.stripe.com/payments/accept-a-payment) (live DOM)                                                                                                                   | "Was this page helpful?" Yes / No, then reason radios, then (under "Another reason") textarea "Tell us more about your experience."                                   | Reasons not required                                       | None                             | Radio list of reasons: No gives "What went wrong?", Yes gives "What did you like?" | Binary        | None                          | "Submit" / no Cancel                     | ?                                                                  |
| [Vercel docs](https://vercel.com/docs/functions) (live DOM)                                                                                                                                   | "Was this helpful?" 4 emoji radios ("Hate it", "Not great", "It's okay", "Love it!"), then textarea "Your feedback..."                                                | Textarea optional                                          | None                             | None                                                                               | 4-point emoji | None                          | "Send" / no Cancel                       | ?                                                                  |
| [GitHub Docs](https://docs.github.com/en/get-started/start-your-journey/about-github-and-git) ([source](https://raw.githubusercontent.com/github/docs/main/src/events/components/Survey.tsx)) | "Was this Doc helpful?" Yes / No, then textarea "Can you tell us more about your rating? (Optional)", then email "Leave your email if we can contact you. (Optional)" | Nothing required. Send disabled while the email is invalid | Email optional, never prefilled  | None                                                                               | Binary        | None                          | "Send" and "Cancel", plus a privacy link | "Thank you! We received your feedback." shown right after the vote |
| [Supabase docs](https://supabase.com/docs/guides/auth) (live DOM)                                                                                                                             | "Is this helpful?" Yes / No only                                                                                                                                      | n/a                                                        | None                             | None                                                                               | Binary        | None                          | none                                     | "Thanks for your feedback!" inline                                 |
| [Cloudflare docs](https://developers.cloudflare.com/workers/) (live DOM)                                                                                                                      | "WAS THIS HELPFUL?" Yes / No, then reasons (No: Hard to understand, Incorrect information, Missing the information, Other), then textarea                             | ?                                                          | None                             | Reason list                                                                        | Binary        | None                          | "Submit" / no Cancel                     | ?                                                                  |
| [GitBook docs](https://docs.gitbook.com/) (live DOM)                                                                                                                                          | "Was this helpful?" 3 icons (Yes, Not sure, No), then textarea (aria-label "Anything you'd like to add?")                                                             | ?                                                          | None                             | None                                                                               | 3-way         | None                          | "Submit"                                 | ?                                                                  |
| [Mintlify](https://mintlify.com/docs/optimize/feedback.md)                                                                                                                                    | Thumbs, contextual free text, code-snippet feedback, edit suggestions, raise issue (docs only; reader-facing labels unverified)                                       | ?                                                          | Optional email-collection toggle | None                                                                               | Thumbs        | None                          | ?                                        | ?                                                                  |
| [Chrome "Report an issue"](https://support.google.com/chrome/answer/95315?hl=en) / [ChromeOS](https://support.google.com/chromeos-beta/answer/10945970?hl=en)                                 | Description ("Tell us what's happening"), optional URL, email, attachment, screenshot and system-info checkboxes                                                      | Description                                                | Email optional                   | None                                                                               | None          | Screenshot, file, system info | "Send"                                   | ?                                                                  |
| [Apple Feedback Assistant](https://support.apple.com/en-ie/guide/feedback-assistant/fbad45b5bb25/mac)                                                                                         | Choose a topic, Continue, topic-specific questions, Add Attachment (diagnostics, screenshot, file)                                                                    | Some flagged, which ones ?                                 | Apple ID                         | Topic list                                                                         | None          | Yes                           | "Submit", then Accept data notice        | ?                                                                  |

Not documented anywhere I could reach: Linear in-app feedback fields
([contact page](https://linear.app/contact/support) is links only), Notion,
Slack, Figma, Loom, Instabug, Shake, Crisp, Front, Typeform, Survicate.

## 2. Tally

Denominators count only products where the fact was verified. "Of M" is the
number with evidence, not the number surveyed.

**Email**

- A typed email input is shown to at least some users: 12 of 24 products with
  evidence. Sentry, Userback, Usersnap, Marker.io, BugHerd, Help Scout,
  Freshdesk, Intercom, Hotjar (secondary), GitHub Docs, Chrome, Mintlify
  (toggle).
- No email input: Vercel Toolbar (login), Stripe, Vercel docs, Cloudflare,
  Supabase, GitBook, PostHog (built-in types), HubSpot (no question type).
  Canny, Featurebase and Jira are unverified.
- Inside the 8 contact and bug-report widgets with evidence, email is present
  in all 8, so it is a norm there. Inside the 6 docs "helpful" widgets it is
  present in 1 (GitHub), optional.
- Optional by default: Sentry, BugHerd, GitHub Docs (3 verified). Required:
  Help Scout (always asked), Intercom (when the lead setting is on). Required
  state unverified for Userback, Usersnap, Freshdesk, Marker.io, Hotjar.

**Name**

- A name input exists in Sentry, Userback, Help Scout (toggle), Freshdesk,
  Zendesk Classic (removable), Marker.io (only if unrecognised): 6 of 24.
  BugHerd, GitHub, Chrome and every docs widget have none.
- Optional by default only in Sentry. Help Scout makes it required when on.

**Known identity prefilled or skipped**

- 8 of 9 contact/bug widgets with identity APIs take a host-supplied user:
  Sentry, Userback, Usersnap, Marker.io, BugHerd, Help Scout, Freshdesk,
  Intercom. Zendesk's messaging widget also does, but a community report says
  authenticated users were still asked (unverified in practice).
- They split on what happens next. Hide: Help Scout `identify`, Marker.io,
  Intercom. Keep visible and editable: Sentry, Help Scout `prefill`. Docs
  suggest hiding: Usersnap. Unknown: Userback, BugHerd, Freshdesk.

**Type or category picker**

- A per-type form or category choice for the reporter: Userback (Bug / Idea /
  General, but AI-classified by default), Zendesk, Freshdesk, Jira and Canny
  (admin-defined ticket forms or request types), Apple. 6 of 24.
- Sentry has none, Vercel Toolbar none, BugHerd offers "specific part vs whole
  page", not bug vs idea.
- The control type (tabs, segmented, select, radio) is **unverified** for
  every one of those. Only Stripe and Cloudflare show a verified control, a
  radio list, and that is a reason list, not a type.

**Rating**

- A rating appears in 11 of 24: Userback (1 to 5, optional add-on), Usersnap,
  HubSpot (star), Hotjar (emoji or star), PostHog (emoji or number), Stripe,
  Vercel docs (4 emoji), GitHub, Supabase, Cloudflare, GitBook.
- Of the 6 docs widgets, 4 are binary Yes/No (Stripe, GitHub, Supabase,
  Cloudflare), 1 is 3-way (GitBook), 1 is a 4-point emoji scale (Vercel).
- None of the 8 contact/bug widgets with evidence puts a rating in the default
  form.

**Message / description field**

- A free-text field exists in all form-style products. Required: Sentry
  (always). Optional where stated: Vercel docs, GitHub, Stripe.
- In every docs widget with a textarea, it opens after the rating
  (Stripe, Vercel, GitHub, Cloudflare, GitBook): 5 of 6.

**Screenshot or attachment**

- 10 of 24: Sentry (default on), Vercel Toolbar, Userback, Freshdesk,
  Featurebase, Hotjar, Help Scout, Usersnap, Chrome, Apple. None of the 6
  docs widgets.

**Buttons**

- Submit wording in the 10 products where it is known: Send (Vercel docs,
  GitHub, Chrome, BugHerd "send feedback", Help Scout "Send a message"),
  Submit (Stripe, Cloudflare, GitBook, Apple), Send Bug Report (Sentry).
  "Send" or a "Send ..." phrase in 6, "Submit" in 4.
- A Cancel button is verified in only 2: Sentry and GitHub Docs. Stripe,
  Cloudflare, Vercel docs and Supabase have none.

**Thank-you state**

- Verified wording: Sentry "Thank you for your report!" (5 s), GitHub "Thank
  you! We received your feedback." (shown right after the vote, before the
  details), Supabase "Thanks for your feedback!", BugHerd "Your feedback was
  sent." with a close button, Help Scout "We're on it!" (secondary). Eight
  products have it unverified.

## 3. Form UX guidance

Single column and labels

- Nielsen Norman Group: "Present fields in a single column layout." and
  "Multiple columns interrupt the vertical momentum of moving down the form."
  Short related fields such as city/state/ZIP may share a row.
  https://www.nngroup.com/articles/web-form-design/
- Baymard (paraphrase): single-column layouts led to fewer skipped fields,
  misread fields and errors than multi-column ones. It gives no figures.
  https://baymard.com/blog/avoid-multi-column-forms
- Apple HIG: "Stack multiple text fields vertically when possible."
  https://developer.apple.com/design/human-interface-guidelines/text-fields.md
- NN/g: labels above their fields make a form easier to scan, at the cost of
  height. https://www.nngroup.com/articles/form-design-white-space/
- NN/g on placeholders: "Without labels, users cannot check their work before
  submitting a form." https://www.nngroup.com/articles/form-design-placeholders/
- GOV.UK: "Do not use placeholder text in place of a label, or for hints or
  examples." https://design-system.service.gov.uk/components/text-input/
  And "Labels must be aligned above the textarea they refer to."
  https://design-system.service.gov.uk/components/textarea/
- Adam Silver (Smashing excerpt) quotes Wroblewski on float labels: "you could
  simply put labels above inputs & get all the benefits/none of the issues."
  https://www.smashingmagazine.com/2018/10/form-design-patterns-excerpt-a-registration-form/
- Wroblewski's slides reportedly call top labels fastest for familiar data.
  Search summary only, unverified. https://static.lukew.com/WebForms_LukeW_101209.pdf

Marking optional fields

- GOV.UK: "in most contexts, add '(optional)' to the labels of optional
  fields." https://design-system.service.gov.uk/patterns/question-pages/
- NN/g: "marking the optional fields does lighten the user's cognitive load."
  Not marking them is "not a deal breaker."
  https://www.nngroup.com/articles/required-fields/
- NN/g also advises "only 1 or 2 optional fields, and clearly label them as
  optional." https://www.nngroup.com/articles/web-form-design/
- Carbon gives the rule: mark whichever kind is the minority.
  https://carbondesignsystem.com/patterns/forms-pattern/
- Real use: GitHub Docs spells "(Optional)" in the label
  ([ui.yml](https://raw.githubusercontent.com/github/docs/main/data/ui.yml)),
  and Sentry marks "(required)" instead
  ([constants](https://raw.githubusercontent.com/getsentry/sentry-javascript/develop/packages/feedback/src/constants/index.ts)).
  The two products pick opposite sides because their majority differs.

Email and identity

- GOV.UK: "When asking users for their email address, you must: make it clear
  why you're asking", and set `type="email"` and `autocomplete="email"`.
  https://design-system.service.gov.uk/patterns/email-addresses/
- GOV.UK: "Only ask for people's names if you need that information to deliver
  a service." Use one "Full name" field with `autocomplete="name"`.
  https://design-system.service.gov.uk/patterns/names/
- Silver: "If you need that information later, for whatever reason, ask for it
  then." (Smashing excerpt, link above.)
- NN/g's feedback guidance does not address collecting contact details.
  https://www.nngroup.com/articles/user-feedback/
- No primary source found on hiding known data for signed-in users.
  **Unverified.** The product evidence above (Help Scout `identify`, Marker.io,
  Usersnap) is the only support.

Select, radio, segmented for 3 to 5 options

- GOV.UK: a select "should only be used as a last resort in public-facing
  services", and some users "find selects very difficult to use."
  https://design-system.service.gov.uk/components/select/
- NN/g: "Lists of standalone radio buttons for single selection are
  appropriate when there is a small number of options available."
  https://www.nngroup.com/articles/listbox-dropdown/
- Baymard (search summary, unverified wording): drop-downs are a poor choice
  under about 5 options, since radios let users scan without opening.
  https://baymard.com/blog/drop-down-usability
- Apple HIG: segmented controls suit "closely related choices", should have
  "no more than about five segments on iPhone", and "clearly show their
  selection state."
  https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md
- Not found: a primary source that compares segmented control with radios for
  3 to 5 options on the web. **Unverified.**

Field count versus completion

- NN/g: "Every time you cut a field or question from a form, you increase its
  conversion rate." https://www.nngroup.com/articles/web-form-design/
- Baymard (checkout): 11.3 fields on average in 2024, "most sites need only 8
  form fields in total", and field count affects usability "far more than the
  number of steps." https://baymard.com/blog/checkout-flow-average-form-fields
- Imagescape's 11-to-4 fields test (a 160% rise in submissions) is secondary
  and unopened. **Unverified.** https://imagescape.com/filer/canonical/1455648270/152
- HubSpot / Zarrella (40,000+ landing pages): fewer fields convert better,
  with a shallower slope than expected. Per-field numbers not verified.
  https://blog.hubspot.com/blog/tabid/6307/bid/6746/which-types-of-form-fields-lower-landing-page-conversions.aspx
- These are checkout and landing-page results, not in-product feedback.
  No source on feedback-form completion by field count was found.

Feedback forms specifically

- NN/g: a feedback survey "should take around 1 minute", with open text last;
  make the text field optional; reveal a follow-up after a qualifying answer;
  explain in microcopy how the feedback is used. Its Mint example is thumbs up
  or down plus an optional 500-character field.
  https://www.nngroup.com/articles/user-feedback/
- GOV.UK feedback component: "Is this page useful?" Yes/No, with "Report a
  problem" opening two boxes. Search summary only, email question unconfirmed.
  https://insidegovuk.blog.gov.uk/2022/03/28/making-the-gov-uk-feedback-component-more-accessible

Validation and touch

- NN/g: "Ideally, all validation should be inline", the message "below or next
  to the problem field." https://www.nngroup.com/articles/errors-forms-design-guidelines/
- GOV.UK: put the error "after the question text and hint text" and "Do not
  clear any form fields." https://design-system.service.gov.uk/components/error-message/
- Smashing: show an error when a user leaves a non-empty field and validate
  empty fields only on submit.
  https://www.smashingmagazine.com/2022/09/inline-validation-web-forms-ux/
- Apple HIG: iOS controls are 44 x 44 pt by default.
  https://developer.apple.com/design/human-interface-guidelines/accessibility.md
- NN/g: touch targets at least 1 cm x 1 cm.
  https://www.nngroup.com/articles/touch-target-size/

Not found (unverified): Material Design text-field and 48dp guidance, NN/g's
placeholder-free page variants, and the GOV.UK "ask users for" pages, all of
which returned empty or 404.

## 4. Implications for Sentimeter

These are four shapes the evidence supports. They are inputs for design, not a
decision. Sentimeter widgets sit in a 288px container, are host-themed, and
leave identity to the host, so each shape lets the host pass a known user.

1. **Rating, then optional note, then Send (no identity).** Faces or words
   first, a textarea that opens after the pick, one "Send" button. This is the
   most common shape among docs widgets: Stripe, Vercel docs, GitHub Docs,
   Cloudflare, GitBook, and the NN/g guidance to keep text optional and reveal
   it after an answer. It is also what the current widgets already do, so it is
   the baseline, not the redesign.
2. **Picker, message, optional name and email (the "real form").** Stacked,
   labels above, "(Optional)" on name and email, message required, email typed
   `email`. Sentry is the closest match (Name, Email, Description, optional
   screenshot, Send and Cancel). Help Scout and Freshdesk use the same four
   fields. Add a host `user` input that prefills the fields, as Sentry,
   Usersnap and BugHerd do, or hides them as Help Scout `identify`, Marker.io
   and Intercom do, so signed-in users never retype.
3. **Email asked only when a reply makes sense.** Show the email field after
   the message or after a negative pick, with a reason in its label, as GitHub
   Docs does ("Leave your email if we can contact you. (Optional)", shown after
   the vote). Supported by GOV.UK ("make it clear why you're asking") and
   Silver ("ask for it then"). This keeps the common path to two fields.
4. **Type picker as a short row of 3 options, then the message.** Bug, Idea,
   Question (or the existing Bug / Idea / Other) as radios or a segmented row,
   with a screenshot toggle as the only attachment. Userback (per-type forms),
   Zendesk, Freshdesk, Jira and Canny all separate types, and Sentry adds the
   screenshot toggle. The control type is unverified in every product I
   found, so the segmented-versus-radio choice rests on Apple's five-segment
   ceiling and NN/g's small-list radio rule, not on a shipped example. Check
   how three labels fit at 288px before choosing.

Open questions this research cannot answer: how many people complete a
feedback form with name and email versus without, whether hiding identity for
signed-in users raises completion, and how segmented controls compare with
radios in a narrow popover. All three would need a test inside real hosts.
