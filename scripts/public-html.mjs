const origin = 'https://domaine-des-villas-du-lac.netlify.app';
const lotIndex = '<a href="/terrains.html">Explorer les terrains</a>';
const mapLink = '<a href="/carte.html">Carte cadastrale</a>';
const projectLink = '<a href="/projet.html">Le projet</a>';
const roadLink = '<a href="/voirie.html">La rue</a>';
const contactLink = '<a href="/contact.html">Demander des renseignements</a>';

const pages = {
  'terrains.html': ['Les terrains du domaine à Deauville', 'Le catalogue présente 16 parcelles cadastrales à Sherbrooke. Les superficies sont indicatives. Les disponibilités, les accès et la constructibilité sont à confirmer.', [mapLink, projectLink, contactLink]],
  'carte.html': ['Carte cadastrale du domaine à Sherbrooke', 'Le plan montre les limites indicatives des parcelles et les deux emprises de rue. Les données cartographiques doivent être confirmées par un professionnel.', [lotIndex, roadLink]],
  'projet.html': ['Un projet résidentiel à Deauville, Sherbrooke', 'Le Domaine des villas du lac est un projet de développement foncier en Estrie. La validation du foncier, l’étude de la voirie et les autorisations précèdent la commercialisation.', [lotIndex, roadLink, contactLink]],
  'voirie.html': ['Le prolongement de la rue des Villas', 'Le projet étudie une rue en gravier à Deauville. Les relevés, le drainage, les servitudes et les autorisations restent à confirmer.', [projectLink, '<a href="/soumissions.html">Espace entrepreneurs</a>']],
  'recapitulatif.html': ['Le Domaine des villas du lac en chiffres', 'Le projet comprend 16 parcelles cadastrales résidentielles et deux emprises de rue. Le récapitulatif interactif présente les superficies graphiques et les statuts publiés.', [lotIndex, mapLink]],
  'contact.html': ['Contacter le Domaine des villas du lac', 'Transmettez à la Société des Villas vos questions sur les parcelles et le développement à Deauville, Sherbrooke. Le formulaire de demande utilise JavaScript.', [lotIndex, projectLink]],
};

export const publicRoutes = ['/', ...Object.keys(pages).map(file => '/' + file)];

function intro(title, summary, links) {
  return `<section class="headline"><div class="wrap"><h1>${title}</h1><p>${summary}</p><div class="button-bar">${links.join(' · ')}</div></div></section>`;
}

function home() {
  return `<section class="hero marketing-hero"><div class="wrap marketing-grid">
    <div class="marketing-copy"><span class="eyebrow light-eyebrow">DEAUVILLE · ESTRIE · QUÉBEC</span>
    <p class="marketing-brand">Domaine des villas du lac</p><h1>La nature comme adresse<em>.</em></h1>
    <p class="hero-lead">Imaginez votre projet résidentiel dans un environnement boisé. Explorez les parcelles du domaine et découvrez les prochaines étapes du développement à Sherbrooke.</p>
    <div class="button-bar"><a class="btn btn-gold" href="/terrains.html">Explorer les terrains</a><a class="btn btn-glass" href="/soumissions.html">Espace entrepreneurs</a></div>
    <p class="hero-minor"><span>Projet en développement</span><span>Conditions de constructibilité à valider</span></p></div>
    <div class="marketing-visual"><div class="marketing-visual-head"><strong>Explorez les parcelles</strong></div>
    <div class="hero-cadastral map-fallback"><div>${mapLink} · ${projectLink}</div></div></div>
  </div></section>`;
}

function structuredData() {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': origin + '/#site', url: origin + '/', name: 'Domaine des villas du lac', inLanguage: 'fr-CA', publisher: { '@id': origin + '/#societe' } },
      { '@type': 'Organization', '@id': origin + '/#societe', name: 'Société des Villas', url: origin + '/', logo: origin + '/assets/domaine-logo.webp' },
      { '@type': 'WebPage', '@id': origin + '/#accueil', url: origin + '/', name: 'Domaine des villas du lac à Deauville, Sherbrooke', isPartOf: { '@id': origin + '/#site' }, inLanguage: 'fr-CA', about: {
        '@type': 'Place', name: 'Domaine des villas du lac', address: { '@type': 'PostalAddress', addressLocality: 'Sherbrooke', addressRegion: 'Québec', addressCountry: 'CA' },
      } },
    ],
  }).replaceAll('<', '\\u003c');
}

export function renderPublicHtml(file, html) {
  const isHome = file === 'index.html';
  const details = pages[file];
  if (!isHome && !details) return html;
  const url = origin + (isHome ? '/' : '/' + file);
  const title = isHome ? 'Terrains à Deauville, Sherbrooke | Domaine des villas du lac' : null;
  const loading = '<div class="loading">Chargement du domaine…</div>';
  if (!html.includes(loading)) throw new Error('Conteneur public introuvable dans ' + file);

  html = html
    .replace(loading, isHome ? home() : intro(...details))
    .replace(/<link rel="canonical" href="[^"]+">/, `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`)
    .replace('<div id="site-footer"></div>', `<div id="site-footer"><footer class="footer"><nav class="wrap" aria-label="Navigation du domaine">${[lotIndex, mapLink, projectLink, roadLink, contactLink].join(' · ')}</nav></footer></div>`)
    .replace('<noscript>JavaScript nécessaire pour afficher les fiches interactives.</noscript>', '');

  if (file !== 'carte.html') {
    html = html.replace(/<link[^>]+href="https:\/\/unpkg\.com\/leaflet@[^"]+"[^>]*>/g, '')
      .replace(/<script[^>]+src="https:\/\/unpkg\.com\/leaflet@[^"]+"[^>]*><\/script>/g, '');
  }
  if (isHome) {
    html = html.replace(/<title>[^<]+<\/title>/, `<title>${title}</title>`)
      .replace(/<meta property="og:title" content="[^"]+">/, `<meta property="og:title" content="${title}">`)
      .replace('</head>', `<script type="application/ld+json">${structuredData()}</script></head>`);
  }
  return html;
}
