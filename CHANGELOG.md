# Changelog

Generated from [Conventional Commits](https://www.conventionalcommits.org) by
[git-cliff](https://git-cliff.org). Releases older than the earliest entry below
predate this changelog — see `git log` for their history.

## [0.9.57] - 2026-12-18

### Features

- (interview) Show buttons and messages in Indonesian to respondents

## [0.9.56] - 2026-12-18

### Features

- (interview) Show buttons and messages in Portuguese to respondents
- (guide) Base a condition on the answers to a Likert grid

### Bug Fixes

- Refuse framing by other sites, except the interview pages

### Preview

- [report] (analysis) Define who the analysis is about once, as a sample
- [codebook] (analysis) Explain Explore's controls in fewer words

### Internal

- Describe how analysis views take their sample

## [0.9.55] - 2026-12-16

### Bug Fixes

- Stop open pages from resetting every few minutes
- Keep unsaved setup changes when another section is saved

### Internal

- Re-seed page state only when its own data changes

## [0.9.54] - 2026-12-16

### Features

- (admin) Show each EC2 instance's backup rank and zone on the AWS page
- (distribution) Say when a project is inactive and what that means

### Preview

- [participants] Explain why emails cannot be sent while a project is inactive

## [0.9.53] - 2026-12-15

### Features

- (distribution) Animate the logo while the QR code updates

### Bug Fixes

- (interview) Stop recording answer events after the interview has ended

## [0.9.52] - 2026-12-15

### Bug Fixes

- (collab) Stop collaborator names overlapping when moving between avatars

## [0.9.51] - 2026-12-15

### Bug Fixes

- (guide) Stop a slider with a step of 0 from freezing the page
- (guide) Warn when a survey item's min is above its max
- (interview) Show respondents the nearest allowed numbers when an answer is off the step
- (guide) Say that a slider needs both a min and a max

## [0.9.50] - 2026-12-14

### Features

- (interview) Let projects block pasting into answers
- (interviews) Show where respondents pasted, copied or left the page while answering

## [0.9.49] - 2026-12-12

### Features

- (interview) Show buttons and messages in Kinyarwanda and Haitian Creole to respondents

## [0.9.48] - 2026-12-09

### Bug Fixes

- (guide) Stack the header buttons on narrow screens
- (setup) Show the language code in a narrow action bar

## [0.9.47] - 2026-12-08

### Features

- (projects) Show which languages are fully supported
- (survey) Let researchers name the "Other" option

### Bug Fixes

- (setup) Reload welcome and consent when switching projects

### Preview

- [partner_api] (integrations) Manage API keys and webhooks from the dashboard
- [partner_api] (integrations) Widen the dialogs and default keys to 90 days

### Internal

- [partner_api] (api) Regenerate the SDK for partner integrations
- (api) Regenerate the SDK for a project's folder id
- (dashboard) Move DashboardModal to lib and allow leaving out Cancel
- (ui) Extract SearchPicker from ModelPicker
- (api) Regenerate the SDK for the "Other" label

## [0.9.46] - 2026-12-04

### Preview

- [interview_flow] (guide) Add interactive interview flow view

## [0.9.45] - 2026-12-04

### Features

- (dashboard) Prompt for a title when cloning a project

### Bug Fixes

- (sidebar) Restore the compact default width

### Internal

- (onboarding) Remove the project cloning tour step

## [0.9.44] - 2026-12-03

### Bug Fixes

- (sidebar) Keep the active page arrow visible at larger font sizes
- (auth) Report sign-in outages and auto-submit verification codes
- (survey) Give ranking choice labels more space

## [0.9.43] - 2026-12-03

### Features

- (simulations) Download interviews and delete selected runs
- (survey) Rankings start empty and rank between a fewest and a most
- (interviews) Download survey answers as one table
- (interviews) Download every interview in the list without selecting them

### Bug Fixes

- (setup) Refresh advanced settings when switching projects
- (guide) Keep probe changes in separate version comparison list items

### Internal

- (api) Regenerate the SDK

## [0.9.42] - 2026-11-29

### Internal

- (release) Drop the unused github_token build secret

## [0.9.41] - 2026-11-28

### Features

- (setup) Choose how closely probes keep to the suggested probes

### Bug Fixes

- (interview) Say the interview is getting ready instead of reconnecting
- (interview) Show a moving wave while the interview gets ready

### Internal

- (api) Regenerate the SDK for probe steering
- (api) Regenerate the SDK for the model_unavailable error code

## [0.9.40] - 2026-11-27

### Features

- (admin) Show and filter users' preview features

### Internal

- Describe per-feature preview access
- Point references to the deploy repo at platform

## [0.9.39] - 2026-11-27

### Features

- (admin) Give preview features out one by one

### Internal

- (api) Regenerate the SDK for per-feature preview access

## [0.9.38] - 2026-11-25

### Features

- (projects) Copy a project from a version of its content

### Bug Fixes

- (guide) Show guide images in the editor preview and the PDF export
- (consent) Style attachment cards apart from text links

### Internal

- (api) Regenerate the SDK for copying a project from a version

## [0.9.37] - 2026-11-25

### Features

- (consent) Attach PDFs to the consent

### Bug Fixes

- (interview) Remove stray edges from the progress bar
- (interview) Don't lose or open early on a reconnect

## [0.9.36] - 2026-11-24

### Features

- (interview) Add Arabic and Swahili respondent text
- (interview) Lay out right-to-left languages right to left
- Show right-to-left content right to left in the dashboard

### Bug Fixes

- (interview) Keep the question still when its controls appear
- (interview) Keep long dialogs on screen and focus inside them
- (interview) Reword awkward respondent text

## [0.9.35] - 2026-11-20

### Features

- (tests) Let shared test links follow completion redirects

### Bug Fixes

- (survey) Require touching a Likert slider before sending
- (survey) Keep a grid row's clear button beside its statement

## [0.9.34] - 2026-11-20

### Features

- (header) Widen the project picker and its title

## [0.9.33] - 2026-11-20

### Bug Fixes

- (whats-new) Carry the last-seen marker across the version rename

### Internal

- (sdk) Regenerate for documentation of conditions with exclusive
- (sdk) Regenerate for the YYYY.MM-NN platform_version pattern

## [0.9.32] - 2026-11-20

### Features

- (guide) Let a checkbox condition require "and nothing else"
- (whats-new) Show which releases are new since your last visit

## [0.9.31] - 2026-11-19

### Features

- (setup) Show a warning icon when Try Interview skips questions
- (setup) Reorder probes, survey options and grid rows from the keyboard
- (setup) Explain probing limits in the question settings
- (setup) Move probing into its own panel on the question

### Bug Fixes

- (setup) Use a thin scrollbar in the guide outline
- (setup) Show the guide's warnings in one shade of amber
- Use thin scrollbars in text fields
- (setup) Keep the action bar from overflowing when the page is narrow

### Internal

- (setup) Remove alternative phrasings
- (sdk) Regenerate for a max_probes_time of 0

## [0.9.30] - 2026-11-19

### Features

- (dashboard) Close folder and project menus with Escape
- (setup) Let an interview be tried while questions or the contact email are unfinished

### Internal

- Note the database a worktree's app needs

## [0.9.29] - 2026-11-18

### Internal

- (deps) Update dependencies
- Reformat with prettier-plugin-svelte 4.2
- (deps) Update @xyflow/svelte to v2
- (deps) Update diff to v9

## [0.9.28] - 2026-11-18

### Features

- (setup) Don't let an invalid setup be tried, shared or published
- (welcome) Choose whether to show the contact and ID box
- (welcome) Make the contact email optional while the contact box is hidden

### Bug Fixes

- (admin) Keep failed EC2 starts on screen until dismissed
- (dashboard) Open folder and project menus upwards near the bottom
- (dashboard) Keep the dashboard's scroll position
- (guide) Highlight a question's empty main question, and add placeholders
- (setup) Draw the version status with the page
- (setup) Open the setup editors on the guide being edited
- (guide) Mark the outline entry being read
- (admin) Keep an instance's state pills apart when they wrap

## [0.9.27] - 2026-11-18

### Features

- (admin) Default new invitations to expire in 4 weeks
- (conditions) Let a question carry several conditions
- (interview) Show timed messages marked as a modal in a pop-up
- (admin) Take EC2 instances out of rotation from the AWS page

### Bug Fixes

- (sidebar) Use a thin, muted scrollbar on the dark sidebar
- (auth) Fit the login circle to the window, falling back to a card
- (admin) Keep the user detail panel within the visible table width
- (admin) Keep invitation expiry times when editing an invitation

### Internal

- (sidebar) Ignore hidden items in groups and the active match

## [0.9.26] - 2026-11-17

### Features

- (publish) Keep respondents' answers off test-only models
- (simulations) Compare interviewer models
- (tests) Share a test link from the setup pages
- (interview) Mark test interviews in the chat

### Bug Fixes

- (setup) Show an error instead of empty content when loading fails
- (setup) Redirect a project language the URL names but the project lacks
- (interview) Show an error instead of a blank page when an interview can't be created
- (survey) Require interaction before slider submission

### Internal

- Work on each branch in its own worktree
- (dev) Let BACKEND_PORT point the dev server at any backend
- Pair a frontend worktree with its own backend
- (deps) Install build-time-only packages as devDependencies

## [0.9.25] - 2026-11-17

### Features

- (interviews) Show the guide version in the interview and test result tables
- (guide) Dim snapshot numbers in the version history
- (interviews) Filter interviews by guide version
- (guide) Shuffle a Likert grid's rows
- (auth) Remember the "Remember me" choice on the login page
- (guide) Mark each probe with a bullet in the version comparison
- (survey) Add list and ranking questions

### Bug Fixes

- (auth) Hold demo refusals behind the restriction overlay

### Internal

- Delete gemini folder
- Remove outdated drag-and-drop docs

## [0.9.24] - 2026-11-14

### Features

- (assistance) Render assistant replies as markdown and enlarge the chat window

### Bug Fixes

- (assistance) Show every question and section the assistant generates in a turn
- (assistance) Number suggested sections where they would land and fit them in the small chat
- (guide) Say that the introduction and outro cannot hold questions

## [0.9.23] - 2026-11-13

### Features

- (guide) Shuffle the options of single and multiple choice items

## [0.9.22] - 2026-11-13

### Features

- (guide) Colour version history pills by kind
- (guide) Link guide errors to the question they are in
- (guide) Show "Same as draft" instead of compare and restore on matching versions

### Preview

- [participants] (email) Download attachments from the attachments list

## [0.9.21] - 2026-11-13

### Features

- (guide) Offer less/greater-than conditions on Likert items
- (survey) Show likert scale labels under the scale and stack long scales on phones
- (guide) Preview survey items at respondent width, on a computer or a phone
- (header) Open projects and languages in a new tab from the switchers
- (guide) Preview every survey item type at phone width, and scale the preview down instead of squeezing it

### Bug Fixes

- (coding) Announce the selected score value in the code menu
- (survey) Stack likert scales whose labels don't fit whole instead of breaking words
- (guide) Stop question and section edges from triggering add question/section
- (sidebar) Group the project sidebar with dashed separators, and never show two in a row
- (collab) Give everyone in a shared editor a different colour
- (guide) Keep the add question/section bar from covering the action bar
- (survey) Lay out likert scales, grids and sliders to fit every screen without breaking words
- (interview) Word the Danish redirect button as finishing the interview
- (interview) Use "Aa" as the message box placeholder in every language

### Internal

- (deps) Update dependencies to latest minor and patch versions
- (codebook) Stop Svelte Flow's empty delete key warning
- (survey) Audit every survey item's layout on each screen size, with screenshots on demand

## [0.9.20] - 2026-11-11

### Features

- (dashboard) Redesign the folder and project dialogs

### Bug Fixes

- (dashboard) Keep project menus above the next folder in archived folders

### Internal

- (sidebar) Reorder admin sidebar items
- (guide) Move the guide model and collab binding into $lib
- (guide) Move the guide tour out of the page
- (interview) Move the interview chat client into $lib
- (auth) Move clearAuthCookies into $lib/server/auth
- (explore) Share the paged-list logic between the four list queries
- (deps) Update @dnd-kit-svelte/svelte to 0.2.0

## [0.9.19] - 2026-11-11

### Features

- (interviews) Redirect respondents when an interview ends
- (guide) Add sections and questions between existing ones

### Bug Fixes

- Remove native button title on sidebar manifest
- (collab) Show pill tooltips as popovers and make pill text unselectable

## [0.9.18] - 2026-11-10

### Bug Fixes

- (setup) Pin the translation banner under the header, clear of the panels and pills

## [0.9.17] - 2026-11-10

### Bug Fixes

- (guide) Match the app's checkbox style in version compare
- (guide) Keep the version compare readable when text is rewritten

## [0.9.16] - 2026-11-10

### Features

- (onboarding) Say what is new in a reworded tour step
- (guide) Compare a version with the draft in the version history

### Bug Fixes

- (ui) Tighten project card titles and align their metadata rows

## [0.9.15] - 2026-11-10

### Features

- (survey) Add Likert grid questions
- (interview) Show answered survey items when an interview resumes
- (interview) Translate the welcome notice and interview buttons
- (interview) Translate connection notices and chat controls

### Bug Fixes

- (interview) Clear the busy notice once the interview resumes
- (survey) Keep a checkbox option that contains a comma whole
- (interview) Refine respondent interface translations
- (setup) Let clicks through beside the action bar
- (email) Keep the action bar at the foot of the page while it loads
- (ui) Keep the action bar the same distance from the bottom on every page
- (ui) Highlight the hovered row in the project switcher
- (ui) Tighten spacing between questions in the guide sidebar

### Preview

- [report] Break a Likert grid down by row

### Internal

- (ui) Share one action bar component across pages

## [0.9.14] - 2026-11-05

### Features

- (guide) Preview survey items as respondents see them
- (guide) Keep compatible settings when changing a survey item's type

### Bug Fixes

- (interview) Don't show text-less survey options as selected

## [0.9.13] - 2026-11-05

### Features

- (guide) Try the interview from a section or question

### Bug Fixes

- (interview) Let an interview open on a question

### Internal

- (api) Regenerate the client for starting a test part-way
- Note how the onboarding tours work

## [0.9.12] - 2026-11-05

### Features

- (dashboard) Manage folder collaborators from their own menu item
- (guide) Explain how suggested follow-up probes are used
- (dashboard) Explain who can be added as a folder collaborator
- (folders) Invite collaborators by email, and let them leave
- (guide) Spellcheck guide, welcome and consent text in the language being edited

### Bug Fixes

- (account) Confirm a new email address before switching to it

### Internal

- Allow small self-contained commits straight to main
- (api) Regenerate the client for the account email fixes

## [0.9.11] - 2026-10-28

### Internal

- Document commit types and the Preview: trailer
- (instance) Take contact address and docs links from the backend

## [0.9.10] - 2026-10-27

### Features

- (participants) Page, sort and filter the participant table on the server
- (experiments) Restore the experiment link, with balancing and quotas
- (experiments) Edit an experiment
- (interview) Offer Skip only where the guide allows it
- (guide) Note when a condition reads a question that may go unasked

### Bug Fixes

- (experiments) Disable projects the user cannot edit in the picker
- (interview) Resume from the interview cookie only

## [0.9.9] - 2026-10-26

### Bug Fixes

- Give chart tooltips their background back in production builds

## [0.9.8] - 2026-10-26

### Features

- Better padding in sidebar on smaller screens
- (invitations) Show how many accounts each reusable invitation registered

## [0.9.7] - 2026-10-23

### Bug Fixes

- (errors) Toast a TypeError that the interceptor never reported
- (auth) Refresh tokens before they lapse and keep remembered cookies

### Internal

- (auth) Authenticate server SDK calls through the client's auth callback

## [0.9.6] - 2026-10-23

### Breaking Changes

- (api) Needs the backend that declares both.

### Features

- (auth) Tell a spent email link from a failed request

### Bug Fixes

- (experiments) Show each project's weight, dropping casts the SDK types

### Internal

- (api) Regenerate the SDK with email_link_invalid and binary downloads [**breaking**]
- (errors) Give toasts and inline errors one reason
- (setup) Share what the three setup editors do alike
- Drop the last catch blocks around SDK calls

## [0.9.5] - 2026-10-22

### Breaking Changes

- (errors) Needs the backend's section_not_found code.

### Internal

- (api) Regenerate the SDK with section_not_found
- (errors) Report every failed SDK call through toastApiError [**breaking**]
- Ignore vitest's browser-mode attachments
- (explore) Hover a code row before clicking its actions

## [0.9.4] - 2026-10-22

### Breaking Changes

- (api) Regenerate the SDK without ProjectPublic.tests
- (api) Needs the backend's error-response release; the interview
page reads an invalid link from `invalid_link_params`, not from a 422.
- (api) Needs the backend that renames UploadParticipantsResponse.

### Features

- (api) Read errors through the backend's ApiError and its codes [**breaking**]

### Internal

- (api) Regenerate the SDK without ProjectPublic.tests [**breaking**]
- (api) Regenerate the SDK with ParticipantUploadResponse [**breaking**]
- (api) Regenerate the SDK with FastAPI's copies of the shared models

## [0.9.3] - 2026-10-22

### Breaking Changes

- (analysis) Page the coding page's messages by offset

### Bug Fixes

- (analysis) Page the coding page's messages by offset [**breaking**]

## [0.9.2] - 2026-10-22

### Breaking Changes

- (api) Regenerate the SDK for the backend's renamed schemas

### Internal

- (api) Regenerate the SDK for the backend's renamed schemas [**breaking**]

## [0.9.1] - 2026-10-22

### Bug Fixes

- (build) Strip console chatter from the client bundle
- (a11y) Make Font Awesome glyphs decorative

### Internal

- (deps) Update to latest minor and patch versions
- (deps) Update prettier-plugin-svelte to v4 and prettier-plugin-tailwindcss to 0.8
- (deps) Update eslint to v10
- (deps) Update vite to v8 and vite-plugin-svelte to v7
- (deps) Update typescript to v6
- (deps) Update vitest to v5 and vitest-browser-svelte to v3

## [0.9.0] - 2026-10-22

### Features

- Add safety agent configuration and interview intervention
- Add message reporting functionality
- Add reported message notifications
- Add user facing report queue
- Show safety-check flags alongside reports
- (preview) Gate security agent configuration behind preview flag
- Add an admin overview of user growth and activity
- (login) Enter the 2FA code one digit per box
- (reports) Show and filter flags by interview type
- (admin) Per-user demo limits
- (tours) Cover recent features, and show returning users what changed
- (preview) Mark preview features with a badge
- (collab) Split the live pill into one for collaborators and one for save state
- (autosave) Colour the saved and saving states faded green and red
- (collab) Click a collaborator's avatar to jump to where they are
- (dashboard) Archive folders and projects, and sort projects within folders
- (explore) Add a main-question unit and relabel the others
- (tours) Cover sorting and archiving, the collaborator pills, and Analysis
- (distribution) Rework the page around the full link and QR code
- (admin) Set an alias on invitations

### Bug Fixes

- (reports) Label the admin queue in the account menu
- Keep the dashboard's bottom padding on long pages
- Type last_login as nullable
- Say when a weekly bar on the admin overview covers a partial week
- Scroll explore, codebook and coding within their panels
- (guide) Rename 'Check if answered' to 'Reformulate if answered' and fix setting typos
- (explore) Draw the code menu and its fold-outs above the sidebar
- (setup) Don't count the blank starter guide as configured
- (header) Refresh the project and language pickers each time they open

### Internal

- Regenerate the SDK for both features
- Regenerate the SDK for both features
- (pills) Nudge the save and collaborator pills down and left

## [0.8.2] - 2026-10-16

### Bug Fixes

- (guide) Match the tour's action bar steps to the bar

## [0.8.1] - 2026-10-16

### Bug Fixes

- (autosave) Save once for two flushes waiting on one save

## [0.8.0] - 2026-10-15

### Features

- (content) A revision per part of the content
- (guide) Co-edit the guide live
- (setup) Co-edit the consent and welcome pages live
- Autosave the agents, emails and simulation setups

### Bug Fixes

- (coding) A free icon for Saved
- (guide) Match list entries by content, not position
- (simulations) Key fixed answers by question id

### Internal

- (sdk) Regenerate for per-part revisions
- (sdk) Regenerate for guide co-editing
- (sdk) Regenerate for fixed answers by question
- (sdk) Regenerate for per-part doc errors
- (sdk) Regenerate for test setup revisions

## [0.7.1] - 2026-10-14

### Features

- (languages) Mark a language in progress

### Internal

- (sdk) Regenerate for languages in progress

## [0.7.0] - 2026-10-14

### Breaking Changes

- (guide) Needs the backend's project-level guide, consent,
welcome and agents endpoints (backend feat!: one multilingual content
row per project).
- Needs the backend's content versions API; content saves
without If-Match are refused.

### Features

- (guide) One multilingual editor with text per language [**breaking**]
- Publish, version history and revision checks in the editor [**breaking**]

### Bug Fixes

- (guide) Don't probe a survey item by default
- (agents) Show a saved model the model list no longer has

### Internal

- (sdk) Regenerate for project-level content
- (guide) Split the editor's guide helpers by concern
- (sdk) Regenerate for content versions

## [0.6.0] - 2026-10-14

### Breaking Changes

- (guide) Needs the backend with migration 8bc0617dbbd2 and the
ainterviewer release carrying stable guide ids.

### Features

- (interviews) Select all matching interviews for bulk actions
- (interviews) Choose the download format
- (transcripts) Show when each message was sent

### Bug Fixes

- (docker) Render server-side dates in the app time zone

### Internal

- (sdk) Regenerate for filter-based interview selection
- (sdk) Regenerate for export formats
- (dates) Format every date through one module
- (sdk) Regenerate for stable guide ids
- (guide) Keep server ids; conditions by question_id [**breaking**]

## [0.5.13] - 2026-10-13

### Features

- (releases) Show preview highlights to preview users in what's new

### Internal

- Route preview and graduation trailers in the changelog

## [0.5.12] - 2026-10-13

### Internal

- Update sdk

## [0.5.11] - 2026-10-13

### Features

- (simulations) Show demo limits on the runs page
- (auth) Wire forgot-password and add reset-password page
- (auth) Refresh and retry on a stale preview-features claim
- (codebook) Merge one code into another

### Bug Fixes

- (privacy) Self-host Inter and Font Awesome

### Internal

- (release) Let only the final-release rule set latest
- (codebook) Hide the Svelte Flow attribution link
- (users) Rename with_demo_features to with_preview_features
- Keep main linear with rebase and fast-forward merges
- (sdk) Regenerate for the interviewee route fix
- (sdk) Regenerate for codebook merges
## [0.5.10] - 2026-09-28

### Internal

- Update bun versions in Dockerfile
## [0.5.9] - 2026-09-28

### Internal

- Format CodeMenu classes
- Run prettier, eslint and svelte-check in git hooks
## [0.5.8] - 2026-09-28

### Bug Fixes

- Change DemoRestrictionOverlay z-index from 10 -> 20 to avoid table header overlap
- Hide scrollbars in CodeMenu
## [0.5.7] - 2026-09-22

### Features

- Improve coding pill padding and wrapping
- Fix UI for environments with settings.services.embeddings.enabled = false

### Bug Fixes

- Improved text and icon alignment in sidebar
## [0.5.6] - 2026-09-22

### Internal

- Add playwright as a release workflow step
## [0.5.5] - 2026-09-22

### Features

- Navigating projects and languages in the header now stays on the same subroute instead of defaulting to setup
- Improved CodeMenu scrolling and submenu positioning
- Improve message scrolling after new questions
- Anchor code menu and more improvements to code menu height and folding

### Bug Fixes

- Use resolve for all paths in header switchers
- Code menu submenus no longer stack on top of each other when there is no more right space available

### Internal

- Publish a staging tag on every release
- Set cancel-in-progress to true for release wf
- Add test job
- Add eslint import-sort
- Sort imports
- Better release version detection in wf
## [0.5.4] - 2026-09-17

### Features

- (explore) Better code exploration integration
- (explore) Add code similarity searches and code definition and memo updates to the explore view code panel.
- (codebook) Minor improvements to layout

### Bug Fixes

- (explore) Display code menu on top of transcript modal
## [0.5.3] - 2026-09-16

### Features

- (explore) Add a link to the codebook in the code sidebar if it's empty
- (explore) Add hints on how to apply the codes to turns in the code sidebar

### Internal

- Rename coding -> codebook and annotate -> coding
## [0.5.2] - 2026-09-16

### Features

- (monitor) Minor improvements to kpi cards
## [0.5.1] - 2026-09-16

### Features

- Improve text coding menu and highlighting
- Improve codebook default zoom
- Change codebook tree default direction from top -> down to left -> right
- Improve code menu ux
- Improve duration monitoring by using answer gaps rather than total time, and highlight average duration in kpi card

### Internal

- Remove stale warning
## [0.5.0] - 2026-09-16

### Features

- Add coding tree support
- Recolor a node when it is moved from one subtree to another
- Update seed text for coding route
- Create node on edge drag
- Better refitting on code creation
- Add kinds (group, tag, score) to codes
- Double click code node to rename it, single click to focus
- Focus a new code node when creating through edge
- Let the user edit palette colors used for coding
- Add codes to explore
- Switch from old annotations to new codebook analytical framework

### Bug Fixes

- Also highlight section chunks when moving from chunks view to full transcripts
- Title field no longer hugs focus when editing other fields in the sidebar
- Improve wording of score help
## [0.4.8] - 2026-09-15

### Features

- Improve PDF printing of report
## [0.4.7] - 2026-09-14

### Features

- Add participant deduplication toggle to report
## [0.4.6] - 2026-09-14

### Features

- Render markup from interview guide questions across the dashboard
## [0.4.5] - 2026-09-14

### Features

- Improve self-referential conditions in report
## [0.4.4] - 2026-09-14

### Features

- Add busy state to admin aws dashboard
- Improve action bar placement and page content bottom margin
- Streamline labels across explore and report
- Switch label from Anchor to -> Show similar
- Remove radio and checkbox labels from survey item panel
- Minor improvements to report; including histogram y grids and labels, and conditions.
## [0.4.3] - 2026-09-11

### Features

- (explore) Store filters in the url params/query
## [0.4.2] - 2026-09-11

### Features

- (explore) Add groupby control (interview/guide) and questions filter to all units
## [0.4.1] - 2026-09-10

### Features

- (admin) Implement new generalized AWS proxy server health and settings
- (explore) Make interviews the default unit and fix their rendering
## [0.4.0] - 2026-09-10

### Features

- Add analysis explore view
- Implement better service unavailability detection and user facing warnings
- Change color-on-primary to white
- Add questions, sections and turn information to embedding entries
- Improved anchored question display in embedding view
- Reset view when changing embedding unit
- Add language and more clustering controls to embedding exploration
- Move exploration controls to a collapsible sidebar
- Improve embeddings view loading state and move reconnecting pill to view footer strip
- Improve language filtering in exploration
- Improve exploration control pane grouping
- Implement pagination for similarity queries in exploration
- Escape user input messages before displaying them in messages
- Add question/section filtering to exploration
- Add browsing interviews by list with semantic search, keywords and corpus filtering shared with embeddings view
- Improve match highlighting for keyword searches
- (explore) Remove show more / less from chunks; page loading no longer changes the order of existing chunks; transcripts now show in a modal
- Refactor and consolidate interview message display across sites
- (explore) Make list the default exploration view
- (explore) Add survey corpus filtering
- (explore) Minor improvements to list view and controls
- (explore) Add sections as unit/kind and display survey item types and conditions in chunks

### Bug Fixes

- (build) Commit only release files in publish recipe
- Better availability gate for explore page when embeddings services is down
- Sanitize and render interview guide messages
- Harden API authorization for annotations

### Internal

- Remove redundant comment in justfile
- Update SDK
- Add `just dev` command
- Fix linting
## [0.3.0] - 2026-09-02

### Features

- (demo) Add initial implementation of analysis visualization / report subpage
- Implement lazy mounting of charts, increases load time for chart heavy pages
- Fetch project information in same Promise as the rest in dashboard layout loads. Should result in slightly fewer round trips
- Improve page load performance and data loading, mounting and visualizations
- Improved comments, including authoring and replies
- Consilidate view for interview transcription and analysis display.
- Minor improvements to style and consistency across report and monitoring pages

### Bug Fixes

- Improve filtering requests
- Allow users to close the dropdown in the header by pressing escape

### Internal

- Add CITATION.cff to .prettierignore
- Rename visualizations --> report
- Rename analysis route h1 from visualizations --> analysis
- Redundant SvelteDate changed to Date
- (ui) Change icon used for report in sidebar

## [0.5.10] - 2026-09-28

### Internal

- Update bun versions in Dockerfile

## [0.5.9] - 2026-09-28

### Internal

- Format CodeMenu classes
- Run prettier, eslint and svelte-check in git hooks

## [0.5.8] - 2026-09-28

### Bug Fixes

- Change DemoRestrictionOverlay z-index from 10 -> 20 to avoid table header overlap
- Hide scrollbars in CodeMenu

## [0.5.7] - 2026-09-22

### Features

- Improve coding pill padding and wrapping
- Fix UI for environments with settings.services.embeddings.enabled = false

### Bug Fixes

- Improved text and icon alignment in sidebar

## [0.5.6] - 2026-09-22

### Internal

- Add playwright as a release workflow step

## [0.5.5] - 2026-09-22

### Features

- Navigating projects and languages in the header now stays on the same subroute instead of defaulting to setup
- Improved CodeMenu scrolling and submenu positioning
- Improve message scrolling after new questions
- Anchor code menu and more improvements to code menu height and folding

### Bug Fixes

- Use resolve for all paths in header switchers
- Code menu submenus no longer stack on top of each other when there is no more right space available

### Internal

- Publish a staging tag on every release
- Set cancel-in-progress to true for release wf
- Add test job
- Add eslint import-sort
- Sort imports
- Better release version detection in wf

## [0.5.4] - 2026-09-17

### Features

- (explore) Better code exploration integration
- (explore) Add code similarity searches and code definition and memo updates to the explore view code panel.
- (codebook) Minor improvements to layout

### Bug Fixes

- (explore) Display code menu on top of transcript modal

## [0.5.3] - 2026-09-16

### Features

- (explore) Add a link to the codebook in the code sidebar if it's empty
- (explore) Add hints on how to apply the codes to turns in the code sidebar

### Internal

- Rename coding -> codebook and annotate -> coding

## [0.5.2] - 2026-09-16

### Features

- (monitor) Minor improvements to kpi cards

## [0.5.1] - 2026-09-16

### Features

- Improve text coding menu and highlighting
- Improve codebook default zoom
- Change codebook tree default direction from top -> down to left -> right
- Improve code menu ux
- Improve duration monitoring by using answer gaps rather than total time, and highlight average duration in kpi card

### Internal

- Remove stale warning

## [0.5.0] - 2026-09-16

### Features

- Add coding tree support
- Recolor a node when it is moved from one subtree to another
- Update seed text for coding route
- Create node on edge drag
- Better refitting on code creation
- Add kinds (group, tag, score) to codes
- Double click code node to rename it, single click to focus
- Focus a new code node when creating through edge
- Let the user edit palette colors used for coding
- Add codes to explore
- Switch from old annotations to new codebook analytical framework

### Bug Fixes

- Also highlight section chunks when moving from chunks view to full transcripts
- Title field no longer hugs focus when editing other fields in the sidebar
- Improve wording of score help

## [0.4.8] - 2026-09-15

### Features

- Improve PDF printing of report

## [0.4.7] - 2026-09-14

### Features

- Add participant deduplication toggle to report

## [0.4.6] - 2026-09-14

### Features

- Render markup from interview guide questions across the dashboard

## [0.4.5] - 2026-09-14

### Features

- Improve self-referential conditions in report

## [0.4.4] - 2026-09-14

### Features

- Add busy state to admin aws dashboard
- Improve action bar placement and page content bottom margin
- Streamline labels across explore and report
- Switch label from Anchor to -> Show similar
- Remove radio and checkbox labels from survey item panel
- Minor improvements to report; including histogram y grids and labels, and conditions.

## [0.4.3] - 2026-09-11

### Features

- (explore) Store filters in the url params/query

## [0.4.2] - 2026-09-11

### Features

- (explore) Add groupby control (interview/guide) and questions filter to all units

## [0.4.1] - 2026-09-10

### Features

- (admin) Implement new generalized AWS proxy server health and settings
- (explore) Make interviews the default unit and fix their rendering

## [0.4.0] - 2026-09-10

### Features

- Add analysis explore view
- Implement better service unavailability detection and user facing warnings
- Change color-on-primary to white
- Add questions, sections and turn information to embedding entries
- Improved anchored question display in embedding view
- Reset view when changing embedding unit
- Add language and more clustering controls to embedding exploration
- Move exploration controls to a collapsible sidebar
- Improve embeddings view loading state and move reconnecting pill to view footer strip
- Improve language filtering in exploration
- Improve exploration control pane grouping
- Implement pagination for similarity queries in exploration
- Escape user input messages before displaying them in messages
- Add question/section filtering to exploration
- Add browsing interviews by list with semantic search, keywords and corpus filtering shared with embeddings view
- Improve match highlighting for keyword searches
- (explore) Remove show more / less from chunks; page loading no longer changes the order of existing chunks; transcripts now show in a modal
- Refactor and consolidate interview message display across sites
- (explore) Make list the default exploration view
- (explore) Add survey corpus filtering
- (explore) Minor improvements to list view and controls
- (explore) Add sections as unit/kind and display survey item types and conditions in chunks

### Bug Fixes

- (build) Commit only release files in publish recipe
- Better availability gate for explore page when embeddings services is down
- Sanitize and render interview guide messages
- Harden API authorization for annotations

### Internal

- Remove redundant comment in justfile
- Update SDK
- Add `just dev` command
- Fix linting

## [0.3.0] - 2026-09-02

### Features

- (demo) Add initial implementation of analysis visualization / report subpage
- Implement lazy mounting of charts, increases load time for chart heavy pages
- Fetch project information in same Promise as the rest in dashboard layout loads. Should result in slightly fewer round trips
- Improve page load performance and data loading, mounting and visualizations
- Improved comments, including authoring and replies
- Consilidate view for interview transcription and analysis display.
- Minor improvements to style and consistency across report and monitoring pages

### Bug Fixes

- Improve filtering requests
- Allow users to close the dropdown in the header by pressing escape

### Internal

- Add CITATION.cff to .prettierignore
- Rename visualizations --> report
- Rename analysis route h1 from visualizations --> analysis
- Redundant SvelteDate changed to Date
- (ui) Change icon used for report in sidebar

## [0.2.90] - 2026-08-27

### Features

- Show sections in "Fixed Answers" setup
- Section and question deletion now indicates which section and question(s) are being deleted in confirmation dialogue
- The dialogue for editing a folder is now more intuitive when adding new collaborators
- Use the sidebars state to improve the outlines hidden state detection
- Add deduplication for participants in monitoring dashboard
- Add Participation Rate and Language Distribution KPI cards to monitoring

### Bug Fixes

- Action bar in simulations now stays at the bottom of the screen, and sits on top of table headers
- Outline in interview guide now properly fits the screen without overflowing beyond the screen height
- SetupActionBar now properly resizes on smaller screens

## [0.2.89] - 2026-08-26

### Features

- Add project and language navigation to header

## [0.2.88] - 2026-08-26

### Internal

- Fix broken url in readme

## [0.2.87] - 2026-08-26

### Features

- (email) Implement template substitution in email subject line
- Add link between participants and interviews
- Add resumeable respondent links
- Improved dropout chart with correct section assignment
- Improve monitor card and text styling
- Add question text to dropout hover and improve dropout section hover
- Small improvements to text color in PieChart label

### Bug Fixes

- Harden interview authentication
- Remove unused and redundant guest scope

## [0.2.86] - 2026-08-26

### Features

- Better email template validation
- Improve email template placeholder styling

## [0.2.85] - 2026-08-25

### Features

- (tables) Unify all dashboard tables on TanStack Table v9

### Internal

- Add citation information

## [0.2.84] - 2026-08-21

### Features

- Show a popup for users whos authentication session has expired for an interview

### Bug Fixes

- Remove the flashing loading state on table pagination

### Internal

- Update sdk

## [0.2.83] - 2026-08-21

### Bug Fixes

- Fix filename encoding for bundle downloads

## [0.2.82] - 2026-08-20

### Bug Fixes

- Update opt-out text

## [0.2.81] - 2026-08-20

### Bug Fixes

- Only validate external params for interviewType == "distributed"

## [0.2.80] - 2026-08-20

### Features

- Validate external params as first step when an interview is loaded

## [0.2.79] - 2026-08-20

### Bug Fixes

- Don't show new release notification for only releases with only internal changes

## [0.2.78] - 2026-08-20

### Bug Fixes

- Releases with no highlights now still gets a row indicating that the changes were internal only

## [0.2.77] - 2026-08-19

### Internal

- Update dependencies
- Fix linter

## [0.2.76] - 2026-08-19

### Internal

- Update dependencies

## [0.2.75] - 2026-08-19

### Features

- Improve project language menu so per language controls are more ergonomic

## [0.2.74] - 2026-08-19

### Features

- Add sortable header for participants table

## [0.2.73] - 2026-08-19

### Bug Fixes

- Add skipped blank rows to upload participants toast and allow the user to select ranges with shift

## [0.2.72] - 2026-08-19

### Internal

- Fix linters

## [0.2.71] - 2026-08-19

### Features

- (language) Improve default language control

### Bug Fixes

- Improve size of WhatsNewModal
- Better language resolvement for interviews

## [0.2.70] - 2026-08-14

### Bug Fixes

- (conditions) Improved condition target question resolution
- (lint) Remove stale eslint-disable and remove unused handleConnect stub

## [0.2.69] - 2026-08-14

### Features

- (whats-new) Add platform_version to Whats New modal

## [0.2.68] - 2026-08-14

### Bug Fixes

- (admin) Change default scope for manually approved users to demo from user

## [0.2.67] - 2026-08-14

### Features

- Add link to full release notes in WhatsNewModal

### Bug Fixes

- Change mac shortcut hint from ctrl -> ⌘ in interview

## [0.2.66] - 2026-08-13

### Bug Fixes

- (charts) Adaptive tick display for histograms

## [0.2.65] - 2026-08-13

### Features

- (charts) Add placeholder charts while data loads

## [0.2.64] - 2026-08-13

### Bug Fixes

- Change interview model expected type to str
- Layerchart types updated to match latest version

### Internal

- Update dependencies
- Update dependencies

## [0.2.63] - 2026-08-13

### Bug Fixes

- (release-notes) Improve new notification dot colour and make notes two column layout

## [0.2.62] - 2026-08-13

### Features

- Add 'What's new" so users can follow along as we publish updates to the platform

## [0.2.61] - 2026-08-13

### Bug Fixes

- (interview-setup) External params now works as intended

## [0.2.60] - 2026-08-12

### Features

- (dashboard) Drag and drop projects between folders in the main dashboard

### Internal

- (sdk) The sdk now gets generated from a live endpoint from the backend server
- (justfile) Lint justfile
- Implement cliff and release note strategy
