# Israel: IS 5568 and regulation 35

Read this when the site is in Hebrew, has a Hebrew version, or the user says it serves people in Israel. It adds a separate section to the audit report. It doesn't change the WCAG score, grade or conformance level: those still measure WCAG 2.2 A and AA.

This is a technical checklist, not legal advice. Who must comply, exemptions and deadlines are for the site owner's lawyer or accessibility consultant (מורשה נגישות שירות).

## The rules in short

- **The law:** the Equal Rights for Persons with Disabilities Law, and the Service Accessibility Regulations, 2013 (תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013). Regulation 35א(א) requires internet services to meet the Israeli internet accessibility standard at **level AA**, except apps (35ג) and time-based media, which have their own rules.
- **The standard:** IS 5568 Part 1 (ת"י 5568 חלק 1), September 2023 edition. It is **WCAG 2.0** (December 2008) with national changes. Part 2 of the same edition covers accessible digital documents (PDF, Word and the like).
- **The statement:** regulation 35ה requires an accessibility statement (הצהרת נגישות), described below.

A site that passes WCAG 2.2 AA passes nearly all of IS 5568 AA, because WCAG 2.2 includes every WCAG 2.0 criterion. The differences are the national changes, and the statement.

## National changes in IS 5568 (2023)

| Criterion | WCAG 2.0/2.2 | IS 5568 | What it means for the audit |
| --- | --- | --- | --- |
| 1.2.1, 1.2.2, 1.2.3 (audio/video alternatives, captions, audio description or alternative for prerecorded media) | A | **AA** | Still required at AA. No change in practice. |
| 1.2.4 Captions (Live) | AA | **AAA** | Not required for IS 5568 AA (the standard cites the difficulty of live Hebrew captions). Still a WCAG AA failure. |
| 1.2.5 Audio Description (Prerecorded) | AA | **AAA** | Same as 1.2.4. |
| 2.4.10 Section Headings | AAA | **AA** | **Extra requirement.** Every page with text content that has a hierarchical structure must mark its section titles as headings (`<h1>`–`<h6>`). Fake headings (bold `<div>`, `<p class="title">`) fail it. |
| 3.1.2 Language of Parts | AA | Not required on Hebrew pages | The standard says screen readers detect the other language through UTF-8. Still a WCAG AA failure; keep reporting it, and note it in this section. |

Annex D of the standard explains these changes and is informative only. The regulations also list exemptions and dates (old content, documents, small bodies, technical exemptions). Don't decide these yourself: if the user mentions an exemption, record it.

## The accessibility statement (regulation 35ה)

The site must state, **in a prominent place on the site** and in any app it runs, an accessibility statement following the standard's guidelines. It must include:

1. **The accessibility adjustments that were made** (what was made accessible, and to which standard and level, e.g. "ת"י 5568 ברמה AA").
2. **Details of the accessibility coordinator** (רכז נגישות), if the organization must appoint one: name and how to reach them.
3. **How to contact the organization** to ask for accessibility or to report a missing adjustment (phone, email, form).
4. **If the site has an exemption** (for example a technical exemption under 35ו): that it has one, and the alternative accessibility it provides instead.

Good practice that most Israeli statements also include: the date the statement was last updated, and parts of the site known not to be accessible yet.

### How to check it

**Static audit (step 1):**

- Find the statement page: routes, files or CMS pages named `accessibility`, `accessibility-statement`, `negishut`, `הצהרת-נגישות`; locale strings containing "הצהרת נגישות" or "נגישות".
- Find how it's reached: a link in the shared footer or header layout, so it appears on **every** page. A link only on the home page, or only inside a widget, is a weak "prominent place"; report it as a finding.
- Read its content against the four items above, and check its date. A template statement that names a different site, a coordinator placeholder ("ישראל ישראלי", "שם הרכז"), or claims a level the audit shows is false counts as a problem.
- If the site has a Hebrew and an English version, check each has the statement in its own language.

**Browser audit (step 4):** `page-checks.cjs` lists, per page, the links that look like an accessibility statement link (`statementLinks`). Check it's found on every page, the link is reachable by keyboard and has a clear name ("הצהרת נגישות"), and the page it opens loads.

**An accessibility widget is not a statement, and not a fix.** Many Israeli sites add an "accessibility menu" overlay. Audit the site with the widget closed; the widget doesn't change the code's findings. If the statement claims conformance because of the widget, say so in the report.

### Severity

Report these in the Israeli section with a pass/fail result, not in the WCAG score:

| Problem | Severity |
| --- | --- |
| No accessibility statement on the site | **Serious** |
| Statement exists but isn't linked from every page, or is hard to find | Moderate |
| Missing the coordinator details or the way to report a problem | Serious |
| Missing the list of adjustments, or claims a level the audit disproves | Moderate |
| No date, or not updated after major changes | Minor |
| 2.4.10 fails (fake headings on structured text) | Use the normal severity scale; it is an IS 5568 AA failure |

### Fix tasks

The statement is content: the agent can't know the coordinator's name or the organization's phone number. Write the fix as a **Needs content** task (see SKILL.md 1b) with a Hebrew template the user fills in, for example:

```
הצהרת נגישות

<שם הארגון> פועל להנגשת אתר זה לאנשים עם מוגבלות, בהתאם לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, ולתקן הישראלי ת"י 5568 ברמה AA.

התאמות שבוצעו: <רשימה, לפי ממצאי הבדיקה: ניווט במקלדת, טקסט חלופי לתמונות, ניגודיות, כותרות, טפסים נגישים…>
חלקים שעדיין אינם נגישים: <רשימה, או "לא ידוע על חלקים כאלה">
רכז/ת הנגישות: <שם>, <טלפון>, <דוא"ל>
נתקלתם בבעיית נגישות? אפשר לפנות אלינו: <טלפון>, <דוא"ל>, <טופס>
<אם יש פטור: פירוט הפטור וההתאמות החלופיות>
עדכון אחרון: <תאריך>
```

Fill the "adjustments made" list from the audit's own results, and only with what the final audit confirms.
