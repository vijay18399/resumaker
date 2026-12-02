import { ResumeData, TemplateConfig } from '../models/resume.model';
import { renderExtraSections, ResumeTemplate, escapeTypst, formatEmail, formatBullets, formatResumeDate, formatResumeDateRange, formatProfileLinks, formatEducationScore, getSectionHeading, getTypstMargin, getTypstFontSize } from './template.interface';

/**
 * Meridian CV Template
 * 100% Faithful implementation of @preview/meridian-cv:0.1.0 from Typst Universe
 *
 * Distinctive Signature:
 * 1. Masthead flush RIGHT (the mirror signature):
 *    - Name in large bold ink (#1f2430, 24pt)
 *    - Profession in accent color (12pt)
 *    - Clean muted contact line (8.6pt)
 *    - Underneath: thin edge-to-edge accent line (0.6pt)
 * 2. Section labels flush RIGHT:
 *    - Thin accent rule (0.6pt) fills from the left margin all the way up to
 *      the tracked UPPERCASE accent label aligned at the right margin.
 * 3. Entries left-aligned:
 *    - Semibold title leading with muted subtitle, dates right-aligned in meta-size (8.6pt).
 *    - Location and metadata below in muted gray.
 *    - Body achievements and bullet points below.
 * 4. Elegant typography set in Libertinus Serif / Linux Libertine.
 */
export class MeridianCvTemplate implements ResumeTemplate {
  readonly id = 'meridian_cv';
  readonly name = 'Meridian CV';
  readonly defaultPrimaryColor = '#0f172a'; // Default Black / Obsidian Slate
  readonly metadata = {
    credit: 'Inspired by @preview/meridian-cv on Typst Universe',
    description: 'Serif mirror layout with flush-right masthead, right-aligned section labels with leading rules, and clean left-aligned entries.',
    previewImg: 'templates/meridian.webp',
    tags: ['Academic', 'Research', 'Editorial', 'Serif', 'Meridian']
  };

  render(d: ResumeData, config?: TemplateConfig, sectionOrder?: string[]): string {
    const b = d.basics || { name: '' };
    const hidden = d.hiddenSections || {};
    const primaryColor = config?.accentColor || config?.primaryColor || this.defaultPrimaryColor;

    const locStr = b.location
      ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ')
      : '';

    const contactLinks: string[] = [];
    if (b.email) contactLinks.push(formatEmail(b.email));
    if (b.phone) contactLinks.push(escapeTypst(b.phone));
    if (locStr) contactLinks.push(escapeTypst(locStr));
    contactLinks.push(...formatProfileLinks(b.profiles, b.url));
    const contactLine = contactLinks.join(' #h(0.6em) | #h(0.6em) ');

    // Work Experience entries
    const expItems = (d.work || []).map(exp => {
      const dateStr = formatResumeDateRange(exp.startDate, exp.endDate, '–');
      const loc = exp.location ? escapeTypst(exp.location) : '';
      const summaryStr = exp.summary?.trim() ? `\n#v(1.5pt)\n#text(style: "italic", fill: muted)[${escapeTypst(exp.summary)}]\n#v(1.5pt)` : '';
      const bulletsStr = (exp.highlights && exp.highlights.length > 0)
        ? `\n${formatBullets(exp.highlights)}`
        : '';

      const workBlock = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(exp.position)}",
  subtitle: "${escapeTypst(exp.name)}",
  dates: "${escapeTypst(dateStr)}",
  location: "${loc}"
)[${summaryStr}${bulletsStr}]]`;

      return exp.id ? `#link("nav:entry:work:${exp.id}")[${workBlock}]` : workBlock;
    }).join('\n\n#v(5pt)\n\n');

    // Education entries
    const eduItems = (d.education || []).map(edu => {
      const dateStr = formatResumeDateRange(edu.startDate, edu.endDate, '–');
      const degreeStr = [edu.studyType, edu.area].filter(Boolean).join(' in ');
      const gpaStr = formatEducationScore(edu.score);
      const degreeFull = `${degreeStr}${gpaStr ? ' ' + gpaStr : ''}`;

      const block = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(degreeFull)}",
  subtitle: "${escapeTypst(edu.institution)}",
  dates: "${escapeTypst(dateStr)}",
  location: ""
)[]]`;
      return edu.id ? `#link("nav:entry:education:${edu.id}")[${block}]` : block;
    }).join('\n\n#v(4pt)\n\n');

    // Projects entries
    const projItems = (d.projects || []).map(proj => {
      const dateStr = formatResumeDateRange(proj.startDate, proj.endDate, '–');
      const roleStr = proj.description || proj.summary || '';
      const techStr = (proj.keywords && proj.keywords.length > 0) ? proj.keywords.join(', ') : '';
      const bulletsStr = (proj.highlights && proj.highlights.length > 0)
        ? `\n${formatBullets(proj.highlights)}`
        : '';

      const subtitlePart = [roleStr, techStr].filter(Boolean).join(' — ');

      const block = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(proj.name)}",
  subtitle: "${escapeTypst(subtitlePart)}",
  dates: "${escapeTypst(dateStr)}",
  url: "${proj.url ? escapeTypst(proj.url) : ''}",
  location: ""
)[${bulletsStr}]]`;

      return proj.id ? `#link("nav:entry:projects:${proj.id}")[${block}]` : block;
    }).join('\n\n#v(4.5pt)\n\n');

    // Skills entries
    const skillsItems = (d.skills || []).map(s => {
      const kws = (s.keywords || []).join(', ');
      const block = `#block(breakable: false)[*${escapeTypst(s.name)}:* ${escapeTypst(kws)}]`;
      return s.id ? `#link("nav:entry:skills:${s.id}")[${block}]` : block;
    }).join('\n#v(2pt)\n');

    // Certificates entries
    const certItems = (d.certificates || []).map(c => {
      const dateStr = c.date ? escapeTypst(formatResumeDate(c.date)) : '';
      const block = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(c.name)}",
  subtitle: "${escapeTypst(c.issuer || '')}",
  dates: "${dateStr}",
  url: "${c.url ? escapeTypst(c.url) : ''}",
  location: ""
)[]]`;
      return c.id ? `#link("nav:entry:certificates:${c.id}")[${block}]` : block;
    }).join('\n#v(3pt)\n');

    // Awards entries
    const awardItems = (d.awards || []).map(a => {
      const dateStr = a.date ? escapeTypst(formatResumeDate(a.date)) : '';
      const block = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(a.title)}",
  subtitle: "${escapeTypst(a.awarder || '')}",
  dates: "${dateStr}",
  location: "${escapeTypst(a.summary || '')}"
)[]]`;
      return a.id ? `#link("nav:entry:awards:${a.id}")[${block}]` : block;
    }).join('\n#v(3pt)\n');

    // Languages entries
    const langItems = (d.languages || []).map(l => {
      const fluency = l.fluency ? ` (#text(fill: muted)[${escapeTypst(l.fluency)}])` : '';
      const block = `#block(breakable: false)[  - *${escapeTypst(l.language)}*${fluency}]`;
      return l.id ? `#link("nav:entry:languages:${l.id}")[${block}]` : block;
    }).join('\n#v(2pt)\n');

    // Interests entries
    const interestItems = (d.interests || []).map(i => {
      const kws = i.keywords?.length ? `: ${escapeTypst(i.keywords.join(', '))}` : '';
      const block = `#block(breakable: false)[  - *${escapeTypst(i.name)}*${kws}]`;
      return i.id ? `#link("nav:entry:interests:${i.id}")[${block}]` : block;
    }).join('\n#v(2pt)\n');

    // Volunteer entries
    const volunteerItems = (d.volunteer || []).map(v => {
      const dateStr = formatResumeDateRange(v.startDate, v.endDate, '–');
      const locStr = typeof v.location === 'object' && v.location
        ? [v.location.city, v.location.region].filter(Boolean).join(', ')
        : (typeof v.location === 'string' ? v.location : '');
      const summaryStr = v.summary?.trim() ? `\n#v(1.5pt)\n#text(style: "italic", fill: muted)[${escapeTypst(v.summary)}]\n#v(1.5pt)` : '';
      const bulletsStr = (v.highlights && v.highlights.length > 0)
        ? `\n${formatBullets(v.highlights)}`
        : '';

      const block = `#block(breakable: false)[#meridian-entry(
  title: "${escapeTypst(v.position)}",
  subtitle: "${escapeTypst(v.organization)}",
  dates: "${escapeTypst(dateStr)}",
  location: "${escapeTypst(locStr)}"
)[${summaryStr}${bulletsStr}]]`;
      return v.id ? `#link("nav:entry:volunteer:${v.id}")[${block}]` : block;
    }).join('\n\n#v(5pt)\n\n');

    // References entries
    const refItems = (d.references || []).map(r => {
      const orgStr = r.organization ? ` (${escapeTypst(r.organization)})` : '';
      const relStr = r.relationship ? ` — #text(style: "italic", fill: muted)[${escapeTypst(r.relationship)}]` : '';
      const quoteStr = r.reference?.trim() ? `\n#v(1.5pt)\n#text(style: "italic", fill: muted)["${escapeTypst(r.reference.trim())}"]` : '';
      const block = `#block(breakable: false)[*${escapeTypst(r.name)}*${orgStr}${relStr}${quoteStr}]`;
      return r.id ? `#link("nav:entry:references:${r.id}")[${block}]` : block;
    }).join('\n\n#v(4pt)\n\n');

    const snippets: Record<string, string> = {
      languages: !hidden['languages'] && d.languages?.length ? `#block(breakable: false)[
#link("nav:section:languages")[#cv-section("${getSectionHeading('languages', config)}")]
${langItems}
]
` : '',
      interests: !hidden['interests'] && d.interests?.length ? `#block(breakable: false)[
#link("nav:section:interests")[#cv-section("${getSectionHeading('interests', config)}")]
${interestItems}
]
` : '',
      volunteer: !hidden['volunteer'] && d.volunteer?.length ? `#block(breakable: false)[
#link("nav:section:volunteer")[#cv-section("${getSectionHeading('volunteer', config)}")]
${volunteerItems}
]
` : '',
      references: !hidden['references'] && d.references?.length ? `#block(breakable: false)[
#link("nav:section:references")[#cv-section("${getSectionHeading('references', config)}")]
${refItems}
]
` : '',
      summary: !hidden['summary'] && b.summary?.trim() ? `#block(breakable: false)[
#link("nav:section:summary")[#cv-section("${getSectionHeading('summary', config)}")]
#pad(bottom: 0.3em)[${escapeTypst(b.summary)}]
]
` : '',
      work: !hidden['work'] && d.work?.length ? `#block(breakable: false)[
#link("nav:section:work")[#cv-section("${getSectionHeading('work', config)}")]
${expItems}
]
` : '',
      education: !hidden['education'] && d.education?.length ? `#block(breakable: false)[
#link("nav:section:education")[#cv-section("${getSectionHeading('education', config)}")]
${eduItems}
]
` : '',
      projects: !hidden['projects'] && d.projects?.length ? `#block(breakable: false)[
#link("nav:section:projects")[#cv-section("${getSectionHeading('projects', config)}")]
${projItems}
]
` : '',
      skills: !hidden['skills'] && d.skills?.length ? `#block(breakable: false)[
#link("nav:section:skills")[#cv-section("${getSectionHeading('skills', config)}")]
${skillsItems}
]
` : '',
      certificates: !hidden['certificates'] && d.certificates?.length ? `#block(breakable: false)[
#link("nav:section:certificates")[#cv-section("${getSectionHeading('certificates', config)}")]
${certItems}
]
` : '',
      awards: !hidden['awards'] && d.awards?.length ? `#block(breakable: false)[
#link("nav:section:awards")[#cv-section("${getSectionHeading('awards', config)}")]
${awardItems}
]
` : ''
    };

    const defaultOrder = ['summary', 'work', 'education', 'projects', 'skills', 'certificates', 'awards', 'languages', 'interests', 'volunteer', 'references'];
    const effectiveOrder = sectionOrder && sectionOrder.length > 0 ? sectionOrder : defaultOrder;

    const renderedSections = effectiveOrder
      .map(id => snippets[id] || '')
      .filter(s => s.trim().length > 0)
      .join('\n');

    const paperSize = config?.paperSize || 'a4';
    const margin = getTypstMargin(config);
    const fontSize = getTypstFontSize(10.5, config);

    return `// ==========================================
// Meridian CV Template (@preview/meridian-cv:0.1.0)
// Authentic Serif Mirror Layout with Flush-Right Masthead
// ==========================================

#let ink = rgb("#1f2430")
#let muted = rgb("#6b7280")
#let display-size = 24pt
#let subhead-size = 12pt
#let body-size = ${fontSize}
#let label-size = 10pt
#let meta-size = 8.6pt
#let accent = rgb("${primaryColor}")

#set page(
  paper: "${paperSize}",
  margin: ${margin}
)

#set text(
  font: "Linux Libertine",
  size: ${fontSize},
  fill: ink,
  ligatures: false,
  hyphenate: false
)

#set par(justify: false, leading: 0.66em)
#set list(marker: ([•]), spacing: 4.5pt, body-indent: 4pt, indent: 0.5em)

// Links: clean muted gray
#show link: set text(fill: muted)

// Section label (flush RIGHT): leading rule fills from the left margin up to the uppercase label
#let cv-section(title) = block(breakable: false, sticky: true)[
  #v(0.7em)
  #grid(
    columns: (1fr, auto),
    column-gutter: 12pt,
    align: (horizon, horizon),
    line(length: 100%, stroke: 0.6pt + accent),
    text(size: label-size, weight: "semibold", tracking: 0.9pt, fill: accent, upper(title))
  )
  #v(0.4em)
]

// Entry Component: Title + Subtitle (left) | Dates (right)
#let meridian-entry(title: "", subtitle: "", dates: "", location: "", url: "", body) = {
  let titleContent = if url != "" {
    link(url)[#text(weight: "semibold", fill: ink)[#title]]
  } else {
    text(weight: "semibold", fill: ink)[#title]
  }

  let subtitleContent = if subtitle != "" {
    if title != "" {
      [#text(fill: muted)[ – ]#text(fill: muted)[#subtitle]]
    } else {
      [#text(fill: muted)[#subtitle]]
    }
  } else []

  grid(
    columns: (1fr, auto),
    align: (left + top, right + top),
    column-gutter: 0.75em,
    [#titleContent#subtitleContent],
    if dates != "" { [#text(size: meta-size, fill: muted)[#dates]] } else { [] }
  )
  if location != "" {
    [#v(1.5pt)
    #text(size: meta-size, fill: muted)[#location]]
  }
  if body != [] {
    [#v(2pt)
    #body]
  }
}

// Masthead: Flush-Right Signature
#align(right)[#link("nav:section:basics")[
  #text(size: display-size, weight: "bold", fill: ink)[${escapeTypst(b.name)}]
  ${b.label?.trim() ? `
    #v(3pt)
    #text(size: subhead-size, weight: "regular", fill: accent)[${escapeTypst(b.label || '')}]
  ` : ''}
  ${contactLinks.length > 0 ? `
    #v(3pt)
    #text(size: meta-size, fill: muted)[${contactLine}]
  ` : ''}
]]
#v(6pt)
#line(length: 100%, stroke: 0.6pt + accent)
#v(3pt)

${renderedSections}
`;
  }
}
