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

function escapeTypstQuoted(str: string | undefined): string {
  if (!str) return '';
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
}

/**
 * Vanguard Swiss Template
 * Modern architectural two-column-rail single-flow CV.
 *
 * Design Signature:
 * - Crisp emerald monogram badge paired with asymmetric header & contact stack
 * - Swiss left-rail section labels (3.3cm) with short accent notches aligned beside content
 * - Monospace dates (DejaVu Sans Mono) for clean horizontal scannability
 * - Section-level breakable: false protection across sections
 */
export class VanguardSwissTemplate implements ResumeTemplate {
  readonly id = 'vanguard_swiss';
  readonly name = 'Vanguard Swiss';
  readonly defaultPrimaryColor = '#0f172a'; // Default Black / Obsidian Slate
  readonly metadata = {
    credit: 'Vanguard Swiss — Architectural Left-Rail Grid CV',
    description: 'Architectural Swiss grid layout featuring a bold monogram badge, left-rail tracked section titles, monospace dates, and crisp ATS structure.',
    previewImg: 'templates/vanguard.webp',
    tags: ['Swiss', 'Architectural', 'ATS-Friendly', 'Monogram', 'Clean']
  };

  render(d: ResumeData, config?: TemplateConfig, sectionOrder?: string[]): string {
    const b = d.basics || { name: '' };
    const hidden = d.hiddenSections || {};
    const primaryColor = config?.accentColor || config?.primaryColor || this.defaultPrimaryColor;

    // Monogram initials from full name
    const initials = (b.name || 'CV')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('') || 'CV';

    const locStr = b.location
      ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ')
      : '';

    // Deduplicated contact stack on right
    const topContact: string[] = [];
    if (locStr) topContact.push(escapeTypst(locStr));
    if (b.phone?.trim()) topContact.push(escapeTypst(b.phone.trim()));

    const contactLines: string[] = [];
    if (topContact.length > 0) {
      contactLines.push(topContact.join(' #h(4pt) • #h(4pt) '));
    }
    if (b.email?.trim()) {
      contactLines.push(`#text(fill: accent)[${formatEmail(b.email.trim())}]`);
    }

    const seenUrls = new Set<string>();
    const normalizeUrlKey = (u: string) =>
      u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

    const linkItems: string[] = [];
    (b.profiles || []).forEach(p => {
      const linkUrl = p.url?.trim() || (p.username && p.network ? `https://${p.network.toLowerCase().replace(/\s+/g, '')}.com/${p.username.trim()}` : '');
      if (linkUrl) {
        const key = normalizeUrlKey(linkUrl);
        if (!seenUrls.has(key)) {
          seenUrls.add(key);
          linkItems.push(`#text(fill: accent)[${formatUrl(linkUrl)}]`);
        }
      }
    });
    if (b.url?.trim()) {
      const key = normalizeUrlKey(b.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        linkItems.push(`#text(fill: accent)[${formatUrl(b.url.trim())}]`);
      }
    }
    if (linkItems.length > 0) {
      // Group profile links 2 per line max so right column doesn't overflow
      for (let i = 0; i < linkItems.length; i += 2) {
        contactLines.push(linkItems.slice(i, i + 2).join(' #h(4pt) • #h(4pt) '));
      }
    }

    const contactStack = contactLines.join(' \\\n          #v(2.5pt)\n          ');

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

      const block = `#block(breakable: false)[#swiss-item(
  title: "${escapeTypstQuoted(exp.position)}",
  organization: "${escapeTypstQuoted(exp.name)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  location: "${escapeTypstQuoted(loc)}"
)[${summaryStr}${bulletsStr}]]`;

      return exp.id ? `#link("nav:entry:work:${exp.id}")[${block}]` : block;
    }).join('\n#v(8pt)\n\n');

    // 2. Projects
    const projItems = (d.projects || []).map(proj => {
      const dateStr = formatResumeDateRange(proj.startDate, proj.endDate, '–');
      const roleStr = proj.description || proj.summary || '';
      const techStr = (proj.keywords && proj.keywords.length > 0) ? proj.keywords.join(', ') : '';
      const orgDesc = [roleStr, techStr].filter(Boolean).join(' — ');
      const bulletsStr = (proj.highlights && proj.highlights.length > 0)
        ? `\n${formatBullets(proj.highlights)}`
        : '';

      const block = `#block(breakable: false)[#swiss-item(
  title: "${escapeTypstQuoted(proj.name)}",
  organization: "${escapeTypstQuoted(orgDesc)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  url: "${proj.url ? escapeTypstQuoted(proj.url) : ''}"
)[${bulletsStr}]]`;

      return proj.id ? `#link("nav:entry:projects:${proj.id}")[${block}]` : block;
    }).join('\n#v(7pt)\n\n');

    // 3. Technical Skills
    const skillRows = (d.skills || []).map(s => {
      const label = s.name?.trim() ? `[*${escapeTypst(s.name)}:*]` : '[]';
      const items = (s.keywords || []).map(k => escapeTypst(k)).join(', ');
      return `    ${label}, [${items}]`;
    }).join(',\n');

    const skillsContent = (d.skills && d.skills.length > 0) ? `#grid(
  columns: (auto, 1fr),
  column-gutter: 10pt,
  row-gutter: 5pt,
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

      const block = `#block(breakable: false)[#swiss-item(
  title: "${escapeTypstQuoted(degreeFull)}",
  organization: "${escapeTypstQuoted(edu.institution)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  location: "${escapeTypstQuoted(loc)}"
)[${coursesStr}]]`;

      return edu.id ? `#link("nav:entry:education:${edu.id}")[${block}]` : block;
    }).join('\n#v(6pt)\n\n');

    // 5. Certifications
    const certItems = (d.certificates || []).map(cert => {
      const dateStr = formatResumeDate(cert.date);
      const parts: string[] = [];
      if (cert.issuer) parts.push(escapeTypst(cert.issuer));
      if (dateStr) parts.push(`(${dateStr})`);
      const issuerPart = parts.length > 0 ? ` — ${parts.join(' ')}` : '';
      const line = `- *${escapeTypst(cert.name)}*${issuerPart}`;
      return cert.id ? `#link("nav:entry:certificates:${cert.id}")[${line}]` : line;
    }).join('\n');

    // 6. Awards
    const awardItems = (d.awards || []).map(award => {
      const dateStr = formatResumeDate(award.date);
      const meta = [award.awarder, dateStr ? `(${dateStr})` : ''].filter(Boolean).join(' ');
      const desc = award.summary ? `: ${escapeTypst(award.summary)}` : '';
      const line = `- *${escapeTypst(award.title)}*${meta ? ` — ${escapeTypst(meta)}` : ''}${desc}`;
      return award.id ? `#link("nav:entry:awards:${award.id}")[${line}]` : line;
    }).join('\n');

    // 7. Languages
    const langItems = (d.languages || []).map(lang => {
      const fluency = lang.fluency ? ` ${escapeTypst(lang.fluency)}` : '';
      const line = `- *${escapeTypst(lang.language)}:*${fluency}`;
      return lang.id ? `#link("nav:entry:languages:${lang.id}")[${line}]` : line;
    }).join('\n');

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

      const block = `#block(breakable: false)[#swiss-item(
  title: "${escapeTypstQuoted(vol.position)}",
  organization: "${escapeTypstQuoted(vol.organization)}",
  dates: "${escapeTypstQuoted(dateStr)}"
)[${summaryStr}${bulletsStr}]]`;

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

    // Section builder (unbreakable per section except work > 3 items)
    const sectionMap: Record<string, string> = {};
    const sectionLabel = (id: string) =>
      `#link("nav:section:${id}")[${escapeTypst(getSectionHeading(id, config))}]`;

    if (!hidden['summary'] && b.summary?.trim()) {
      sectionMap['summary'] = `
#swiss-section([${sectionLabel('summary')}])[
  #link("nav:section:summary")[${escapeTypst(b.summary)}]
]`;
    }

    if (!hidden['work'] && (d.work || []).length > 0) {
      const isBreakable = (d.work || []).length > 3;
      sectionMap['work'] = `
#swiss-section([${sectionLabel('work')}], breakable: ${isBreakable})[
${expItems}
]`;
    }

    if (!hidden['projects'] && (d.projects || []).length > 0) {
      sectionMap['projects'] = `
#swiss-section([${sectionLabel('projects')}])[
${projItems}
]`;
    }

    if (!hidden['skills'] && (d.skills || []).length > 0) {
      sectionMap['skills'] = `
#swiss-section([${sectionLabel('skills')}])[
  #link("nav:section:skills")[
${skillsContent}
  ]
]`;
    }

    if (!hidden['education'] && (d.education || []).length > 0) {
      sectionMap['education'] = `
#swiss-section([${sectionLabel('education')}])[
${eduItems}
]`;
    }

    if (!hidden['certificates'] && (d.certificates || []).length > 0) {
      sectionMap['certificates'] = `
#swiss-section([${sectionLabel('certificates')}])[
${certItems}
]`;
    }

    if (!hidden['awards'] && (d.awards || []).length > 0) {
      sectionMap['awards'] = `
#swiss-section([${sectionLabel('awards')}])[
${awardItems}
]`;
    }

    if (!hidden['languages'] && (d.languages || []).length > 0) {
      sectionMap['languages'] = `
#swiss-section([${sectionLabel('languages')}])[
${langItems}
]`;
    }

    if (!hidden['interests'] && (d.interests || []).length > 0) {
      sectionMap['interests'] = `
#swiss-section([${sectionLabel('interests')}])[
${interestItems}
]`;
    }

    if (!hidden['volunteer'] && (d.volunteer || []).length > 0) {
      sectionMap['volunteer'] = `
#swiss-section([${sectionLabel('volunteer')}])[
${volItems}
]`;
    }

    if (!hidden['references'] && (d.references || []).length > 0) {
      sectionMap['references'] = `
#swiss-section([${sectionLabel('references')}])[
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
    const fontSize = getTypstFontSize(9.3, config);

    return `// ==========================================
// Vanguard Swiss CV Template
// ==========================================

#let ink = rgb("#111827")
#let body-ink = rgb("#374151")
#let accent = rgb("${primaryColor}")
#let muted = rgb("#6b7280")
#let rule-color = rgb("#d1d5db")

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

#set par(justify: false, leading: 0.64em)
#set list(
  marker: text(fill: accent, size: 8.5pt)[•],
  spacing: 4.5pt,
  body-indent: 5pt,
  indent: 0.2em
)

// Swiss Architectural Section Row (unbreakable by default)
#let swiss-section(title, breakable: false, body) = block(breakable: breakable, width: 100%)[
  #v(11pt)
  #grid(
    columns: (3.3cm, 1fr),
    column-gutter: 14pt,
    align: (left + top, left + top),
    [
      #pad(top: 1pt)[
        #text(size: 8.4pt, weight: "bold", tracking: 0.9pt, fill: ink)[#upper(title)] \
        #v(3pt)
        #line(length: 22pt, stroke: 1.5pt + accent)
      ]
    ],
    [
      #body
    ]
  )
]

// Entry Row with Monospace Dates
#let swiss-item(
  title: "",
  organization: "",
  dates: "",
  location: "",
  url: "",
  body
) = {
  let titleNode = if url != "" {
    text(fill: accent)[#link(url)[#text(size: 9.8pt, weight: "bold", fill: ink)[#title]]]
  } else {
    text(size: 9.8pt, weight: "bold", fill: ink)[#title]
  }

  let orgNode = if organization != "" {
    text(size: 9pt, weight: "semibold", fill: accent)[#organization]
  } else { [] }

  grid(
    columns: (1fr, auto),
    column-gutter: 10pt,
    row-gutter: 4pt,
    align: (left + top, right + top),
    [#titleNode],
    if dates != "" {
      [#text(font: "DejaVu Sans Mono", size: 7.6pt, fill: muted)[#dates]]
    } else { [] },
    [
      #orgNode
      #if organization != "" and location != "" [ #text(fill: muted)[ · ] ]
      #if location != "" [#text(size: 8.5pt, fill: muted)[#location]]
    ],
    []
  )
  if body != [] {
    v(3.5pt)
    body
  }
}

// 1. Header (Monogram Badge + Split Contact Stack)
#block(breakable: false, width: 100%)[
  #grid(
    columns: (auto, 1fr, auto),
    column-gutter: 12pt,
    align: (horizon, horizon, horizon),
    [
      #link("nav:section:basics")[
        #box(
          width: 34pt,
          height: 34pt,
          fill: accent,
          radius: 4pt
        )[
          #align(center + horizon)[
            #text(size: 13pt, weight: "bold", fill: rgb("#ffffff"), tracking: 0.5pt)[${escapeTypst(initials)}]
          ]
        ]
      ]
    ],
    [
      #link("nav:section:basics")[
        #text(size: 22pt, weight: "bold", fill: ink, tracking: -0.4pt)[${escapeTypst(b.name)}]
        ${b.label?.trim() ? `\\
        #v(2.5pt)
        #text(size: 10.2pt, weight: "medium", fill: accent)[${escapeTypst(b.label.trim())}]` : ''}
      ]
    ],
    [
      #align(right)[
        #text(size: 8.4pt, fill: body-ink)[
          ${contactStack}
        ]
      ]
    ]
  )
  #v(9pt)
  #line(length: 100%, stroke: 0.8pt + rule-color)
]

${renderedSections}
`;
  }
}
