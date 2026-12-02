import { ResumeData, TemplateConfig } from '../models/resume.model';
import {
  ResumeTemplate,
  escapeTypst,
  formatEmail,
  formatUrl,
  formatBullets,
  formatResumeDate,
  formatResumeDateRange,
  formatEducationScore,
  getSectionHeading,
  getTypstMargin,
  getTypstFontSize
} from './template.interface';

/**
 * Escapes content for Typst quoted string literals ("...") without inserting invalid markup escapes.
 */
function escapeTypstQuoted(str: string | undefined): string {
  if (!str) return '';
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
}

/**
 * Nova Editorial Template (Modern Product Edition)
 * Sleek, modern single-column CV designed for ATS compatibility and high visual hierarchy.
 *
 * Design Signature:
 * - Editorial top accent bar with bold tight-tracked Name & Role and structured 3-column contact grid
 * - Soft-tinted Indigo pill section labels paired with subtle hairline dividers
 * - Modular experience blocks with left timeline rails and soft-tinted date pills
 * - Wrapping tag-chip skill matrix
 * - Full breakable: false protection per entry and atomic section
 */
export class NovaEditorialTemplate implements ResumeTemplate {
  readonly id = 'nova_editorial';
  readonly name = 'Nova Editorial';
  readonly defaultPrimaryColor = '#0f172a'; // Default Black / Obsidian Slate
  readonly metadata = {
    credit: 'Nova Editorial — Modern Product & Engineering CV Standard',
    description: 'Modern single-column CV with an editorial top-bar masthead, structured contact grid, pill section headers, timeline rails, and skill chips.',
    previewImg: 'templates/nova-editorial.webp',
    tags: ['Modern', 'ATS-Friendly', 'Product', 'Skill-Chips', 'Editorial']
  };

  render(d: ResumeData, config?: TemplateConfig, sectionOrder?: string[]): string {
    const b = d.basics || { name: '' };
    const hidden = d.hiddenSections || {};
    const primaryColor = config?.accentColor || config?.primaryColor || this.defaultPrimaryColor;

    // Build structured 3-column contact cells dynamically
    const contactCells: string[] = [];
    const locStr = b.location
      ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ')
      : '';

    const makeMetaCell = (label: string, valueMarkup: string) => `      [
        #par(leading: 0.45em)[
          #text(size: 7pt, weight: "bold", tracking: 0.8pt, fill: muted)[${escapeTypst(label)}] \\
          #text(size: 8.6pt, fill: ink)[${valueMarkup}]
        ]
      ]`;

    const seenUrls = new Set<string>();
    const normalizeUrlKey = (u: string) =>
      u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

    if (locStr) {
      contactCells.push(makeMetaCell('LOCATION', escapeTypst(locStr)));
    }
    if (b.phone?.trim()) {
      contactCells.push(makeMetaCell('PHONE', escapeTypst(b.phone.trim())));
    }
    if (b.email?.trim()) {
      contactCells.push(makeMetaCell('EMAIL', `#text(fill: accent)[${formatEmail(b.email.trim())}]`));
    }
    (b.profiles || []).forEach(p => {
      const linkUrl = p.url?.trim() || (p.username && p.network ? `https://${p.network.toLowerCase().replace(/\s+/g, '')}.com/${p.username.trim()}` : '');
      if (linkUrl) {
        const key = normalizeUrlKey(linkUrl);
        if (!seenUrls.has(key)) {
          seenUrls.add(key);
          const netLabel = (p.network || 'PROFILE').trim().toUpperCase();
          contactCells.push(makeMetaCell(netLabel, `#text(fill: accent)[${formatUrl(linkUrl)}]`));
        }
      }
    });
    if (b.url?.trim()) {
      const key = normalizeUrlKey(b.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        contactCells.push(makeMetaCell('WEBSITE', `#text(fill: accent)[${formatUrl(b.url.trim())}]`));
      }
    }

    while (contactCells.length > 0 && contactCells.length % 3 !== 0) {
      contactCells.push('      []');
    }

    const contactGridBlock = contactCells.length > 0 ? `
  #v(9pt)
  #block(
    width: 100%,
    stroke: (top: 0.6pt + border-subtle, bottom: 0.6pt + border-subtle),
    inset: (y: 7pt)
  )[
    #grid(
      columns: (1fr, 1fr, 1fr),
      column-gutter: 12pt,
      row-gutter: 9pt,
${contactCells.join(',\n')}
    )
  ]` : '';

    // 1. Work Experience
    const expItems = (d.work || []).map(exp => {
      const dateStr = formatResumeDateRange(exp.startDate, exp.endDate, '–');
      const loc = exp.location ? escapeTypst(exp.location) : '';
      const summaryStr = exp.summary?.trim()
        ? `\n#v(1.5pt)\n#text(style: "italic", fill: muted)[${escapeTypst(exp.summary)}]\n#v(1.5pt)`
        : '';
      const bulletsStr = (exp.highlights && exp.highlights.length > 0)
        ? `\n${formatBullets(exp.highlights)}`
        : '';

      const block = `#cv-item(
  title: "${escapeTypstQuoted(exp.position)}",
  organization: "${escapeTypstQuoted(exp.name)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  location: "${escapeTypstQuoted(loc)}"
)[${summaryStr}${bulletsStr}]`;

      return exp.id ? `#link("nav:entry:work:${exp.id}")[${block}]` : block;
    }).join('\n#v(7pt)\n\n');

    // 2. Projects
    const projItems = (d.projects || []).map(proj => {
      const dateStr = formatResumeDateRange(proj.startDate, proj.endDate, '–');
      const roleStr = proj.description || proj.summary || '';
      const techStr = (proj.keywords && proj.keywords.length > 0) ? proj.keywords.join(', ') : '';
      const orgDesc = [roleStr, techStr].filter(Boolean).join(' — ');
      const bulletsStr = (proj.highlights && proj.highlights.length > 0)
        ? `\n${formatBullets(proj.highlights)}`
        : '';

      const block = `#cv-item(
  title: "${escapeTypstQuoted(proj.name)}",
  organization: "${escapeTypstQuoted(orgDesc)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  url: "${proj.url ? escapeTypstQuoted(proj.url) : ''}"
)[${bulletsStr}]`;

      return proj.id ? `#link("nav:entry:projects:${proj.id}")[${block}]` : block;
    }).join('\n#v(7pt)\n\n');

    // 3. Technical Skills (Wrapping Pill Chips)
    const skillRows = (d.skills || []).map(s => {
      const catCell = s.name?.trim()
        ? `pad(top: 2.5pt)[#text(size: 8.5pt, weight: "bold", fill: ink)[${escapeTypst(s.name)}]]`
        : '[]';
      const chips = (s.keywords || [])
        .filter(k => k?.trim())
        .map(k => `#chip([${escapeTypst(k)}])`)
        .join(' ');
      return `    ${catCell},\n    [${chips || ' '}]`;
    }).join(',\n\n');

    const skillsContent = (d.skills && d.skills.length > 0) ? `
  #grid(
    columns: (auto, 1fr),
    column-gutter: 12pt,
    row-gutter: 7pt,
    align: (left + top, left + top),
${skillRows}
  )` : '';

    // 4. Education
    const eduItems = (d.education || []).map(edu => {
      const dateStr = formatResumeDateRange(edu.startDate, edu.endDate, '–');
      const degreeStr = [edu.studyType, edu.area].filter(Boolean).join(' in ');
      const gpaStr = formatEducationScore(edu.score);
      const degreeFull = `${degreeStr}${gpaStr ? ' ' + gpaStr : ''}`;
      const loc = (edu as any).location ? escapeTypst((edu as any).location) : '';
      const coursesStr = (edu.courses && edu.courses.length > 0)
        ? `\n- Relevant coursework: ${edu.courses.map(c => escapeTypst(c)).join(', ')}`
        : '';

      const block = `#cv-item(
  title: "${escapeTypstQuoted(degreeFull)}",
  organization: "${escapeTypstQuoted(edu.institution)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  location: "${escapeTypstQuoted(loc)}"
)[${coursesStr}]`;

      return edu.id ? `#link("nav:entry:education:${edu.id}")[${block}]` : block;
    }).join('\n#v(6pt)\n\n');

    // 5. Certifications
    const certRows = (d.certificates || []).map(cert => {
      const dateStr = formatResumeDate(cert.date);
      const issuer = cert.issuer ? ` #text(fill: muted)[— ${escapeTypst(cert.issuer)}]` : '';
      const titlePart = `[*${escapeTypst(cert.name)}*${issuer}]`;
      const linkedTitle = cert.id ? `[#link("nav:entry:certificates:${cert.id}")${titlePart}]` : titlePart;
      const dateCell = dateStr ? `[#chip([${escapeTypst(dateStr)}])]` : '[]';
      return `    ${linkedTitle},\n    ${dateCell}`;
    }).join(',\n');

    // 6. Honors & Awards
    const awardRows = (d.awards || []).map(award => {
      const dateStr = formatResumeDate(award.date);
      const awarder = award.awarder ? ` #text(fill: muted)[— ${escapeTypst(award.awarder)}]` : '';
      const summary = award.summary?.trim()
        ? ` \\\n      #text(size: 8.5pt, fill: body-ink)[${escapeTypst(award.summary)}]`
        : '';
      const titlePart = `[*${escapeTypst(award.title)}*${awarder}${summary}]`;
      const linkedTitle = award.id ? `[#link("nav:entry:awards:${award.id}")${titlePart}]` : titlePart;
      const dateCell = dateStr ? `[#chip([${escapeTypst(dateStr)}])]` : '[]';
      return `    ${linkedTitle},\n    ${dateCell}`;
    }).join(',\n');

    // 7. Languages
    const langItems = (d.languages || []).map(lang => {
      const pill = lang.fluency ? ` #h(4pt) #chip([${escapeTypst(lang.fluency)}])` : '';
      const inner = `*${escapeTypst(lang.language)}*${pill}`;
      const linked = lang.id ? `#link("nav:entry:languages:${lang.id}")[${inner}]` : inner;
      return `#box[${linked} #h(10pt)]`;
    }).join(' ');

    // 8. Interests
    const interestItems = (d.interests || []).map(item => {
      const kw = (item.keywords && item.keywords.length > 0)
        ? `: ${item.keywords.map(k => escapeTypst(k)).join(', ')}`
        : '';
      const line = `- *${escapeTypst(item.name)}*${kw}`;
      return item.id ? `#link("nav:entry:interests:${item.id}")[${line}]` : line;
    }).join('\n');

    // 9. Volunteer
    const volItems = (d.volunteer || []).map(vol => {
      const dateStr = formatResumeDateRange(vol.startDate, vol.endDate, '–');
      const bulletsStr = (vol.highlights && vol.highlights.length > 0)
        ? `\n${formatBullets(vol.highlights)}`
        : '';
      const summaryStr = vol.summary ? `\n- ${escapeTypst(vol.summary)}` : '';

      const block = `#cv-item(
  title: "${escapeTypstQuoted(vol.position)}",
  organization: "${escapeTypstQuoted(vol.organization)}",
  dates: "${escapeTypstQuoted(dateStr)}"
)[${summaryStr}${bulletsStr}]`;

      return vol.id ? `#link("nav:entry:volunteer:${vol.id}")[${block}]` : block;
    }).join('\n#v(6pt)\n\n');

    // 10. References
    const refItems = (d.references || []).map(ref => {
      const orgStr = ref.organization ? ` (${escapeTypst(ref.organization)})` : '';
      const relStr = ref.relationship ? ` — _${escapeTypst(ref.relationship)}_` : '';
      const quote = ref.reference?.trim()
        ? ` \\\n  #text(size: 8.6pt, style: "italic", fill: muted)["${escapeTypst(ref.reference.trim())}"]`
        : '';
      const item = `*${escapeTypst(ref.name)}*${orgStr}${relStr}${quote}`;
      return ref.id ? `#link("nav:entry:references:${ref.id}")[${item}]` : item;
    }).join('\n\n#v(5pt)\n\n');

    // Section assembly
    const sectionMap: Record<string, string> = {};

    if (!hidden['summary'] && b.summary?.trim()) {
      sectionMap['summary'] = `
#block(breakable: false)[
  #link("nav:section:summary")[#cv-section("${escapeTypstQuoted(getSectionHeading('summary', config))}")]
  #link("nav:section:summary")[${escapeTypst(b.summary)}]
]`;
    }

    if (!hidden['work'] && (d.work || []).length > 0) {
      const workBody = `#link("nav:section:work")[#cv-section("${escapeTypstQuoted(getSectionHeading('work', config))}")]
${expItems}`;
      sectionMap['work'] = (d.work || []).length <= 3
        ? `\n#block(breakable: false)[\n${workBody}\n]`
        : `\n${workBody}`;
    }

    if (!hidden['projects'] && (d.projects || []).length > 0) {
      sectionMap['projects'] = `
#block(breakable: false)[
  #link("nav:section:projects")[#cv-section("${escapeTypstQuoted(getSectionHeading('projects', config))}")]
${projItems}
]`;
    }

    if (!hidden['skills'] && (d.skills || []).length > 0) {
      sectionMap['skills'] = `
#block(breakable: false)[
  #link("nav:section:skills")[#cv-section("${escapeTypstQuoted(getSectionHeading('skills', config))}")]
  #link("nav:section:skills")[
${skillsContent}
  ]
]`;
    }

    if (!hidden['education'] && (d.education || []).length > 0) {
      sectionMap['education'] = `
#block(breakable: false)[
  #link("nav:section:education")[#cv-section("${escapeTypstQuoted(getSectionHeading('education', config))}")]
${eduItems}
]`;
    }

    if (!hidden['certificates'] && (d.certificates || []).length > 0) {
      sectionMap['certificates'] = `
#block(breakable: false)[
  #link("nav:section:certificates")[#cv-section("${escapeTypstQuoted(getSectionHeading('certificates', config))}")]
  #grid(
    columns: (1fr, auto),
    column-gutter: 10pt,
    row-gutter: 6pt,
    align: (left + horizon, right + horizon),
${certRows}
  )
]`;
    }

    if (!hidden['awards'] && (d.awards || []).length > 0) {
      sectionMap['awards'] = `
#block(breakable: false)[
  #link("nav:section:awards")[#cv-section("${escapeTypstQuoted(getSectionHeading('awards', config))}")]
  #grid(
    columns: (1fr, auto),
    column-gutter: 10pt,
    row-gutter: 8pt,
    align: (left + top, right + top),
${awardRows}
  )
]`;
    }

    if (!hidden['languages'] && (d.languages || []).length > 0) {
      sectionMap['languages'] = `
#block(breakable: false)[
  #link("nav:section:languages")[#cv-section("${escapeTypstQuoted(getSectionHeading('languages', config))}")]
  #link("nav:section:languages")[${langItems}]
]`;
    }

    if (!hidden['interests'] && (d.interests || []).length > 0) {
      sectionMap['interests'] = `
#block(breakable: false)[
  #link("nav:section:interests")[#cv-section("${escapeTypstQuoted(getSectionHeading('interests', config))}")]
${interestItems}
]`;
    }

    if (!hidden['volunteer'] && (d.volunteer || []).length > 0) {
      sectionMap['volunteer'] = `
#block(breakable: false)[
  #link("nav:section:volunteer")[#cv-section("${escapeTypstQuoted(getSectionHeading('volunteer', config))}")]
${volItems}
]`;
    }

    if (!hidden['references'] && (d.references || []).length > 0) {
      sectionMap['references'] = `
#block(breakable: false)[
  #link("nav:section:references")[#cv-section("${escapeTypstQuoted(getSectionHeading('references', config))}")]
  #link("nav:section:references")[
${refItems}
  ]
]`;
    }

    const defaultOrder = [
      'summary',
      'work',
      'projects',
      'skills',
      'education',
      'certificates',
      'awards',
      'languages',
      'interests',
      'volunteer',
      'references'
    ];

    const order = sectionOrder && sectionOrder.length > 0 ? sectionOrder : defaultOrder;
    const renderedSections = order
      .filter(sec => sectionMap[sec])
      .map(sec => sectionMap[sec])
      .join('\n');

    const margin = getTypstMargin(config);
    const paperSize = config?.paperSize === 'a4' ? 'a4' : 'us-letter';
    const fontSize = getTypstFontSize(9.2, config);

    return `// ==========================================
// Nova Editorial CV Template (Modern Product Edition)
// ==========================================

#let ink = rgb("#0f172a")
#let body-ink = rgb("#334155")
#let accent = rgb("${primaryColor}")
#let accent-dark = accent.darken(28%)
#let accent-soft = accent.lighten(90%)
#let accent-border = accent.lighten(72%)
#let surface = rgb("#f8fafc")
#let border-subtle = rgb("#e2e8f0")
#let muted = rgb("#64748b")

#set page(
  paper: "${paperSize}",
  margin: ${margin}
)

#set text(
  font: ("Roboto", "Libertinus Serif"),
  size: ${fontSize},
  fill: body-ink,
  hyphenate: false
)

#set par(justify: false, leading: 0.68em)
#set list(
  marker: text(fill: accent, size: 8.5pt)[•],
  spacing: 4.5pt,
  body-indent: 5pt,
  indent: 0.2em
)

// Modern Section Label: Soft-Tinted Pill + Tracked Caps + Hairline Divider
#let cv-section(title) = block(breakable: false, sticky: true)[
  #v(12pt)
  #grid(
    columns: (auto, 1fr),
    column-gutter: 8pt,
    align: (horizon, horizon),
    box(
      fill: accent-soft,
      stroke: 0.5pt + accent-border,
      radius: 3pt,
      inset: (x: 7pt, y: 3pt)
    )[#text(size: 8.2pt, weight: "bold", tracking: 0.9pt, fill: accent-dark)[#upper(title)]],
    line(length: 100%, stroke: 0.6pt + border-subtle)
  )
  #v(6pt)
]

// Modular Entry Block: Left Timeline Rail + Date Pill Badge
#let cv-item(
  title: "",
  organization: "",
  dates: "",
  location: "",
  url: "",
  body
) = block(
  breakable: false,
  width: 100%,
  stroke: (left: 1.5pt + border-subtle),
  inset: (left: 9pt, top: 1pt, bottom: 2pt)
)[
  #let titleNode = if url != "" {
    link(url)[#text(size: 10pt, weight: "bold", fill: ink)[#title]]
  } else {
    text(size: 10pt, weight: "bold", fill: ink)[#title]
  }

  #let orgNode = if organization != "" {
    text(size: 9pt, weight: "semibold", fill: accent)[#organization]
  } else { [] }

  #let datePill = if dates != "" {
    box(
      fill: accent-soft,
      radius: 3pt,
      inset: (x: 6pt, y: 2.2pt)
    )[#text(size: 7.8pt, weight: "semibold", fill: accent-dark)[#dates]]
  } else { [] }

  #grid(
    columns: (1fr, auto),
    column-gutter: 10pt,
    row-gutter: 4pt,
    align: (left + horizon, right + horizon),
    [#titleNode],
    [#datePill],
    [
      #orgNode
      #if organization != "" and location != "" [ #text(fill: muted)[ · ] ]
      #if location != "" [#text(size: 8.5pt, fill: muted)[#location]]
    ],
    []
  )
  #if body != [] [
    #v(4.5pt)
    #body
  ]
]

// Inline Skill & Date Chip Helper
#let chip(label) = box(
  fill: surface,
  stroke: 0.6pt + border-subtle,
  radius: 3pt,
  inset: (x: 5.5pt, y: 2.5pt)
)[#text(size: 8.1pt, weight: "medium", fill: ink)[#label]]

// 1. Header (Editorial Masthead + Structured Contact Grid)
#block(breakable: false, width: 100%)[
  #line(length: 100%, stroke: 2.2pt + accent)
  #v(10pt)
  #link("nav:section:basics")[
    #text(size: 25pt, weight: "bold", fill: ink, tracking: -0.5pt)[${escapeTypst(b.name)}]
    ${b.label?.trim() ? `\\
    #v(3pt)
    #text(size: 10.5pt, weight: "semibold", fill: accent, tracking: 0.2pt)[${escapeTypst(b.label.trim())}]` : ''}
  ]${contactGridBlock}
  #v(2pt)
]

${renderedSections}
`;
  }
}
