# Lurinylle Clark B. Ardiente · Software development & QA

[Portfolio](https://clarkrdnt.github.io/Portfolio/) · [Skip intro](https://clarkrdnt.github.io/Portfolio/#home) · [Résumé](public/Clark-Ardiente-Resume.pdf) · [QA report](public/Clark-Ardiente-QA.pdf)

![I build software, prototype hardware, and test both.](public/share.jpg)

I’m a BSIT student at the University of Cebu Lapu-Lapu and Mandaue. I’m looking for an OJT placement in software development or QA in Cebu or remotely.

| Team project                                         | My work                                                                                                                                                                                                                     |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AeroDrop](https://github.com/Rzenz/AeroDrop)        | Flutter account features and contributions to the team's [automated test suite](https://github.com/Rzenz/AeroDrop/commit/80ec37819c58b974bbf51fd3eadea7577b528c2f)                                                          |
| [SafeDegrees](https://github.com/Rzenz/SafeDegrees)  | ESP32 integration, spoken temperature alerts and device discovery ([team firmware](https://github.com/Rzenz/SafeDegrees/blob/bb6ca6dc8a255101d9d50b836a873a448cc6ab5c/firmware/esp32_temp_alarm/esp32_temp_alarm.ino#L460)) |
| [SynithAI](https://github.com/VanquishVoid/SynithAI) | React player, account storage with Neon PostgreSQL, Gemini recommendations, Stripe sandbox payments and [stream error handling](https://github.com/VanquishVoid/SynithAI/commit/6132b6085106b4c5c6c226c00a7d8291d32333d7)   |

## About this site

A single-page portfolio built with Vite, TypeScript, native HTML dialogs and WebGL 2. Contact lists internship preferences, the public email address and mobile number, a résumé link and social profiles. Email and phone links open the visitor’s apps. There is no form or server submission. Copy email works on localhost or HTTPS.

## Run locally

Use Node 24 or 26 and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5174
```

Open [the development site](http://127.0.0.1:5174/). Vite updates it as files change.

## ??? portfolio assistant

Open the black hole in the lower-right corner. Minimize to return to the same corner. Suggestions follow the visible section and keep the current answer and draft intact. Visitors can scroll, navigate and open case studies while chatting. Minimize keeps the draft and voice playback active. Starting a video from chat minimizes the panel and stops narration. Drag the desktop header or focus its title and use the arrow keys. On phones, tap the handle to switch between compact and expanded chat, swipe down from compact to minimize, then tap the orb to restore. The panel loads on demand and shares the main disk shader. Motion off freezes it. The conversation lives in the current tab until cleared or reloaded.

Choose **What has Clark built?** in chat, then select a project. Each project reply offers the case study, video and the same GitHub evidence linked on its project card. With Voice on, the evidence appears after playback or when you choose **Show full answer**.

Project shortcuts pair each title with its specialty. The first AeroDrop image is a still from the project explainer. Galleries support left and right arrows, Home and End. Returning from a video restores the last photo. The featured test links to the team’s CASE-025 on GitHub.

The hero and assistant share the same rim glow, orbiting dust and starlight in `src/assistant.frag`. Moving the pointer near the hero gathers dust and shifts its rim toward cyan. Tap to send a ripple, hold to charge the rim, or drag to accelerate the disk while changing its angle. An occasional star spirals into the shadow. Opening chat links the visible hero to the assistant's waiting glow and Kore playback on capable desktops. Minimizing or closing chat releases that link.

The assistant disk gathers dust during typing, turns violet while waiting for a reply and sends out a silver ripple when the reply arrives. Kore playback lights the rim cyan. The scene samples a precomputed loudness track every 25 ms of audio using the player's clock. This needs no microphone access or additional speech request. The mobile scene uses a smaller drawing buffer and pauses the homepage disk while chat is expanded. When WebGL is unavailable, the still image retains a voice-reactive glow.

To check speech synchronization without using the API, run `npm run build` and `npm run preview`, turn on Voice and ask how Clark tested AeroDrop. The first phrase appears when audio starts, followed by the test count and the rest of the recording. Run `node --test tests/voice-motion.mjs` and `npm test -- assistant-motion.spec.ts speech-sync.spec.ts guide.spec.ts` for the timing and browser checks.

The starter topics in `src/guide.ts` follow the visible section. Preset questions and two follow-ups route locally. Voice preference lasts for the browser tab. Pausing freezes the reveal, skipping completes the text and replay leaves the transcript intact.

Update the verified responses and navigation targets in `src/answers.ts` and the vocabulary in `src/topics.ts`. Gemini ranks up to two approved cards from keyword IDs and the preceding topic. Visitors’ raw questions stay in the browser. No key, quota exhaustion and network errors fall back to local matching. Voice is opt-in. Kore is the only narrator. The greeting and all answers except contact details use saved Gemini Kore recordings in `public/kore/` and `public/kore-aerodrop-tests.mp3`. Only the requested clips are loaded. Contact details stay text-only. If a clip fails, stalls for five seconds or is interrupted, the remaining text appears silently. No personal voice sample is used.

When an answer changes, regenerate its Kore recording and check the phrase boundaries in `src/speech-cues.ts` against the new audio. Bump the recording URL version in `src/narration.ts` when changing the audio so cached clips stay aligned with the captions. Record each full reply with its oracle opening in a single Kore take to keep the delivery consistent. The opening offsets in the same file mark when the first factual phrase starts. Both display modes use the same text. Each cue after the opening names the first words of a phrase and its start time in seconds. Run `node scripts/kore-levels.mjs` with ffmpeg installed to update the black hole response.

For local development, put `GEMINI_API_KEY=your_key` in the ignored `.env.local` at the repository root and run `npm run dev`. Use a free-tier project without billing. Never prefix the key with `VITE_`. Vite serves `/api/chat` during development. Static preview builds use local matching unless configured with a remote endpoint.

The Cloudflare Worker in `api/chat.ts` serves chat and speech for Philippine traffic, with local replies elsewhere. Review [Google’s API terms](https://ai.google.dev/gemini-api/terms) before expanding the audience. The Worker checks the portfolio origin, accepts a maximum 512-byte JSON body and applies limits of eight requests per IP and 24 shared requests per minute per Cloudflare location. These are approximate abuse controls. Origin checks alone cannot authenticate callers.

Hosted chat uses **Non-Interactive** Turnstile on the free plan. The automatic check starts while a visitor types and never requires a checkbox. The token stays in memory for one submission. Clearing the draft or closing chat discards it, and unused checks expire after four minutes. If the pre-check already failed, Send tries one fresh check. Automatic verification has up to 4.5 seconds after Send within a 9.5-second routing deadline. The client also handles Managed widgets if the mode changes in the future. Only in that mode does an interactive prompt allow 20 seconds or an immediate **Use saved answer** choice, with a fresh 9.5-second request deadline after the visitor completes the check. A failed check uses local answers without contacting the Worker. Late tokens cannot change a reply. If verification fails, check that Cloudflare challenges can load in a supported browser and retry with a fresh draft. The Worker checks a single-use token against Siteverify for the expected host and the specific chat or voice action. Configure a Non-Interactive widget restricted to clarkrdnt.github.io, put its public site key in src/turnstile.ts and set the matching secret via `npx wrangler secret put TURNSTILE_SECRET`. Keep both secrets out of client code, logs and GitHub. If blocked, local answers and available Kore clips still work. The current client does not send speech requests. The Worker still supports older clients with the same quota protections.

One SQLite Durable Object reserves up to **100 Gemini routing calls and 20 Kore speech calls** per Pacific calendar day across all visitors, before sending the request. Failed provider attempts count. Limits live in api/budget.ts. The ledger stores the day, action and a token hash, pruning days before yesterday on the next reservation. Verification or storage failures block Google calls. Local development and other uses of the same API key are outside this ledger. Check project usage and free-tier quotas in [AI Studio](https://aistudio.google.com/rate-limit). Keep billing disabled.

Deploy backend changes separately with `npx wrangler deploy`. Rotate the server secret with `npx wrangler secret put GEMINI_API_KEY`. Keep the GitHub Actions variable `VITE_CHAT_ENDPOINT` set to the public Worker URL including `/api/chat`. Rebuild Pages after changing this URL. Never put the secret into the Pages build. After publishing, run `node tests/live-assistant.mjs --pages` for mobile emulation and repeat with `--desktop`. Add `--interactive` for a visible browser. This flag does not change the widget mode. The script checks Kore timing and fails if it cannot confirm a successful Gemini response. A saved answer can read exactly like the verified one. Automated browsers may fail verification even in Non-Interactive mode. The release suite simulates the widget on loopback only. For a manual positive check, start a new chat in a regular browser and ask “How did Clark test AeroDrop and what sensor did he use in SafeDegrees?” A reply with both the test count and sensor type requires two answer cards. The saved fallback can select only one. A single answer is inconclusive because Gemini can also choose one card.

Run `node tests/turnstile.mjs` for an isolated production build with simulated verification delays, failures, cancellation and success. Run `node --test tests/chat-api.mjs` on Node 24+ for mocked API contracts. Run `npm test -- assistant.spec.ts` for local browser flows. To verify a real key, start the dev server on 127.0.0.1 port 5174 and run `node tests/live-assistant.mjs`. This uses API quota. It checks a local OJT answer, a Gemini match for AeroDrop testing, Kore audio playback and the stop control. Availability, contact and résumé requests use the approved local answers directly.

## Build and verify

- `npm run build` checks TypeScript and creates a static `dist/` directory for hosting at a domain root.
- `npm run preview` serves the production output locally.
- `npm test` builds the site and runs the Playwright tests against the production preview on port 5175. The tests use installed Google Chrome by default. Set `PW_CHANNEL=msedge` for Edge.
- The tests cover keyboard navigation, project links, case studies, galleries, playback, animation controls, reduced motion, résumé downloads and email copying.

## Publish on GitHub Pages

1. Run `node --test tests/chat-api.mjs tests/orbit.mjs`, then `npm test -- --workers=2`, then `npm run build:pages`. Both browser testing and the Pages build write to `dist/`, so build for Pages last.
2. Run `npm run test:pages` to check dynamic media on the Pages build in Chrome. Use `npm run preview:pages` to view [the result locally](http://127.0.0.1:5185/Portfolio/#home). Run `npm run share` before rebuilding if the homepage headline or artwork changes.
3. Push the reviewed commit to `main`. In [Settings → Pages](https://github.com/clarkrdnt/Portfolio/settings/pages), choose **GitHub Actions** as the source.
4. In [Actions → Deploy portfolio](https://github.com/clarkrdnt/Portfolio/actions/workflows/pages.yml), select **Run workflow** on `main`. Publication is manual. The workflow checks the mocked APIs, installs Chrome, runs Playwright, builds for Pages and checks the Pages preview before uploading only `dist/`. The tests need no production secrets.
5. Confirm the [public homepage](https://clarkrdnt.github.io/Portfolio/#home), [sharing card](https://clarkrdnt.github.io/Portfolio/share.jpg), résumé, QA report and project videos open in a signed-out browser. The direct homepage link skips the intro while keeping replay available.

### Real-device and release smoke checks

- [ ] On an Android phone in Chrome and an iPhone in Safari, load the candidate with a cold cache over mobile data. Record the revision, device, OS, browser and network. Compare time to first usable navigation, frame drops and input delays against the last release while skipping the intro, scrolling projects and opening chat.
- [ ] Rotate the phone and try **Scene controls**, video playback and chat with the keyboard open. Check that controls stay reachable and scrolling responds. Repeat with reduced motion and verify the intro stays off.
- [ ] After publication, open a copied case study URL in a fresh tab. Check Escape, the GitHub evidence, the résumé download and email copying. Block the chat endpoint and confirm a local answer still works. If a core flow breaks, revert the failing change and rerun the manual workflow on `main`.

## Interaction guide

The first home visit in each tab opens with a skippable neutron-star merger. The header stays usable during playback. Open the mobile menu, switch themes, jump to a section or download the résumé immediately. Escape closes an open menu first. Otherwise Escape, scrolling or **Skip intro** reveals the portfolio. Deep links and reduced motion bypass it. Choose **Replay intro** to watch the five-second sequence again without changing your motion preference. On phones, open **Scene controls** for replay and the viewing angle. The sound button toggles an original stereo rumble and impact. If autoplay is blocked, select **Sound off** to join the soundtrack at the current point. Muting carries over to replays until the page reloads. For a direct link, use [Replay intro](http://127.0.0.1:5174/?intro=1) to see it again.

Use the wheel over the black hole or angle slider, drag sideways, or focus the slider and press arrow keys. The view wraps through 360° with the wheel or a drag. Reset returns to 6°. Manual changes work with Motion off. WebGL 2 is required for the interactive disk. The illustrated merger and sky are artistic interpretations. The distant spiral and ringed planet use cached WebP textures created with the canvas routines in src/galaxy.ts and scripts/planet.ts. Their drift and the shooting stars use the Web Animations API.

Motion off persists across reloads when local storage is available. Low-memory devices and narrow touchscreens use lighter graphics. Set SITE_URL to the public HTTPS origin for absolute share URLs outside Vercel or Netlify.

On a wide screen, hover over the name to preview education, skills, location and the AeroDrop capstone. Click the name or use Enter to open the full profile. On touchscreens, tap View profile. Select the portrait in the introduction, profile or About section to enlarge it. Escape returns to the previous view. Use Jump to or Alt+J to open the section list, then select a link or press 1–8. Escape closes the dialog. The header downloads the résumé. The home and contact sections offer email copying. About includes a work process and a timeline with categories. The timeline separates education, team project milestones and training. Project dates are based on the team repositories, not periods of employment. Update both the role line and the linked timeline when revising project information.

Project cards identify Clark’s role and link to the AeroDrop team’s CASE-025 password test, the SafeDegrees device discovery firmware or the SynithAI stream error fix. To share a case study, choose **Copy link** in the reader. The links end in `#aero-study`, `#safe-study` or `#synith-study` and reopen the reader on reload. If clipboard access fails, copy the selected URL manually. Previous and Next switch studies in the same history entry. Back returns to the gallery that opened the reader.

## OJT application materials

- Export the two-page résumé from the private Word master in `profiles/Clark-Ardiente-Resume.docx` to `public/Clark-Ardiente-Resume.pdf`. Keep the Word file out of Git. Check both pages, the contact details and the embedded links before publishing.
- To regenerate the one-page QA report at `public/Clark-Ardiente-QA.pdf`, run `py -3 scripts/application_pdfs.py` from the project root with ReportLab and Windows Arial fonts. The script only writes the QA report. Vite serves both PDFs as static files and requires no Python.
- AeroDrop’s [team test commit](https://github.com/Rzenz/AeroDrop/commit/80ec37819c58b974bbf51fd3eadea7577b528c2f) documents the case counts. The separate QA report covers 63 portfolio checks and a separate rerun of eight of those checks. It is a dated snapshot. Verify new results and update the source before changing the report date or results.

Run the full suite and the selected sample in Chrome. After confirming both results, update the snapshot in `scripts/application_pdfs.py` and regenerate it with `python scripts/application_pdfs.py` (requires ReportLab).

```sh
npm test -- --workers=2
npm test -- --workers=1 -g 'both hero actions|a blocked clipboard|mobile menu is keyboard|no black hole controls|case navigation keeps|the black hole starts still|touch drag on the photo|home shortcuts download'
```

The project index links to the three projects by name. The summaries show contributions and technologies before the galleries on narrow screens. AeroDrop opens with a drop-zone still from the explainer. SafeDegrees and SynithAI offer local video walkthroughs beside the demo links so visitors can see the projects during a cold start. Initial section links jump directly to their targets. Later jumps scroll smoothly while motion is enabled.

## Update content

Edit the corresponding card and dialog in `index.html`. Each photograph and screenshot opens in the shared image viewer. Swipe or use the arrow buttons to browse. In the viewer, use the arrow keys at 100% to switch images, + and - to zoom, 0 to fit, and Escape to return. Drag to pan a zoomed image. Keep each case study heading and close button outside the scrolling `.reader-body`. Keep the slides and thumbnails in the same order with the video last. Each slide needs a short data-caption. Update both sets of GitHub and live website links when a deployment moves. Replace the public résumé at `public/Clark-Ardiente-Resume.pdf` with a version suitable for public sharing.

Project videos live under `public/`. The player loads the selected file on demand. The SafeDegrees and SynithAI videos use locally synthesized English narration (Kokoro af_heart for SafeDegrees and am_michael for SynithAI), visible captions and optional WebVTT tracks. All three have English WebVTT tracks and expandable transcripts. Switching to photos, leaving the gallery, or opening a case study pauses the player.

The hero uses a WebGL 2 shader in `src/disk.frag` to render orbiting plasma, a thin inner light ring and a lensed view of the far side of the disk. `src/disk.ts` controls the render loop. `src/rays.ts` precomputes light paths for a distant viewer in a Schwarzschild geometry. The shader samples the first two crossings of a thin disk and approximates the unresolved photon ring. The gas motion, brightness, color and timing are artistic choices. Bright patches circulate in roughly four seconds. The inner disk moves faster than the outer gas, and overlapping strands bow across the shadow as the viewing angle changes. The shader targets up to 60 frames per second. Narrow touchscreens and lower-powered devices use a smaller render target and 600 foreground stars. The shader compiles asynchronously when supported. With reduced motion the disk renders a still frame, and the foreground stars load only when motion is enabled and the hero is visible after the intro. Browsers without WebGL 2 show a still black hole.

`src/sky.ts` draws 1,400 stars (600 on lower-powered devices) from a single point buffer. The vertex shader handles perspective and rotation. The disk and starfield share the shader compiler in `src/program.ts` and rebuild their own resources after a WebGL context is restored. The mobile intro test checks for moving foreground stars and keeps the total decoded production JavaScript below 200 kB.

Deep Space is the default, including on light devices. Choose Cosmic Dawn or System beside Resume on desktop or in the mobile menu. The browser stores only the appearance choice in `portfolio-theme`. Blocked storage leaves the controls usable for the current visit. The page resolves the choice before rendering. Both WebGL scenes reuse their existing renderers, and the five-tap experience temporarily keeps its own night palette.

The Motion control near the bottom of the introduction pauses and resumes the background, black hole, contact galaxy and interaction effects. It follows the system's reduced-motion setting on page load and when the preference changes. `src/effects.ts` uses the Web Animations API to move the nebula and nearer stars independently. `src/galaxy.ts` rotates a cached spiral in a tilted plane, with foreground stars orbiting at different speeds. The canvas stops when it leaves the viewport, and the background pauses when the tab is hidden.

## Sources and credits

- [Heart Nebula, IC 1805](https://commons.wikimedia.org/wiki/File:IC1805_12Ha_88OIII_PSP.jpg) by Patricebaumelle via Wikimedia Commons (CC0 1.0). The letter loads a local 960px copy when opened.

- SafeDegrees uses the supplied demo photos and [repository screenshots](https://github.com/Rzenz/SafeDegrees/tree/main/docs/screenshots). Its second slide is an AI-styled illustration based on the prototype photo. The gallery opens on the real device. Both SafeDegrees and AeroDrop have 720px WebP previews and full-size photos for zooming.
- [SynithAI](https://github.com/VanquishVoid/SynithAI) uses desktop and mobile dashboard screenshots from the local project review.
- [AeroDrop](https://github.com/Rzenz/AeroDrop) uses the [original app icon](https://github.com/Rzenz/AeroDrop/blob/main/tool/icon/app_icon.png) with the portfolio’s space background and the team presentation photo and explainer from [teammate Erickson Tiu](https://janedoewantsyou.vercel.app/). Project descriptions, technologies and contributions reflect the supplied résumé.
- The portrait and résumé are based on the provided CV. The résumé uses the same mobile number and email as the contact section and omits the street address.
- The space background and AeroDrop cover use [Lupus 3, ESO/F. Comeron](https://www.eso.org/public/images/eso1303a/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The wallpaper was converted to WebP, cropped by CSS and darkened for readability. The page links to public/attribution.txt in its document metadata.
- The black hole is based on the two supplied clips, [NASA Goddard's visualization](https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/) and the light path equation in [Eric Bruneton's paper](https://ebruneton.github.io/black_hole_shader/paper.pdf). The static fallback was generated for this site. Foreground stars and the contact galaxy are rendered in code. Icons use Lucide, the GitHub symbol from Simple Icons, and a custom orbit mark. Manrope and Space Grotesk are served locally with their licenses.

### Scroll and pointer motion

The page uses native scrolling. GSAP ScrollTrigger in `src/journey.ts` maps scroll position to the black hole, star layers and contact galaxy, while IntersectionObserver triggers one-time content entrances. Desktop pointers tilt photos and attract primary buttons. When supported, the View Transitions API expands a visible gallery into its case study. Motion off and reduced motion disable these effects. The header line always indicates reading progress.

## One-on-one scene

Tap the main black hole five times, or focus it and press Enter five times. Steps must be less than 1.8 seconds apart. Drag to rotate. Repeat the five taps or key presses to return and clear the answers. Escape and the close button work too.

Use the ignored local environment file for development and Worker secrets for production. Set ORBIT_CODE and ORBIT_FACTS separately on each server. The latter is a JSON object with short answers under likes, family, languages, pets, admiration, hobbies, music, watchlist, nicknames or birthday. For an optional second reveal under admiration, supply both hint (up to 360 characters) and morse (one letter in dots and dashes). Anyone with the shared code can inspect both values on unlock. Omit unconfirmed topics. Never put either setting in Vite client variables or Git. A shared code is a novelty gate. Anyone with the code can read all configured answers. Only use information approved for that audience.

The Pages build uses the existing chat endpoint origin. Deploy the Worker with both secrets before publishing the client. POST /api/orbit uses the origin check, body limit and rate limits without calling Gemini. No questions are sent after unlocking. Clear the secret to disable new unlocks, or rotate it if shared unintentionally. Run node --test tests/orbit.mjs and npm test -- encounter.spec.ts before release.

The fifth tap requests /api/music and starts the loop. This origin-checked, rate-limited GET serves audio without a passcode. The passcode unlocks personal replies and the music toggle and volume slider without restarting playback. Closing the scene stops the audio. The local server and Worker expect a dedicated sibling directory `../.portfolio-orbit/` containing only `ambient.m4a`. Create the sibling directory before running Wrangler even if music is unavailable. Use a stereo AAC export at background volume. Keep this directory outside both Git and the Pages build. Check the file list with `npx wrangler deploy --dry-run` before release. Keep `run_worker_first` enabled so a direct asset request cannot bypass the Worker. Only publish audio you have permission to share. Verify denied requests and successful playback after release. To roll back, restore the prior Worker and Pages releases.

The current audio edit trims 16 seconds from the start and fades in over 0.55 seconds. When replacing the soundtrack, run `node scripts/orbit-levels.mjs` with FFmpeg available to regenerate the light intensity samples from the local audio. The hero reads these values from the playback clock.

Choosing Hint crossfades the sky track into the local instrumental `public/sunbreak.mp3` over 1.15 seconds. The disk turns gold during the hint. Another topic restores the blue disk and sky track. The local star-unlock.mp3 cue plays only after a valid second passcode and follows the music toggle and volume. Sunbreak plays continuously through the envelope, the letter and the return to the galaxies. The cursor briefly holds and fades at each sentence ending. Show full letter skips the writing effect. When the sign-off first comes into view, a shooting star leads into a handwritten Clark signature. On return, the sheet slips back into its envelope and travels toward the selected galaxy. Pausing the sky or enabling reduced motion skips both effects. Read on advances through the message, then changes to Back to top. The Galaxies button and Escape both return to the selected galaxy. The Hint button returns to the clue. Reduced motion shows the entire message immediately. Both tracks share the music toggle and volume slider. The letter remains readable if audio fails. The MP3 is public and contains no letter content.

The envelope and pressed flowers are drawn in SVG. The envelope has no addressee. The sheet lifts from its pocket and returns to the selected galaxy when closed. The final constellation uses the accepted initial. The two stars and the golden thread follow the writing. The sky slows during a quiet passage, and Sunbreak softens within the selected volume. The book button switches to a plain reading view with a text button for the closing line while the galaxies continue drifting. The paper scrolls independently. Leaving the tab suspends the writing until you return. Select the flower by the signature to see the closing inscription. Reduced motion and Pause sky skip the reveal effects. Wax, paper, wind, chime and writing sounds are synthesized locally and follow the music controls. The script face is self-hosted Allura from Fontsource under the SIL Open Font License (see public/allura-license.txt).

Keep ORBIT_LETTER in the local environment and Worker secrets only. Its JSON object contains an uppercase initial, a letter string and an optional postscript of up to 360 characters. Anyone who solves both shared codes can read it. Never commit the text.
