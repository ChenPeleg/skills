# WCAG 2.2 Level A and AA: what to check in code

All 55 success criteria at Level A (31) and AA (24) in WCAG 2.2. 4.1.1 Parsing was removed in 2.2 and is not listed. Each criterion says what it requires and what to look for in the code. Official text: https://www.w3.org/TR/WCAG22/ · Understanding docs: https://www.w3.org/WAI/WCAG22/Understanding/

## 1. Perceivable

### 1.1 Text alternatives

- **1.1.1 Non-text Content (A).** Every image, icon, chart and image button has a text alternative; decorative images are hidden.
  - `<img>` without `alt`; `alt` that is useless: a file name (`IMG_2041.jpg`), "image", "photo", "logo", "icon", or text that repeats the caption, heading or card title next to it (a screen reader reads it twice).
  - Good alt text says what the image is there to tell, not what it looks like or where it sits: a banner with the words "הזמינו עכשיו" has `alt="הזמינו עכשיו"`, not "a banner with a train and text". A linked image's alt says where the link goes. Alt text is content: if the image's purpose isn't clear, it is a **Needs content** fix (see SKILL.md 1b), not something to invent.
  - Decorative images: `alt=""` (not missing), CSS backgrounds, or `aria-hidden="true"` on decorative `<svg>`.
  - Informative inline `<svg>`: `role="img"` with `aria-label` or `<title>`.
  - `<input type="image">` needs `alt`; `<area>` needs `alt`.
  - Icon fonts (`<i class="fa-…">`) used as the only content of a link or button.
  - `<canvas>`, `<object>`, `<embed>`, `<iframe>` without a text alternative / `title`.
  - CAPTCHA without an alternative form.

### 1.2 Time-based media

- **1.2.1 Audio-only and Video-only (Prerecorded) (A).** Audio-only has a transcript; video-only has a transcript or audio track.
- **1.2.2 Captions (Prerecorded) (A).** `<video>` with speech has `<track kind="captions">` (or burned-in / platform captions, e.g. YouTube `cc_load_policy`).
- **1.2.3 Audio Description or Media Alternative (Prerecorded) (A).** Video has audio description or a full text alternative.
- **1.2.4 Captions (Live) (AA).** Live streams have captions.
- **1.2.5 Audio Description (Prerecorded) (AA).** Prerecorded video has audio description (`<track kind="descriptions">` or a described version) when visuals carry information not in the audio.
  - Search: `<video`, `<audio`, `<iframe` to YouTube/Vimeo, media player components, `.vtt`/`.srt` files. Mark N/A if there is no media.

### 1.3 Adaptable

- **1.3.1 Info and Relationships (A).** Structure shown visually is in the markup.
  - Headings styled with `<div class="title">`/`<b>`/`<p class="big">` instead of `<h1>`–`<h6>` (fake headings: text that looks like a heading but isn't one); skipped levels that break the outline. The fix is a real heading element at the right level, not `role="heading"`.
  - Lists not marked as `<ul>/<ol>/<dl>`.
  - Data tables without `<th>` (and `scope` on complex tables) or `<caption>`; layout tables with `<th>`.
  - Form fields without a programmatic label: `<input>` with no `<label for>`, wrapping `<label>`, `aria-label` or `aria-labelledby`. Placeholder is not a label.
  - Groups of radios/checkboxes without `<fieldset>`+`<legend>` or `role="group"` with a name.
  - Landmarks: `<header>`, `<nav>`, `<main>`, `<footer>`; one `<main>`.
  - Required state only shown by color or `*` with no `required`/`aria-required`.
- **1.3.2 Meaningful Sequence (A).** DOM order matches reading order. Look for CSS `order`, `flex-direction: *-reverse`, `grid-area`, absolute positioning that reorders content.
- **1.3.3 Sensory Characteristics (A).** Instructions don't rely only on shape, size, position or sound ("click the round button on the right").
- **1.3.4 Orientation (AA).** No lock to portrait or landscape: `screen.orientation.lock`, CSS `@media (orientation: …)` that hides content or rotates it.
- **1.3.5 Identify Input Purpose (AA).** Fields that ask for the user's own data have the right `autocomplete` (`name`, `given-name`, `email`, `tel`, `street-address`, `postal-code`, `cc-number`, `username`, `current-password`, `new-password`, `one-time-code`, …). `autocomplete="off"` on such fields fails.

### 1.4 Distinguishable

- **1.4.1 Use of Color (A).** Color isn't the only way to convey meaning: links inside text distinguished only by color (no underline and < 3:1 against body text), errors shown only in red, chart series only by color, required fields only by color.
- **1.4.2 Audio Control (A).** Audio that plays automatically for more than 3 s can be paused or muted: `autoplay` on `<audio>`/`<video>` without `muted`, background sound.
- **1.4.3 Contrast (Minimum) (AA).** Text contrast ≥ 4.5:1; large text (≥ 24px, or ≥ 18.66px bold) ≥ 3:1. Compute from the CSS color pairs (including theme tokens, Tailwind classes, dark mode, hover/focus/disabled-but-not-disabled states, placeholder text, text over images). Logos and truly disabled controls are exempt. Hover, focus and visited states often fail while the resting state passes. Fix in the color token or CSS variable, not per element.
- **1.4.4 Resize Text (AA).** Text can be zoomed to 200% without loss: `maximum-scale=1`/`user-scalable=no` in the viewport meta, fixed `height` + `overflow: hidden` on text containers, text in images.
- **1.4.5 Images of Text (AA).** Text is real text, not an image (logos exempt).
- **1.4.10 Reflow (AA).** At 320 CSS px wide, no horizontal scroll for vertical-scrolling content: fixed widths (`width: 1200px`, `min-width` on body/containers), non-wrapping `white-space: nowrap` on long text, missing responsive breakpoints. Data tables, maps and diagrams are exempt.
- **1.4.11 Non-text Contrast (AA).** UI component boundaries (input borders, buttons without text-color contrast, checkboxes), focus indicators, and meaningful graphics have ≥ 3:1 against adjacent colors.
- **1.4.12 Text Spacing (AA).** No loss of content when line-height 1.5, paragraph spacing 2×, letter-spacing 0.12em, word-spacing 0.16em: fixed heights on text boxes, `overflow: hidden`, `!important` line-heights.
- **1.4.13 Content on Hover or Focus (AA).** Tooltips/popovers shown on hover or focus are dismissible (Esc) without moving the pointer, hoverable (pointer can move onto them), and persistent until dismissed. Look for `:hover` show rules, `mouseenter`/`mouseleave` handlers, `title`-like custom tooltips.

## 2. Operable

### 2.1 Keyboard accessible

- **2.1.1 Keyboard (A).** Everything works by keyboard.
  - `onClick` on `<div>`, `<span>`, `<li>`, `<img>`, `<a>` without `href`: needs to be a `<button>`/`<a href>`, or have `tabindex="0"`, a role, and Enter/Space handlers.
  - Handlers only on `mouseover`/`mousedown`/`dblclick`/drag with no keyboard equivalent.
  - `tabindex="-1"` on things users must reach; custom widgets (menus, tabs, sliders, comboboxes) without arrow-key support per the ARIA Authoring Practices.
- **2.1.2 No Keyboard Trap (A).** Focus can always move away: modals that capture Tab but have no Esc/close, embedded players/iframes that trap focus, `keydown` handlers that `preventDefault()` Tab.
- **2.1.4 Character Key Shortcuts (A).** Single-key shortcuts (letters, numbers, punctuation without a modifier) can be turned off, remapped, or only work when the relevant control has focus. Search `keydown`/`keypress` handlers checking `e.key` with no `ctrlKey/metaKey/altKey`.

### 2.2 Enough time

- **2.2.1 Timing Adjustable (A).** Time limits (session timeouts, auto-advancing steps, `setTimeout` redirects, `<meta http-equiv="refresh">`) can be turned off, adjusted or extended (warning with ≥ 20 s to extend).
- **2.2.2 Pause, Stop, Hide (A).** Moving, blinking, scrolling or auto-updating content that starts automatically and lasts > 5 s has a pause/stop/hide control: carousels with autoplay, marquees, animated GIFs/Lottie, tickers, auto-refreshing feeds.

### 2.3 Seizures

- **2.3.1 Three Flashes or Below Threshold (A).** Nothing flashes more than 3 times per second. Check CSS animations/keyframes with short durations and high-contrast color changes, video/GIF content.

### 2.4 Navigable

- **2.4.1 Bypass Blocks (A).** A way to skip repeated content: a "Skip to main content" link as the first focusable element pointing at `<main>` (that target exists and the link becomes visible on focus), or proper landmarks/headings.
- **2.4.2 Page Titled (A).** Every page has a descriptive `<title>`; SPAs update `document.title` on route change.
- **2.4.3 Focus Order (A).** Focus order is logical: positive `tabindex` values (`tabindex="1"`+), modals that don't move focus in and back out, content inserted out of DOM order, focus not moved after SPA navigation.
  - Hidden things that still take focus: closed menus and dropdowns hidden with `opacity: 0`, `transform` or `left: -9999px`; off-canvas drawers; inactive carousel slides; collapsed accordion panels; content under `aria-hidden="true"`. Keyboard users tab into something they can't see. Hide closed content with `hidden`, `display: none` or `inert` (not opacity or position alone). A skip link that becomes visible on focus is fine.
- **2.4.4 Link Purpose (In Context) (A).** Link text (with its sentence/list item/heading context) says where it goes: "click here", "read more", "learn more" repeated without `aria-label`/visually hidden text; icon-only links without a name; empty links.
- **2.4.5 Multiple Ways (AA).** More than one way to find a page (nav + search, sitemap, or links), except pages that are a step in a process.
- **2.4.6 Headings and Labels (AA).** Headings and labels describe the topic or purpose; no empty headings, no duplicated vague labels.
- **2.4.7 Focus Visible (AA).** Keyboard focus is visible: `outline: none`/`outline: 0` without a replacement `:focus-visible` style, `*:focus { outline: none }` resets, Tailwind `outline-none`/`focus:outline-none` without a `focus-visible:ring`.
- **2.4.11 Focus Not Obscured (Minimum) (AA).** A focused element isn't entirely hidden by author content: sticky headers/footers, cookie banners, chat widgets. Fix with `scroll-padding-top`/`scroll-margin`.

### 2.5 Input modalities

- **2.5.1 Pointer Gestures (A).** Multipoint or path-based gestures (pinch, swipe, drag paths) have a single-pointer alternative (buttons).
- **2.5.2 Pointer Cancellation (A).** Actions fire on up-event (`click`), not `mousedown`/`touchstart`/`pointerdown`, or can be aborted/undone.
- **2.5.3 Label in Name (A).** The accessible name contains the visible label text: `aria-label` that differs from the visible text (`<button aria-label="Submit form">Send</button>` fails).
- **2.5.4 Motion Actuation (A).** Features triggered by device motion (`devicemotion`, `deviceorientation`, shake) have a UI alternative and can be turned off.
- **2.5.7 Dragging Movements (AA).** Drag-and-drop (sortable lists, sliders, kanban, file drop zones, maps) has a single-pointer alternative (buttons, click to select then click target, file input).
- **2.5.8 Target Size (Minimum) (AA).** Pointer targets are at least 24×24 CSS px, or have enough spacing (a 24px circle on each doesn't overlap another). Exempt: inline links in text, native unstyled controls, essential sizes. Check icon buttons, close "×" buttons, pagination, small checkboxes.

## 3. Understandable

### 3.1 Readable

- **3.1.1 Language of Page (A).** `<html lang="…">` with a valid code matching the content.
- **3.1.2 Language of Parts (AA).** Passages in another language have `lang` on their element (proper names and technical terms exempt).
- **Language of accessible text (applies 4.1.2, 1.1.1, 2.4.6, 2.5.3, 3.1.2).** `aria-label`, `alt`, `title`, sr-only text, live-region messages and `<title>` are in the page's language (Hebrew on a Hebrew page), translated through the same i18n as the visible text, or carry their own `lang`. RTL pages (`he`, `ar`, `fa`, `ur`, `yi`) have `dir="rtl"`. See "Language checks" in SKILL.md.

### 3.2 Predictable

- **3.2.1 On Focus (A).** Focusing an element doesn't change context (no navigation, submit, new window or big focus jump on `focus`/`onFocus`).
- **3.2.2 On Input (A).** Changing a setting doesn't change context without warning: `<select onchange="location=…">`, auto-submit on radio/checkbox change, auto-advance between inputs.
- **3.2.3 Consistent Navigation (AA).** Repeated navigation is in the same relative order on every page (shared layout usually passes; check pages with their own nav).
- **3.2.4 Consistent Identification (AA).** Same function, same label/icon across pages (e.g. search is not "Search" on one page and "Find" on another).
- **3.2.6 Consistent Help (A).** Help mechanisms (contact details, chat, help link, FAQ) that appear on several pages are in the same relative order.

### 3.3 Input assistance

- **3.3.1 Error Identification (A).** Input errors are identified and described in text (not only a red border): error message tied to the field with `aria-describedby`/`aria-errormessage`, `aria-invalid="true"` set.
- **3.3.2 Labels or Instructions (A).** Fields have visible labels or instructions, including required format (dates, passwords).
- **3.3.3 Error Suggestion (AA).** When an error is detected and a fix is known, the message suggests it ("Enter a date as DD/MM/YYYY").
- **3.3.4 Error Prevention (Legal, Financial, Data) (AA).** Legal commitments, payments and data changes/deletions are reversible, checked, or confirmed before submitting.
- **3.3.7 Redundant Entry (A).** Information already entered in the same process is auto-filled or selectable (e.g. "same as shipping address"), not asked again.
- **3.3.8 Accessible Authentication (Minimum) (AA).** Login doesn't require a cognitive test (remember/transcribe a password or solve a puzzle) without an alternative: password fields must allow paste and password managers (no `onpaste` blocking, correct `autocomplete`), OTP fields allow paste, no image-puzzle CAPTCHAs without alternative (object-recognition CAPTCHAs are allowed).

## 4. Robust

- **4.1.2 Name, Role, Value (A).** Every UI component exposes a name, role, and state.
  - Buttons/links with no text and no `aria-label` (icon-only buttons, empty `<a>`).
  - Custom controls missing `role` (`button`, `checkbox`, `switch`, `tab`, `dialog`, `menu`, `combobox`) or state (`aria-expanded`, `aria-pressed`, `aria-checked`, `aria-selected`, `aria-current`) that is not updated in JS. A common case: `aria-expanded="false"` written as a fixed string in JSX/a template while the menu opens with a CSS class, so the screen reader always says "collapsed". Bind it to the same state that opens the menu.
  - Invalid ARIA: misspelled attributes, roles that don't exist, `aria-hidden="true"` on focusable elements or on a parent of focusable content, `aria-labelledby` pointing at a missing id, duplicate ids referenced by ARIA/labels.
  - `<iframe>` without `title`. Modals without `role="dialog"`/`<dialog>`, `aria-modal`, and a name.
- **4.1.3 Status Messages (AA).** Status messages that appear without moving focus (form saved, "3 results", cart updated, errors on submit, loading) are announced: `role="status"`/`aria-live="polite"`, `role="alert"` for urgent ones, present in the DOM before the message is inserted.

## Quick search patterns

Starting points for grep (adapt to the framework):

```
<img(?![^>]*\balt=)                 images without alt
outline:\s*(none|0)|outline-none    removed focus indicator
tabindex="[1-9]                     positive tabindex
on[Cc]lick=.*<(div|span|li)|<(div|span|li)[^>]*on[Cc]lick   clickable non-controls
user-scalable=no|maximum-scale=1    zoom blocked
autoplay                            auto-playing media
<html(?![^>]*\blang=)               missing page language
<iframe(?![^>]*\btitle=)            iframe without title
aria-hidden="true"                  check nothing focusable inside
aria-label="[A-Za-z]                English ARIA labels (check against page language)
aria-(expanded|pressed|checked|selected)="(true|false)"   state written as a fixed string: check it is updated
opacity:\s*0|translateX\(-?100%|left:\s*-9999px   hidden content that may still take focus
<(div|p|span)[^>]*class="[^"]*(title|heading|header)   fake headings
role="(button|link|checkbox|heading|list|navigation|main|dialog)"   ARIA recreating a native element
placeholder=                        check a real label exists
autocomplete="off"                  check personal-data fields
onpaste|on:paste|@paste             paste blocked (3.3.8)
mousedown|touchstart|pointerdown    action on down-event (2.5.2)
setTimeout|setInterval|http-equiv="refresh"   time limits, auto-updates
```
