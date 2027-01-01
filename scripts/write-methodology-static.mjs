import { writeFileSync } from 'node:fs';
import { methodologyPage } from '../src/content/methodologyPage.mjs';

const page = methodologyPage.en;

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function paragraphs(items = []) {
  return items.map((item) => `        <p>${escapeHtml(item)}</p>`).join('\n');
}

function list(items = [], ordered = false) {
  const tag = ordered ? 'ol' : 'ul';
  const body = items.map((item) => `            <li>${escapeHtml(item)}</li>`).join('\n');
  return `        <${tag}>\n${body}\n        </${tag}>`;
}

function links(items = []) {
  return items.map((link) => `        <p><a href="${escapeHtml(link.href)}">${escapeHtml(link.text)}</a></p>`).join('\n');
}

const toc = page.toc
  .map((item) => `            <li><a href="#${item.id}">${escapeHtml(item.label)}</a></li>`)
  .join('\n');

const sources = page.sources.en.map((source) => {
  const sourceLinks = source.links
    .map((link) => `                <li><a href="${escapeHtml(link.href)}">${escapeHtml(link.text)}</a></li>`)
    .join('\n');
  return `            <article class="source-card">
                <h3>${escapeHtml(source.label)}</h3>
                <p>${escapeHtml(source.detail)}</p>
                <ul>
${sourceLinks}
                </ul>
            </article>`;
}).join('\n');

const faq = page.faq
  .map((item) => `        <h3>${escapeHtml(item.q)}</h3>\n        <p>${escapeHtml(item.a)}</p>`)
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(page.documentTitle)}</title>
    <meta name="description" content="${escapeHtml(page.description)}">
    <link rel="icon" href="./img/fiscal-insights-logo.webp">
    <link rel="apple-touch-icon" href="./img/fiscal-insights-logo.webp">
    <meta property="og:title" content="${escapeHtml(page.documentTitle)}">
    <meta property="og:description" content="${escapeHtml(page.description)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="https://hj799web.github.io/Tax-calculator-website/how-it-works.html">
    <meta property="og:image" content="https://hj799web.github.io/Tax-calculator-website/img/fiscal-insights-logo.webp">
    <meta property="og:image:alt" content="Fiscal Insights Logo">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escapeHtml(page.documentTitle)}">
    <meta name="twitter:description" content="${escapeHtml(page.description)}">
    <meta name="twitter:image" content="https://hj799web.github.io/Tax-calculator-website/img/fiscal-insights-logo.webp">
    <link rel="preload" href="./fonts/inter-variable.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="./fonts/institutional-fonts.css">
    <link rel="stylesheet" href="css/styles.css">
    <style>
        body {
            font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            font-weight: 400;
            line-height: 1.6;
            color: #102331;
            max-width: 1000px;
            margin: 0 auto;
            padding: 20px;
            background-color: #F5F2EB;
        }
        h1, h2 {
            color: #102331;
            font-family: "Libre Baskerville", Georgia, "Times New Roman", serif;
            font-weight: 400;
            letter-spacing: -0.015em;
            line-height: 1.25;
        }
        h1 { font-size: 2.125rem; margin-bottom: 20px; }
        h2 {
            font-size: 1.75rem;
            margin-top: 30px;
            margin-bottom: 15px;
            border-bottom: 1px solid #E5E0D7;
            padding-bottom: 5px;
        }
        h3 {
            color: #102331;
            font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            font-size: 1.125rem;
            font-weight: 600;
            line-height: 1.4;
            margin-top: 25px;
        }
        p, li { margin-bottom: 15px; }
        ul, ol { padding-left: 25px; margin-bottom: 20px; }
        .toc, .section, .source-card {
            background-color: #FFFCF7;
            border: 1px solid #E5E0D7;
            border-radius: 4px;
        }
        .toc, .section { padding: 20px; margin-bottom: 30px; }
        .toc h2, .section h2 { margin-top: 0; }
        a { color: #102331; }
        a:focus, .back-link:focus { outline: 2px solid #102331; outline-offset: 2px; }
        .source-card { padding: 16px; margin: 16px 0; }
        .footer {
            margin-top: 50px;
            padding-top: 20px;
            border-top: 1px solid #E5E0D7;
        }
        .back-link {
            display: inline-block;
            margin-top: 20px;
            background-color: #102331;
            color: #F5F2EB;
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 4px;
            font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            font-weight: 600;
        }
        .back-link:hover { background-color: #1B3546; }
        @media (max-width: 768px) {
            body { padding: 15px; }
            h1 { font-size: 1.75rem; }
            h2 { font-size: 1.375rem; }
        }
    </style>
</head>
<body>
    <a href="#methodology-main">Skip to methodology</a>
    <header>
        <a href="./#/calculator" class="back-link">← Back to Calculator</a>
        <h1>${escapeHtml(page.title)}</h1>
    </header>

    <nav class="toc" aria-label="${escapeHtml(page.navLabel)}">
        <h2>${escapeHtml(page.tocTitle)}</h2>
        <ol>
${toc}
        </ol>
    </nav>

    <div id="methodology-main" class="section">
        <p>${escapeHtml(page.intro)}</p>
    </div>

    <div id="benefits-of-using-the-calculator"></div>
    <div id="technical-implementation"></div>

    <section id="${page.sections.years.id}" class="section">
        <h2>${escapeHtml(page.sections.years.title)}</h2>
${paragraphs(page.sections.years.paragraphs)}
    </section>

    <section id="${page.sections.tax.id}" class="section">
        <h2>${escapeHtml(page.sections.tax.title)}</h2>
${paragraphs(page.sections.tax.paragraphs)}
    </section>

    <section id="${page.sections.process.id}" class="section">
        <h2>${escapeHtml(page.sections.process.title)}</h2>
${paragraphs(page.sections.process.paragraphs)}
${list(page.sections.process.steps, true)}
        <p>${escapeHtml(page.sections.process.after)}</p>
    </section>

    <section id="${page.sections.income.id}" class="section">
        <h2>${escapeHtml(page.sections.income.title)}</h2>
${list(page.sections.income.items)}
    </section>

    <section id="${page.sections.quebec.id}" class="section">
        <h2>${escapeHtml(page.sections.quebec.title)}</h2>
${paragraphs(page.sections.quebec.paragraphs)}
${links(page.sections.quebec.links)}
    </section>

    <section id="${page.sections.simulator.id}" class="section">
        <h2>${escapeHtml(page.sections.simulator.title)}</h2>
${paragraphs(page.sections.simulator.paragraphs)}
    </section>

    <section id="${page.sections.debt.id}" class="section">
        <h2>${escapeHtml(page.sections.debt.title)}</h2>
${paragraphs(page.sections.debt.paragraphs)}
    </section>

    <section id="${page.sections.spending.id}" class="section">
        <h2>${escapeHtml(page.sections.spending.title)}</h2>
${paragraphs(page.sections.spending.paragraphs)}
    </section>

    <section id="${page.sections.limitations.id}" class="section">
        <h2>${escapeHtml(page.sections.limitations.title)}</h2>
${list(page.sections.limitations.items)}
    </section>

    <section id="${page.sections.sources.id}" class="section">
        <h2>${escapeHtml(page.sections.sources.title)}</h2>
${paragraphs(page.sections.sources.paragraphs)}
        <h3>${escapeHtml(page.sections.sources.scopeTitle)}</h3>
${list(page.sections.sources.scope)}
${sources}
    </section>

    <section id="${page.sections.revisions.id}" class="section">
        <h2>${escapeHtml(page.sections.revisions.title)}</h2>
${list(page.sections.revisions.items)}
    </section>

    <section id="faq" class="section">
        <h2>${escapeHtml(page.faqTitle)}</h2>
${faq}
    </section>

    <div class="footer">
        <p>${escapeHtml(page.updated)}</p>
        <p>${escapeHtml(page.contact)} <a href="mailto:fiscal-insights@outlook.com">fiscal-insights@outlook.com</a></p>
        <a href="./#/calculator" class="back-link">← Back to Calculator</a>
        <p><a href="./#/how-it-works">Open the bilingual Data &amp; Methodology page</a></p>
    </div>

    <script async data-id="101487719" src="//static.getclicky.com/js"></script>
</body>
</html>
`;

writeFileSync(new URL('../public/how-it-works.html', import.meta.url), html);
console.log('Wrote public/how-it-works.html');
