# Cursed Alarm launch plan

Last verified: 2026-08-15

This is the operating plan for publishing Cursed Alarm, launching its website and social presence, and building a reusable system for future apps. It is intentionally ordered around the longest lead-time item: Google Play production access.

## Phase 0 decision record

Status: substantially complete on 2026-08-15. The Play payments profile and the social content-brand name remain open.

| Decision | Final value |
| --- | --- |
| Developer account type | Personal |
| Public developer name | Polymad |
| Portfolio website | `https://polymad.dev` |
| Product website | `https://cursedalarm.polymad.dev` |
| Public support email | `contact@polymad.dev` |
| Google / Play owner account | `polymad.mad@gmail.com` |
| Android package | `com.polymad.cursedalarm` |
| Product name | Cursed Alarm |
| Launch price | Free |
| Launch monetization | No ads and no analytics in v1 |
| Possible later monetization | Ads only after meaningful adoption and a new privacy/Data Safety review |
| Primary audience | People who struggle to wake up on time or repeatedly snooze |
| Marketing direction | Broad self-improvement content with Cursed Alarm introduced as one practical solution |

The package prefix does not require ownership of `polymad.com`. Android package names are identifiers, not verified web-domain routes. `com.polymad.cursedalarm` is valid, but it must be changed in the app before the first Play upload and then treated as permanent.

The social content brand should not be locked to `@cursedalarm`. Use a broader Polymad-owned self-improvement identity for editorial content, while Cursed Alarm keeps its own product name, Play listing, landing page, and support presence. The content-brand name and handle will be selected after checking availability across all five platforms.

## Definition of done

Cursed Alarm is considered launched when:

- the production app is approved and publicly installable from Google Play;
- the website is live with a home page, privacy policy, and support page;
- the Play listing has approved copy, screenshots, a feature graphic, and policy declarations;
- the official TikTok, Instagram, Facebook, X, and Reddit identities are secured and protected with two-factor authentication;
- at least six short-form videos have been rendered, reviewed, and scheduled;
- ownership, recovery, and delegated access are documented without storing secrets in the repository;
- the workflow is reusable for the next app without mixing brands or accounts.

## Important launch gates

1. **Choose the permanent owner and identity first.** We should not create Play or social accounts until the legal owner, public developer name, support email, domain, and preferred handle are decided.
2. **Choose the permanent Android package before the first Play upload.** The app is named Cursed Alarm, but its current package is `com.polymad.moverupalarm`. We should either deliberately keep it or change it once before publishing. A published package identity is effectively permanent.
3. **The current testing APK is not the Play artifact.** The current release build is signed with the debug signing configuration. Google Play needs a properly signed Android App Bundle (`.aab`) and an upload key protected outside the repository.
4. **Start the Play account and tester recruitment early.** A new personal Play developer account must complete a closed test with at least 12 opted-in testers for 14 continuous days before applying for production access.
5. **Meet the August 31, 2026 target requirement.** A new mobile app submitted on or after that date must target Android 16 / API 36. We should target API 36 before the closed test so the tested artifact is close to production.
6. **Alarm permissions need evidence.** Cursed Alarm uses full-screen intent for its core alarm behavior. The Play Console declaration must explain and demonstrate that alarm setting is the app's core function. Exact-alarm and foreground-service behavior must also be audited against the final bundle.

## Phase 0: decisions and secure ownership

Owner: user, with agent preparation

Target: complete before any public account is created.

- [x] Decide whether the publisher is a **personal developer** or a registered **organization**: **personal**.
  - Personal is faster to create but a new account requires the 12-tester / 14-day closed test.
  - Organization requires business verification, a D-U-N-S number, organization documents, and an organization website. Use it only if a real legal entity owns the apps.
- [x] Choose the public developer name: **Polymad**.
- [x] Choose the master domain and app subdomain: **`polymad.dev`** and **`cursedalarm.polymad.dev`**.
- [x] Choose the public support email: **`contact@polymad.dev`**.
- [x] Choose the owner account for Play Console: **`polymad.mad@gmail.com`**.
- [x] Choose the permanent Android package: **`com.polymad.cursedalarm`**.
- [x] Confirm positioning and launch business model: self-improvement / difficult waking, free, no ads or analytics in v1.
- [ ] Choose and reserve a broader self-improvement content-brand handle plus two fallbacks across all five platforms.
- [ ] Set up a password manager vault with one record per platform, two owner/admin accounts where supported, two-factor authentication, and recovery codes. Passwords, OTP seeds, recovery codes, IDs, and signing secrets must never enter Git, Markdown plans, chat context, or screenshots.

A password manager is for the user and the Polymad portfolio, not for the agent. It keeps account passwords, two-factor recovery codes, signing-key passwords, and ownership notes encrypted and recoverable across projects. The agent should receive delegated browser or platform access when possible, never the vault master password. Bitwarden and 1Password are typical choices; choosing one is not a blocker for enabling Google two-step verification today.

### Recommended multi-project ownership model

- One organization-owned portfolio identity publishes multiple apps.
- Each app gets its own support address, brand folder, website route/domain, and social identities.
- Meta Business Portfolio owns Facebook Pages and Instagram professional accounts.
- TikTok Business Center owns or is authorized to manage TikTok organization accounts.
- X Delegate is used for collaborators instead of sharing the X password.
- Reddit accounts remain individually secured; subreddit moderators are added by username rather than sharing credentials.
- Play Console users receive role-based access from the owner account.
- A private password manager is the secret source of truth. The repository stores only public handles, public URLs, non-secret numeric asset IDs, and ownership status.

## Phase 1: Google identity and Play Console

Owner: user for identity, payment, CAPTCHA, and verification; agent for guided setup and content

Target: start immediately after Phase 0.

- [x] Create or select the long-lived Google owner account: **`polymad.mad@gmail.com`**.
- [x] Enable two-step verification and save recovery methods privately.
- [x] Choose the personal account type and enter the public developer name **Polymad** in Play Console.
- [ ] Create or select the Google Payments profile. **Current Play Console blocker; user must complete legal name/address and payment-profile steps manually.**
- [x] Create the Play Console developer account and accept the Developer Distribution Agreement. Account ID: `4754036046475140006`.
- [x] Pay the one-time US$25 registration fee with the legal owner's payment method. Receipt sent to the owner Gmail account.
- [x] Complete email, two-step, and payments-profile setup.
- [x] Upload the required identity documents. Google verification is pending as of 2026-08-16 and may take a few days.
- [x] Verify access to an Android phone using the Play Console mobile app.
- [ ] Verify the contact phone number after identity approval.
- [ ] If using an organization account, supply the matching D-U-N-S record, organization document, official phone, and verified website.
- [ ] Save the registration receipt and developer account ID in the private vault. The non-secret account ID is recorded in `marketing/ACCOUNT_REGISTRY.md`.
- [ ] Invite a second trusted administrator with the smallest adequate Play Console role.
- [ ] Create the Cursed Alarm app entry only after the package and app name are final.
- [ ] Recruit at least 15 testers so the test remains above 12 if people drop out.
- [ ] Create an internal test first, then launch the required closed test.
- [ ] Track the opt-in date of every tester and keep at least 12 continuously opted in for 14 days.
- [ ] Collect structured feedback and document fixes; production-access questions ask about the real test process.
- [ ] Apply for production access as soon as the closed-test gate is satisfied.

Reference: [Play Console registration](https://support.google.com/googleplay/android-developer/answer/6112435), [account identity requirements](https://support.google.com/googleplay/android-developer/answer/13628312), and [new personal-account testing](https://support.google.com/googleplay/android-developer/answer/14151465).

## Phase 2: production release engineering

Owner: agent, with user ownership of signing secrets and device testing

This phase can run while account verification is in progress.

- [ ] Freeze the package ID, versioning policy, minimum Android version, and publisher identity.
- [x] Regenerate Android from the Expo configuration and local alarm plugin; generated native files are not the source of truth.
- [x] Target API 36 before August 31, 2026. The migrated testing APK declares API 36; physical alarm and notification testing remains required below.
- [ ] Generate a dedicated upload keystore. Store the keystore and password in the private vault and an encrypted backup, never in Git.
- [ ] Replace debug signing for the publishing build.
- [ ] Produce a signed Android App Bundle (`.aab`) for Google Play. Keep APKs only for direct device testing.
- [ ] Opt into Play App Signing and preserve the upload certificate fingerprints.
- [ ] Increase `versionCode` for every uploaded build.
- [ ] Test on physical devices across Android 12 through Android 16 where available:
  - notification permission denied and allowed;
  - exact-alarm access denied and allowed;
  - full-screen intent denied and allowed;
  - phone locked, screen off, battery saver, reboot, and force-stop behavior;
  - camera denied, QR mismatch, repeated scan, and completed alarm sequence;
  - OEM background restrictions on at least Samsung, Pixel, and one additional vendor.
- [ ] Audit the final manifest and bundle for permissions and SDK declarations.
- [ ] Record a short reviewer video showing alarm creation, permission education, alarm firing, QR scanning, and dismissal. Reuse it for the full-screen-intent declaration.
- [ ] Run unit tests, strict type checking, a clean bundle build, signature verification, and a final install/update smoke test.

Reference: [Android App Bundles and publishing](https://developer.android.com/studio/publish/), [Play App Signing](https://developer.android.com/studio/publish/app-signing), [target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878), and [full-screen intent requirements](https://support.google.com/googleplay/android-developer/answer/13392821).

## Phase 3: landing site and required pages

Owner: agent for design and implementation; user for domain purchase, legal approval, and hosting access

The site should use the Daybreak visual language already selected for the app. It should be fast, responsive, accessible, and easy to host as static files.

### Pages for launch

- [x] `/` - concise landing page: problem, solution, three-step workflow, safety explanation, FAQ, and testing call to action.
- [x] `/privacy` - app-specific privacy policy covering camera use, notifications, local alarm data, QR data, third parties, retention, contact, and policy date.
- [x] `/support` - support email, troubleshooting, permissions guide, supported Android versions, response expectations, and app/version details users should include.
- [x] `/terms` - simple terms of use and warranty limitations.
- [ ] `/delete-account` — create only if the app later supports user accounts. The current local-only app appears not to need it.
- [ ] `/press` — optional media kit with icon, screenshots, short description, and approved brand assets.

### Site deliverables

- [ ] Domain and HTTPS hosting.
- [x] Shared header/footer and app identity.
- [ ] Favicon, social preview image, canonical URLs, page titles, and descriptions.
- [x] Accessible navigation, keyboard states, contrast, and reduced-motion support.
- [x] Launch without analytics; reconsider only after a privacy decision.
- [ ] Privacy link inside the native app because the app requests camera access.
- [ ] Support and privacy URLs entered in Play Console.
- [x] Local link checker, desktop/mobile viewport QA, and no-JavaScript policy-page check. Run a hosted performance audit after Vercel deployment.

Reference: [Google Play app-review information and privacy-policy rules](https://support.google.com/googleplay/android-developer/answer/9859455) and [Data safety declarations](https://support.google.com/googleplay/android-developer/answer/10787469).

## Phase 4: store listing and policy package

Owner: agent drafts and prepares assets; user approves claims and submits declarations

- [ ] Finalize app title, short description, full description, category, tags, support details, and release notes.
- [ ] Prepare phone screenshots from the real release build, not only HTML mockups.
- [ ] Approve or revise the first Daybreak logo concept at `marketing/assets/brand/cursed-alarm-logo-concept-v1.png`.
- [ ] Create final Play icon exports and the feature graphic from the approved mark.
- [ ] Complete the Data safety form from an audited inventory of app code and third-party libraries.
- [ ] Complete content rating, target audience, ads, app access, news, government, health, and other applicable declarations.
- [ ] Complete the full-screen-intent declaration and any exact-alarm/foreground-service declarations shown by the uploaded bundle.
- [ ] Confirm that every store claim is observable in the submitted build.
- [ ] Upload the signed AAB to internal testing, resolve pre-launch report findings, then promote the tested build to closed testing.
- [ ] Keep a `release-evidence` folder with non-secret screenshots, test results, declaration copy, version details, and reviewer instructions.

## Phase 5: social account creation

Owner: user completes sign-up, CAPTCHA, OTP, date-of-birth/legal assertions, and platform terms; agent guides setup and prepares every public field

Create in this order so the same canonical name, email, logo, and link are used everywhere:

1. [ ] Facebook Page and Meta Business Portfolio.
2. [ ] Instagram professional account linked to the Facebook Page and Business Portfolio.
3. [ ] TikTok Business/Organization account linked to TikTok Business Center.
4. [ ] X account with X Delegate configured for collaborators where available.
5. [ ] Reddit brand account, then an optional branded subreddit with at least two moderators.

For every platform:

- [ ] Use the app-specific support or social email, not a personal throwaway address.
- [ ] Claim the same primary handle or the approved fallback.
- [ ] Add approved avatar, display name, bio, website, and support link.
- [ ] Enable two-factor authentication and store recovery material privately.
- [ ] Record owner, creation date, public URL, non-secret platform ID, backup admin, and status in the account registry.
- [ ] Add delegated roles instead of sharing passwords.
- [ ] Publish a profile-complete introduction, problem/solution post, and launch-waitlist post before inviting traffic.
- [ ] Review platform rules before automation; begin with native/manual publishing to reduce account-lock and spam risk.

The initial social architecture is therefore:

- **Publisher:** Polymad
- **Editorial identity:** a new, broad self-improvement brand/handle, still to be named
- **Product:** Cursed Alarm

This lets the editorial account publish useful waking, routines, discipline, sleep-hygiene, and self-improvement content without every post feeling like an advertisement. Cursed Alarm can appear naturally when it is relevant. Affiliate content or view-based monetization must be disclosed according to each platform's current rules.

Scaling references: [TikTok Business Center account management](https://ads.tiktok.com/help/article/manage-tiktok-accounts-business-center), [TikTok member permissions](https://ads.tiktok.com/help/article/add-users-tiktok-business-center), [Instagram shared business roles](https://www.facebook.com/help/instagram/218638451837962), and [X Delegate](https://help.x.com/en/managing-your-account/how-to-use-the-delegate-feature).

## Phase 6: Remotion video system

Owner: agent for setup, templates, scripts, and renders; user for voice/face choices, claims, and final approval

Use a separate workspace under `marketing/video/` rather than mixing Remotion dependencies into the Expo runtime. The video system should be data-driven so it can render multiple aspect ratios, languages, hooks, and app brands from one composition family.

### Installation plan

Do not install until the user approves this phase.

- Node.js is already installed (`v25.1.0`), npm is installed (`11.6.2`), and FFmpeg is available.
- Remotion requires Node 16 or newer. For a durable production workflow, prefer a current Node LTS release rather than an odd-numbered development release.
- Microsoft Edge is installed. Remotion can provision its supported browser for rendering; a separate Chrome installation is not a blocker.
- Scaffold `marketing/video/` as its own npm workspace and pin every `remotion` and `@remotion/*` package to exactly the same version.
- Add Remotion's official agent skills only after reviewing them, and record their version/source.
- Start with local rendering. Do not add Remotion Lambda or Cloud Run until render volume justifies cloud cost and credentials.

Reference: [Remotion installation and system requirements](https://www.remotion.dev/docs) and [installing Remotion in an existing repository](https://www.remotion.dev/docs/brownfield).

### Template architecture

```text
marketing/video/
  package.json
  src/
    Root.tsx
    compositions/
      ProblemSolution.tsx
      HowItWorks.tsx
      FeatureDemo.tsx
      SocialProof.tsx
    brands/
      cursed-alarm.ts
    content/
      scripts.ts
    components/
      PhoneCapture.tsx
      Captions.tsx
      EndCard.tsx
  public/
    cursed-alarm/
  out/
```

`out/` and temporary renders should be ignored by Git. Approved source assets and scripts stay versioned.

### First content batch

Each concept gets a 9:16 master at 1080×1920, hard captions, a strong first two seconds, and an editable end card. Produce clean exports without platform watermarks so each network receives an original upload.

- [ ] **The snooze trap:** “Your alarm is beside your bed, so half-asleep you always win.” Show the problem, then the QR placed across the room.
- [ ] **How it works:** set up to ten alarms, print one reusable QR, scan to dismiss each alarm.
- [ ] **Why multiple alarms:** demonstrate a morning sequence without making medical or guaranteed-outcome claims.
- [ ] **Permission trust:** explain why an alarm app needs notifications, exact timing, full-screen display, and camera access.
- [ ] **Real morning demo:** screen recording plus a physical shot of getting up to scan the QR.
- [ ] **Build-in-public story:** why Cursed Alarm was made and who it is for.

For each master, export 15-second and 30-second variants plus a caption/thumbnail package. We will test hooks and retention before increasing volume.

## Phase 7: launch and measurement

- [ ] Define the single launch conversion: Play Store install.
- [ ] Add campaign-tagged links only when the privacy and analytics approach is settled.
- [ ] Prepare a 14-day content calendar that overlaps the Play closed-test period.
- [ ] Publish organically first; do not buy ads until onboarding, alarm reliability, and store conversion are measured.
- [ ] Monitor crashes, ANRs, Play pre-launch reports, reviews, support mail, social comments, and video retention.
- [ ] Maintain a launch issue log with severity, owner, reproduction, and release target.
- [ ] Review results weekly and turn winning hooks into new Remotion variants.

## Access needed from the user

Access is requested only when its phase starts. Keep the owner present for identity, payment, OTP, CAPTCHA, terms acceptance, and destructive/account-recovery actions.

| Access or decision | Why it is needed | Safe handoff |
| --- | --- | --- |
| Publisher type, legal owner, developer name | Determines verification, public identity, and tester gate | User states the choice; do not send identity documents in chat |
| Dedicated Google/Gmail account | Owns Play Console and receives policy/security notices | User creates/signs in; agent works through the active browser session; user handles OTP/CAPTCHA |
| Gmail access | Triage Play notices, tester feedback, and support mail | Prefer the Gmail connector with scoped access or a signed-in browser; never share the password |
| In-app browser control | Guided account creation, Play Console, domain, and social setup | User explicitly authorizes browser actions for each setup phase and remains present for sensitive confirmations |
| Payment method | US$25 Play registration and optional domain/hosting | User enters and confirms payment directly; agent never records card data |
| Government/business verification | Google identity verification | User uploads directly in the provider UI; agent can explain fields but should not retain documents |
| Domain registrar and hosting | Publish the landing and policy URLs | Role/delegated access where available; user confirms purchases and DNS ownership changes |
| Physical Android devices and 15 testers | Reliability checks and the 12-person closed-test gate | User recruits/approves people; agent prepares opt-in and feedback instructions |
| Meta, TikTok, X, and Reddit sessions | Create and configure brand accounts | User signs in and completes verification; use business roles/delegation after creation |
| Voice, face, and music choice | Determines the video production style and rights | User approves one of: text-only, synthetic voice, user's voice, or on-camera footage |

## What should be reusable globally

Do not place fast-changing platform requirements or any credentials in global agent context. Keep stable operational rules global and keep dated policy links inside each project's launch plan.

### Stable global context to add after approval

- Never store passwords, OTP seeds, recovery codes, government IDs, payment details, cookies, session exports, or signing keys in Git or agent context.
- Always use owner accounts plus delegated roles; avoid shared passwords.
- Keep one account registry entry per brand/platform with public URL, non-secret asset ID, owner, backup admin, 2FA status, recovery status, and last access review.
- Require explicit confirmation before purchases, legal acceptance, public posts, ad spend, account deletion, permission changes, or production rollout.
- Re-check store and social policies at execution time; store the source URL and last-verified date.
- Keep brand-specific assets/config isolated so simultaneous projects cannot publish to the wrong account.

### Candidate skills to create after the workflow is proven

1. **`app-launch-audit`** — inspect an Expo/Android project and produce a dated Play-readiness report covering package identity, signing, target SDK, permissions, privacy, and store assets.
2. **`multi-brand-account-ops`** — prepare account-creation fields, enforce ownership/delegation rules, and update a non-secret registry. It must pause for OTP, CAPTCHA, identity, terms, payment, and public posting.
3. **`remotion-social-factory`** — generate brand-isolated compositions, scripts, captions, aspect-ratio variants, and deterministic renders from a project brand config.
4. **`launch-site-kit`** — create the landing, privacy, support, terms, and optional deletion pages from an audited app data/permission manifest.
5. **`content-calendar`** — convert approved positioning and video concepts into a platform-specific publishing calendar without posting automatically.

Do not create these skills prematurely. First complete Cursed Alarm once, record exceptions and failed assumptions, then extract the stable workflow. Revisit after the second app to make the skills genuinely multi-project rather than Cursed Alarm templates with generic names.

## Suggested schedule

### Days 0–2: foundation

- Decide owner type, publisher name, package ID, domain, emails, and handles.
- Set up the secure account registry and owner Google account.
- Start Play Console registration and verification.
- Recruit testers immediately.

### Days 2–6: build the launch surface

- Implement the landing, privacy, support, and terms pages.
- Make the privacy policy accessible inside the app.
- Produce the correctly signed API-36 AAB.
- Prepare listing copy, screenshots, graphics, policy evidence, and reviewer instructions.

### Days 5–19 or later: mandatory testing window

- Run internal testing, then maintain at least 12 opted-in closed testers for 14 continuous days.
- Fix issues without losing track of the tested versions and feedback.
- Create social accounts and the first six Remotion videos in parallel.

### Day 19 onward: production application and launch

- Apply for production access.
- Resolve Play review questions.
- Submit the production release only after technical, policy, site, and support checks pass.
- Publish the launch content sequence when the store URL is live.

The calendar is a minimum working estimate, not a guaranteed review time. Identity verification, tester continuity, Play production-access review, app review, domain setup, and social verification can extend it.

## First checkpoint: information needed before execution

The next working session should begin with these answers and access steps:

1. Wait for Google identity approval, then verify the contact phone number in Play Console.
2. Choose the broad self-improvement editorial name and three handle candidates.
3. Choose the initial video style: text-only, synthetic voice, user's voice, or on-camera.
4. Confirm whether the user can recruit at least 15 Android testers for a 14-day closed test.
5. Choose a password manager or confirm that an existing secure vault will be used.

Once these are answered, begin with the Google owner account and Play Console registration because they control the critical path. Remotion installation and public social posting should wait until the identity, domain, and handle choices are stable.
