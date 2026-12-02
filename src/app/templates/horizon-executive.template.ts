import { ResumeData, TemplateConfig } from '../models/resume.model';
import {
  renderExtraSections,
  ResumeTemplate,
  escapeTypst,
  formatEmail,
  formatBullets,
  formatResumeDate,
  formatResumeDateRange,
  formatProfileLinks,
  formatEducationScore,
  getSectionHeading,
  getTypstMargin,
  getTypstFontSize
} from './template.interface';

/**
 * Horizon Executive Template
 * Modern, high-contrast single-column executive CV
 * 
 * Design Signature:
 * - Asymmetric contemporary masthead with 2-column contact grid
 * - Uppercase tracked section headings with hairline border rules
 * - Clean metadata hierarchy with prominent company/dates placement
 * - High readability and full ATS friendliness (zero column traps)
 */
export class HorizonExecutiveTemplate implements ResumeTemplate {
  readonly id = 'horizon_executive';
  readonly name = 'Horizon Executive';
  readonly defaultPrimaryColor = '#0f172a'; // Obsidian Slate
  readonly metadata = {
    credit: 'Modern Executive Standard — High-contrast single column CV',
    description: 'Modern, high-contrast executive CV with asymmetric contemporary masthead, subtle hairline rules, and ATS-optimized typography.',
    previewImg: 'templates/horizon.webp',
    tags: ['Executive', 'Modern', 'ATS-Friendly', 'Single-Column', 'Tech-Lead']
  };

  render(d: ResumeData, config?: TemplateConfig, sectionOrder?: string[]): string {
    const b = d.basics || { name: '' };
    const hidden = d.hiddenSections || {};
    const primaryColor = config?.accentColor || config?.primaryColor || this.defaultPrimaryColor;

    const locStr = b.location
      ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ')
      : '';

    const contactLines: string[] = [];
    const firstRow: string[] = [];
    if (locStr) firstRow.push(escapeTypst(locStr));
    if (b.phone) firstRow.push(escapeTypst(b.phone));
    if (firstRow.length > 0) {
      contactLines.push(firstRow.join(' #h(4pt) • #h(4pt) '));
    }

    if (b.email) {
      contactLines.push(`#text(fill: accent)[${formatEmail(b.email)}]`);
    }

    const profiles = formatProfileLinks(b.profiles, b.url);
    if (profiles.length > 0) {
      contactLines.push(profiles.map(p => `#text(fill: accent)[${p}]`).join(' #h(4pt) • #h(4pt) '));
    }

    const contactBlock = contactLines.join(' \\\n          #v(2.5pt)\n          ');

    // 1. Work Experience
    const expItems = (d.work || []).map(exp => {
      const dateStr = formatResumeDateRange(exp.startDate, exp.endDate, '–');
      const loc = exp.location ? escapeTypst(exp.location) : '';
      const summaryStr = exp.summary?.trim()
        ? `\n#v(2pt)\n#text(style: "italic", fill: muted)[${escapeTypst(exp.summary)}]\n#v(2pt)`
        : '';
      const bulletsStr = (exp.highlights && exp.highlights.length > 0)
        ? `\n${formatBullets(exp.highlights)}`
        : '';

      const block = `#block(breakable: false)[#cv-item(
  title: "${escapeTypst(exp.position)}",
  organization: "${escapeTypst(exp.name)}",
  dates: "${escapeTypst(dateStr)}",
  location: "${loc}"
)[${summaryStr}${bulletsStr}]]`;

      return exp.id ? `#link("nav:entry:work:${exp.id}")[${block}]` : block;
    }).join('\n\n');

    // 2. Education
    const eduItems = (d.education || []).map(edu => {
      const dateStr = formatResumeDateRange(edu.startDate, edu.endDate, '–');
      const degreeStr = [edu.studyType, edu.area].filter(Boolean).join(' in ');
      const gpaStr = formatEducationScore(edu.score);
      const degreeFull = `${degreeStr}${gpaStr ? ' ' + gpaStr : ''}`;
      const loc = (edu as any).location ? escapeTypst((edu as any).location) : '';
      const coursesStr = (edu.courses && edu.courses.length > 0)
        ? `\n- Relevant coursework: ${edu.courses.map(c => escapeTypst(c)).join(', ')}`
        : '';

      const block = `#block(breakable: false)[#cv-item(
  title: "${escapeTypst(degreeFull)}",
  organization: "${escapeTypst(edu.institution)}",
  dates: "${escapeTypst(dateStr)}",
  location: "${loc}"
)[${coursesStr}]]`;

      return edu.id ? `#link("nav:entry:education:${edu.id}")[${block}]` : block;
    }).join('\n\n');

    // 3. Projects
    const projItems = (d.projects || []).map(proj => {
      const dateStr = formatResumeDateRange(proj.startDate, proj.endDate, '–');
      const roleStr = proj.description || proj.summary || '';
      const techStr = (proj.keywords && proj.keywords.length > 0) ? proj.keywords.join(', ') : '';
      const orgDesc = [roleStr, techStr].filter(Boolean).join(' — ');
      const bulletsStr = (proj.highlights && proj.highlights.length > 0)
        ? `\n${formatBullets(proj.highlights)}`
        : '';

      const block = `#block(breakable: false)[#cv-item(
  title: "${escapeTypst(proj.name)}",
  organization: "${escapeTypst(orgDesc)}",
  dates: "${escapeTypst(dateStr)}",
  url: "${proj.url ? escapeTypst(proj.url) : ''}"
)[${bulletsStr}]]`;

      return proj.id ? `#link("nav:entry:projects:${proj.id}")[${block}]` : block;
    }).join('\n\n');

    // 4. Skills
    const skillRows = (d.skills || []).map(s => {
      const label = s.name ? `[*${escapeTypst(s.name)}:*]` : '[]';
      const items = (s.keywords || []).map(k => escapeTypst(k)).join(', ');
      return `    ${label}, [${items}]`;
    }).join(',\n');

    const skillsContent = (d.skills && d.skills.length > 0) ? `
#grid(
  columns: (auto, 1fr),
  column-gutter: 0.85em,
  row-gutter: 5pt,
${skillRows}
)
` : '';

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

      const block = `#block(breakable: false)[#cv-item(
  title: "${escapeTypst(vol.position)}",
  organization: "${escapeTypst(vol.organization)}",
  dates: "${escapeTypst(dateStr)}"
)[${summaryStr}${bulletsStr}]]`;

      return vol.id ? `#link("nav:entry:volunteer:${vol.id}")[${block}]` : block;
    }).join('\n\n');

    // 10. References
    const refItems = (d.references || []).map(ref => {
      const name = ref.name ? `*${escapeTypst(ref.name)}*` : '';
      const quote = ref.reference ? ` — "${escapeTypst(ref.reference)}"` : '';
      const line = `- ${name}${quote}`;
      return ref.id ? `#link("nav:entry:references:${ref.id}")[${line}]` : line;
    }).join('\n');

    // Section blocks builder
    const sectionMap: Record<string, string> = {};

    if (!hidden['summary'] && b.summary?.trim()) {
      sectionMap['summary'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('summary', config)}")
  #link("nav:section:summary")[${escapeTypst(b.summary)}]
]`;
    }

    if (!hidden['work'] && (d.work || []).length > 0) {
      const workBody = `#cv-section("${getSectionHeading('work', config)}")
#link("nav:section:work")[
${expItems}
]`;
      sectionMap['work'] = (d.work || []).length <= 3
        ? `\n#block(breakable: false)[\n${workBody}\n]`
        : `\n${workBody}`;
    }

    if (!hidden['projects'] && (d.projects || []).length > 0) {
      sectionMap['projects'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('projects', config)}")
  #link("nav:section:projects")[
${projItems}
  ]
]`;
    }

    if (!hidden['skills'] && (d.skills || []).length > 0) {
      sectionMap['skills'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('skills', config)}")
  #link("nav:section:skills")[
${skillsContent}
  ]
]`;
    }

    if (!hidden['education'] && (d.education || []).length > 0) {
      sectionMap['education'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('education', config)}")
  #link("nav:section:education")[
${eduItems}
  ]
]`;
    }

    if (!hidden['certificates'] && (d.certificates || []).length > 0) {
      sectionMap['certificates'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('certificates', config)}")
  #link("nav:section:certificates")[
${certItems}
  ]
]`;
    }

    if (!hidden['awards'] && (d.awards || []).length > 0) {
      sectionMap['awards'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('awards', config)}")
  #link("nav:section:awards")[
${awardItems}
  ]
]`;
    }

    if (!hidden['languages'] && (d.languages || []).length > 0) {
      sectionMap['languages'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('languages', config)}")
  #link("nav:section:languages")[
${langItems}
  ]
]`;
    }

    if (!hidden['interests'] && (d.interests || []).length > 0) {
      sectionMap['interests'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('interests', config)}")
  #link("nav:section:interests")[
${interestItems}
  ]
]`;
    }

    if (!hidden['volunteer'] && (d.volunteer || []).length > 0) {
      sectionMap['volunteer'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('volunteer', config)}")
  #link("nav:section:volunteer")[
${volItems}
  ]
]`;
    }

    if (!hidden['references'] && (d.references || []).length > 0) {
      sectionMap['references'] = `
#block(breakable: false)[
  #cv-section("${getSectionHeading('references', config)}")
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
    const fontSize = getTypstFontSize(9.5, config);

    return `// ==========================================
// Horizon Executive CV Template
// A modern, ATS-optimized single-column curriculum vitae
// ==========================================

#let primary = rgb("#0f172a")        // Deep Obsidian Slate
#let accent = rgb("${primaryColor}")  // Dynamic Accent
#let muted = rgb("#64748b")          // Cool Slate Gray
#let subtle-rule = rgb("#e2e8f0")    // Hairline Border Tint
#let text-ink = rgb("#1e293b")       // Charcoal Body Text

#set page(
  paper: "${paperSize}",
  margin: ${margin}
)

#set text(
  font: ("Liberation Sans", "DejaVu Sans", "Arial", "Roboto", "Segoe UI"),
  size: ${fontSize},
  fill: text-ink,
  hyphenate: false
)

#set par(justify: false, leading: 0.65em)
#set list(marker: ([•]), spacing: 5pt, body-indent: 4pt, indent: 0.4em)

// Modern Section Header: Clean Uppercase + Full-Width Hairline
#let cv-section(title) = block(breakable: false, sticky: true)[
  #v(11pt)
  #grid(
    columns: (auto, 1fr),
    column-gutter: 8pt,
    align: (horizon, horizon),
    text(size: 9.5pt, weight: "bold", tracking: 0.8pt, fill: accent)[#upper(title)],
    line(length: 100%, stroke: 0.75pt + subtle-rule)
  )
  #v(5pt)
]

// Professional Item Layout
#let cv-item(
  title: "",
  organization: "",
  dates: "",
  location: "",
  url: "",
  body
) = {
  let titleNode = if url != "" {
    link(url)[#text(weight: "bold", fill: primary)[#title]]
  } else {
    text(weight: "bold", fill: primary)[#title]
  }

  let orgNode = if organization != "" {
    text(weight: "semibold", fill: accent)[#organization]
  } else { [] }

  grid(
    columns: (1fr, auto),
    column-gutter: 1em,
    row-gutter: 4pt,
    align: (left + top, right + top),
    [#titleNode],
    if dates != "" { [#text(size: 8.5pt, weight: "medium", fill: muted)[#dates]] } else { [] },
    [#orgNode],
    if location != "" { [#text(size: 8.5pt, fill: muted)[#location]] } else { [] }
  )
  if body != [] {
    v(3.5pt)
    body
  }
  v(7pt)
}

// 1. Header (Left-Aligned Contemporary Masthead)
#block(breakable: false)[
  #grid(
    columns: (1fr, auto),
    column-gutter: 1.5em,
    align: (left + bottom, right + bottom),
    [
      #link("nav:section:basics")[
        #text(size: 22pt, weight: "bold", tracking: -0.3pt, fill: primary)[${escapeTypst(b.name)}] \
        ${b.label?.trim() ? `
        #v(3pt)
        #text(size: 10.5pt, weight: "medium", fill: accent)[${escapeTypst(b.label || '')}]
        ` : ''}
      ]
    ],
    [
      #align(right)[
        #text(size: 8.5pt, fill: muted)[
          ${contactBlock}
        ]
      ]
    ]
  )
  #v(6pt)
  #line(length: 100%, stroke: 1.2pt + accent)
]

${renderedSections}
`;
  }
}
