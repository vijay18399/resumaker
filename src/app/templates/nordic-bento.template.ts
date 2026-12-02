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
 * Nordic Bento Template (Bento Editorial Edition)
 * Modern modular bento-card CV with light contact card, tinted section bands, & crisp hierarchy.
 *
 * Design Signature:
 * - Clean open editorial masthead paired with a light slate contact Bento card
 * - Soft-slate section strips with vertical accent notches (no repetitive underlines)
 * - Modular bordered entry cards with monospace accent dates
 * - 2x2 Bento matrix for Skills & side-by-side Bento cards for Education
 * - Full breakable: false protection across sections
 */
export class NordicBentoTemplate implements ResumeTemplate {
  readonly id = 'nordic_bento';
  readonly name = 'Nordic Bento';
  readonly defaultPrimaryColor = '#0f172a'; // Default Black / Obsidian Slate
  readonly metadata = {
    credit: 'Nordic Bento — Modern Bento Editorial CV',
    description: 'Modern bento-grid executive CV with a crisp open masthead, slate contact card, tinted section bands, bordered entry cards, and 2x2 capability matrix.',
    previewImg: 'templates/nordic-bento.webp',
    tags: ['Bento', 'Modern', 'ATS-Friendly', 'Executive', 'Modular']
  };

  render(d: ResumeData, config?: TemplateConfig, sectionOrder?: string[]): string {
    const b = d.basics || { name: '' };
    const hidden = d.hiddenSections || {};
    const primaryColor = config?.accentColor || config?.primaryColor || this.defaultPrimaryColor;

    const locStr = b.location
      ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(', ')
      : '';

    // Deduplicated contact lines inside the right Bento card
    const contactRows: string[] = [];
    if (b.phone?.trim()) {
      contactRows.push(`*Tel:* #h(2pt) ${escapeTypst(b.phone.trim())}`);
    }
    if (b.email?.trim()) {
      contactRows.push(`*Mail:* #h(2pt) #text(fill: accent)[${formatEmail(b.email.trim())}]`);
    }

    const seenUrls = new Set<string>();
    const normalizeUrlKey = (u: string) =>
      u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

    (b.profiles || []).forEach(p => {
      const linkUrl = p.url?.trim() || (p.username && p.network ? `https://${p.network.toLowerCase().replace(/\s+/g, '')}.com/${p.username.trim()}` : '');
      if (linkUrl) {
        const key = normalizeUrlKey(linkUrl);
        if (!seenUrls.has(key)) {
          seenUrls.add(key);
          const rawNet = (p.network || 'Link').trim();
          const shortLabel = rawNet.toLowerCase() === 'linkedin' ? 'In' : rawNet.toLowerCase() === 'github' ? 'Git' : rawNet;
          contactRows.push(`*${escapeTypst(shortLabel)}:* #h(2pt) #text(fill: accent)[${formatUrl(linkUrl)}]`);
        }
      }
    });
    if (b.url?.trim()) {
      const key = normalizeUrlKey(b.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        contactRows.push(`*Web:* #h(2pt) #text(fill: accent)[${formatUrl(b.url.trim())}]`);
      }
    }

    const contactCardMarkup = contactRows.length > 0 ? `
    [
      #align(left)[
        #block(
          width: 100%,
          fill: surface,
          stroke: 0.6pt + border-color,
          radius: 4pt,
          inset: (x: 11pt, y: 9pt)
        )[
          #par(leading: 0.72em)[
            #text(size: 8.2pt, fill: body-ink)[
              ${contactRows.join(' \\\n              ')}
            ]
          ]
        ]
      ]
    ]` : '[]';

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

      const block = `#bento-item(
  title: "${escapeTypstQuoted(exp.position)}",
  organization: "${escapeTypstQuoted(exp.name)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  location: "${escapeTypstQuoted(loc)}"
)[${summaryStr}${bulletsStr}]`;

      return exp.id ? `#link("nav:entry:work:${exp.id}")[${block}]` : block;
    }).join('\n#v(5.5pt)\n\n');

    // 2. Projects
    const projItems = (d.projects || []).map(proj => {
      const dateStr = formatResumeDateRange(proj.startDate, proj.endDate, '–');
      const roleStr = proj.description || proj.summary || '';
      const techStr = (proj.keywords && proj.keywords.length > 0) ? proj.keywords.join(', ') : '';
      const orgDesc = [roleStr, techStr].filter(Boolean).join(' — ');
      const bulletsStr = (proj.highlights && proj.highlights.length > 0)
        ? `\n${formatBullets(proj.highlights)}`
        : '';

      const block = `#bento-item(
  title: "${escapeTypstQuoted(proj.name)}",
  organization: "${escapeTypstQuoted(orgDesc)}",
  dates: "${escapeTypstQuoted(dateStr)}",
  url: "${proj.url ? escapeTypstQuoted(proj.url) : ''}"
)[${bulletsStr}]`;

      return proj.id ? `#link("nav:entry:projects:${proj.id}")[${block}]` : block;
    }).join('\n#v(5.5pt)\n\n');

    // 3. Technical Skills (2-Column Bento Matrix)
    const skillCards = (d.skills || []).map(s => {
      const title = escapeTypstQuoted(s.name || 'Skills');
      const kws = (s.keywords || []).map(k => escapeTypst(k)).join(', ');
      const card = `#info-card("${title}")[\n      ${kws}\n    ]`;
      return s.id ? `    [#link("nav:entry:skills:${s.id}")[${card}]]` : `    [${card}]`;
    });

    const skillsGridCols = (d.skills || []).length === 1 ? '(1fr)' : '(1fr, 1fr)';
    const skillsGrid = (d.skills && d.skills.length > 0) ? `
  #grid(
    columns: ${skillsGridCols},
    column-gutter: 8pt,
    row-gutter: 8pt,
${skillCards.join(',\n')}
  )` : '';

    // 4. Education (2-Column Bento Grid when >= 2)
    const eduCards = (d.education || []).map(edu => {
      const dateStr = formatResumeDateRange(edu.startDate, edu.endDate, '–');
      const degreeStr = [edu.studyType, edu.area].filter(Boolean).join(' in ');
      const gpaStr = formatEducationScore(edu.score);
      const degreeFull = `${degreeStr}${gpaStr ? ' ' + gpaStr : ''}`;
      const loc = (edu as any).location ? escapeTypst((edu as any).location) : '';
      const coursesStr = (edu.courses && edu.courses.length > 0)
        ? `${edu.courses.map(c => escapeTypst(c)).join(', ')}`
        : '';

      const card = `#bento-item(
      title: "${escapeTypstQuoted(degreeFull)}",
      organization: "${escapeTypstQuoted(edu.institution)}",
      dates: "${escapeTypstQuoted(dateStr)}",
      location: "${escapeTypstQuoted(loc)}"
    )[${coursesStr}]`;

      return edu.id ? `    [#link("nav:entry:education:${edu.id}")[${card}]]` : `    [${card}]`;
    });

    const eduGridCols = (d.education || []).length >= 2 ? '(1fr, 1fr)' : '(1fr)';
    const eduGrid = (d.education && d.education.length > 0) ? `
  #grid(
    columns: ${eduGridCols},
    column-gutter: 8pt,
    row-gutter: 8pt,
${eduCards.join(',\n')}
  )` : '';

    // 5. Certifications
    const certCards = (d.certificates || []).map(cert => {
      const dateStr = formatResumeDate(cert.date);
      const issuer = [cert.issuer, dateStr].filter(Boolean).map(x => escapeTypst(x)).join(' · ');
      const card = `#info-card("${escapeTypstQuoted(cert.name)}")[\n      ${issuer}\n    ]`;
      return cert.id ? `    [#link("nav:entry:certificates:${cert.id}")[${card}]]` : `    [${card}]`;
    });

    const certGridCols = (d.certificates || []).length >= 2 ? '(1fr, 1fr)' : '(1fr)';
    const certGrid = (d.certificates && d.certificates.length > 0) ? `
  #grid(
    columns: ${certGridCols},
    column-gutter: 8pt,
    row-gutter: 8pt,
${certCards.join(',\n')}
  )` : '';

    // 6. Awards
    const awardCards = (d.awards || []).map(award => {
      const dateStr = formatResumeDate(award.date);
      const meta = [award.awarder, dateStr ? `(${dateStr})` : ''].filter(Boolean).map(x => escapeTypst(x)).join(' ');
      const bodyParts = [meta ? `*${meta}*` : '', award.summary ? escapeTypst(award.summary) : ''].filter(Boolean).join(' — ');
      const card = `#info-card("${escapeTypstQuoted(award.title)}")[\n      ${bodyParts}\n    ]`;
      return award.id ? `    [#link("nav:entry:awards:${award.id}")[${card}]]` : `    [${card}]`;
    });

    const awardGridCols = (d.awards || []).length >= 2 ? '(1fr, 1fr)' : '(1fr)';
    const awardGrid = (d.awards && d.awards.length > 0) ? `
  #grid(
    columns: ${awardGridCols},
    column-gutter: 8pt,
    row-gutter: 8pt,
${awardCards.join(',\n')}
  )` : '';

    // 7. Languages
    const langItems = (d.languages || []).map(lang => {
      const fluency = lang.fluency ? ` (${escapeTypst(lang.fluency)})` : '';
      const inner = `*${escapeTypst(lang.language)}*${fluency}`;
      const linked = lang.id ? `#link("nav:entry:languages:${lang.id}")[${inner}]` : inner;
      return `#box[${linked} #h(12pt)]`;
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

      const block = `#bento-item(
  title: "${escapeTypstQuoted(vol.position)}",
  organization: "${escapeTypstQuoted(vol.organization)}",
  dates: "${escapeTypstQuoted(dateStr)}"
)[${summaryStr}${bulletsStr}]`;

      return vol.id ? `#link("nav:entry:volunteer:${vol.id}")[${block}]` : block;
    }).join('\n#v(5.5pt)\n\n');

    // 10. References
    const refItems = (d.references || []).map(ref => {
      const orgStr = ref.organization ? ` (${escapeTypst(ref.organization)})` : '';
      const relStr = ref.relationship ? ` — _${escapeTypst(ref.relationship)}_` : '';
      const quote = ref.reference?.trim()
        ? ` \\\n      #text(size: 8.6pt, style: "italic", fill: muted)["${escapeTypst(ref.reference.trim())}"]`
        : '';
      const item = `*${escapeTypst(ref.name)}*${orgStr}${relStr}${quote}`;
      return ref.id ? `#link("nav:entry:references:${ref.id}")[${item}]` : item;
    }).join('\n\n#v(5pt)\n\n');

    // Section Map (every section protected with breakable: false!)
    const sectionMap: Record<string, string> = {};

    if (!hidden['summary'] && b.summary?.trim()) {
      sectionMap['summary'] = `
#block(breakable: false)[
  #link("nav:section:summary")[#bento-section("${escapeTypstQuoted(getSectionHeading('summary', config))}")]
  #block(
    width: 100%,
    fill: surface,
    stroke: 0.6pt + border-color,
    radius: 4pt,
    inset: (x: 11pt, y: 8pt)
  )[
    #link("nav:section:summary")[${escapeTypst(b.summary)}]
  ]
]`;
    }

    if (!hidden['work'] && (d.work || []).length > 0) {
      const workBody = `#link("nav:section:work")[#bento-section("${escapeTypstQuoted(getSectionHeading('work', config))}")]
${expItems}`;
      sectionMap['work'] = (d.work || []).length <= 3
        ? `\n#block(breakable: false)[\n${workBody}\n]`
        : `\n${workBody}`;
    }

    if (!hidden['projects'] && (d.projects || []).length > 0) {
      sectionMap['projects'] = `
#block(breakable: false)[
  #link("nav:section:projects")[#bento-section("${escapeTypstQuoted(getSectionHeading('projects', config))}")]
${projItems}
]`;
    }

    if (!hidden['skills'] && (d.skills || []).length > 0) {
      sectionMap['skills'] = `
#block(breakable: false)[
  #link("nav:section:skills")[#bento-section("${escapeTypstQuoted(getSectionHeading('skills', config))}")]
  #link("nav:section:skills")[
${skillsGrid}
  ]
]`;
    }

    if (!hidden['education'] && (d.education || []).length > 0) {
      sectionMap['education'] = `
#block(breakable: false)[
  #link("nav:section:education")[#bento-section("${escapeTypstQuoted(getSectionHeading('education', config))}")]
${eduGrid}
]`;
    }

    if (!hidden['certificates'] && (d.certificates || []).length > 0) {
      sectionMap['certificates'] = `
#block(breakable: false)[
  #link("nav:section:certificates")[#bento-section("${escapeTypstQuoted(getSectionHeading('certificates', config))}")]
${certGrid}
]`;
    }

    if (!hidden['awards'] && (d.awards || []).length > 0) {
      sectionMap['awards'] = `
#block(breakable: false)[
  #link("nav:section:awards")[#bento-section("${escapeTypstQuoted(getSectionHeading('awards', config))}")]
${awardGrid}
]`;
    }

    if (!hidden['languages'] && (d.languages || []).length > 0) {
      sectionMap['languages'] = `
#block(breakable: false)[
  #link("nav:section:languages")[#bento-section("${escapeTypstQuoted(getSectionHeading('languages', config))}")]
  #block(
    width: 100%,
    fill: surface,
    stroke: 0.6pt + border-color,
    radius: 4pt,
    inset: (x: 10pt, y: 7pt)
  )[
    #link("nav:section:languages")[${langItems}]
  ]
]`;
    }

    if (!hidden['interests'] && (d.interests || []).length > 0) {
      sectionMap['interests'] = `
#block(breakable: false)[
  #link("nav:section:interests")[#bento-section("${escapeTypstQuoted(getSectionHeading('interests', config))}")]
  #block(
    width: 100%,
    fill: surface,
    stroke: 0.6pt + border-color,
    radius: 4pt,
    inset: (x: 10pt, y: 7pt)
  )[
    #link("nav:section:interests")[
${interestItems}
    ]
  ]
]`;
    }

    if (!hidden['volunteer'] && (d.volunteer || []).length > 0) {
      sectionMap['volunteer'] = `
#block(breakable: false)[
  #link("nav:section:volunteer")[#bento-section("${escapeTypstQuoted(getSectionHeading('volunteer', config))}")]
${volItems}
]`;
    }

    if (!hidden['references'] && (d.references || []).length > 0) {
      sectionMap['references'] = `
#block(breakable: false)[
  #link("nav:section:references")[#bento-section("${escapeTypstQuoted(getSectionHeading('references', config))}")]
  #block(
    width: 100%,
    fill: surface,
    stroke: 0.6pt + border-color,
    radius: 4pt,
    inset: (x: 10pt, y: 7pt)
  )[
    #link("nav:section:references")[
${refItems}
    ]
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
// Nordic Bento CV Template (Bento Editorial Edition)
// ==========================================

#let ink = rgb("#111827")
#let body-ink = rgb("#334155")
#let accent = rgb("${primaryColor}")
#let surface = rgb("#f8fafc")
#let band-fill = rgb("#f1f5f9")
#let border-color = rgb("#e2e8f0")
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

#set par(justify: false, leading: 0.62em)
#set list(
  marker: text(fill: accent, size: 8.5pt)[•],
  spacing: 4pt,
  body-indent: 5pt,
  indent: 0.15em
)

// Section Header Band: Soft Tinted Strip + Vertical Accent Notch
#let bento-section(title) = block(breakable: false, sticky: true, width: 100%)[
  #v(10pt)
  #block(
    width: 100%,
    fill: band-fill,
    radius: 4pt,
    inset: (x: 9pt, y: 5pt)
  )[
    #grid(
      columns: (auto, 1fr),
      column-gutter: 7pt,
      align: (horizon, horizon),
      box(width: 2.5pt, height: 9.5pt, fill: accent, radius: 1pt),
      text(size: 9.2pt, weight: "bold", tracking: 0.9pt, fill: ink)[#upper(title)]
    )
  ]
  #v(5pt)
]

// Modular Bordered Entry Card
#let bento-item(
  title: "",
  organization: "",
  dates: "",
  location: "",
  url: "",
  body
) = block(
  breakable: false,
  width: 100%,
  fill: rgb("#ffffff"),
  stroke: 0.6pt + border-color,
  radius: 4pt,
  inset: (x: 10.5pt, y: 8pt)
)[
  #let titleNode = if url != "" {
    text(fill: accent)[#link(url)[#text(size: 9.8pt, weight: "bold", fill: ink)[#title]]]
  } else {
    text(size: 9.8pt, weight: "bold", fill: ink)[#title]
  }

  #let orgNode = if organization != "" {
    text(size: 8.9pt, weight: "semibold", fill: accent)[#organization]
  } else { [] }

  #grid(
    columns: (1fr, auto),
    column-gutter: 10pt,
    row-gutter: 3.5pt,
    align: (left + top, right + top),
    [#titleNode],
    if dates != "" {
      [#text(font: "DejaVu Sans Mono", size: 7.5pt, weight: "bold", fill: accent)[#dates]]
    } else { [] },
    [
      #orgNode
      #if organization != "" and location != "" [ #text(fill: muted)[ · ] ]
      #if location != "" [#text(size: 8.4pt, fill: muted)[#location]]
    ],
    []
  )
  #if body != [] [
    #v(4pt)
    #body
  ]
]

// Soft Bento Surface Card
#let info-card(title, body) = block(
  breakable: false,
  width: 100%,
  fill: surface,
  stroke: 0.6pt + border-color,
  radius: 4pt,
  inset: (x: 9.5pt, y: 8pt)
)[
  #text(size: 8.6pt, weight: "bold", fill: accent)[#title] \
  #v(2.5pt)
  #body
]

// 1. Header (Open Typography Identity + Contact Bento Card)
#block(breakable: false, width: 100%)[
  #grid(
    columns: (1.45fr, 1fr),
    column-gutter: 14pt,
    align: (left + horizon, right + horizon),
    [
      #link("nav:section:basics")[
        #text(size: 24pt, weight: "bold", fill: ink, tracking: -0.5pt)[${escapeTypst(b.name)}]
        ${b.label?.trim() ? `\\
        #v(3pt)
        #text(size: 10.2pt, weight: "semibold", fill: accent)[${escapeTypst(b.label.trim())}]` : ''}
        ${locStr ? `\\
        #v(4pt)
        #text(size: 8.4pt, fill: muted)[${escapeTypst(locStr)}]` : ''}
      ]
    ],
${contactCardMarkup}
  )
]

${renderedSections}
`;
  }
}
