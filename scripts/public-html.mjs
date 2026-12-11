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

export const publicRoutes = ['/', '/terrains.html', '/carte.html', '/projet.html', '/contact.html'];

function intro(title, summary, links) {
  return `<section class="headline"><div class="wrap"><h1>${title}</h1><p>${summary}</p><div class="button-bar">${links.join(' · ')}</div></div></section>`;
}

function home() {
  return `<section class="dream-hero"><div class="dream-hero-copy">
    <span class="dream-kicker">DEAUVILLE · SHERBROOKE · ESTRIE</span>
    <h1>Vivre la nature.<br><em>À deux pas de la ville et du lac.</em></h1>
    <p>Imaginez construire votre maison dans un environnement boisé, près du lac Magog et des services de Sherbrooke. Un espace pour vivre à votre rythme, en famille.</p>
    <div class="button-bar"><a class="btn btn-gold" href="/client.html">Découvrir les terrains</a><a class="btn btn-glass" href="/contact.html?objet=visite">Demander une visite</a></div>
    <p class="dream-hero-note">Terrains à l’étude · Projet résidentiel en développement</p>
  </div><figure class="dream-hero-image"><img src="/assets/domaine-inspiration-maison.webp" width="512" height="520" alt="Inspiration architecturale : maison contemporaine entourée d’arbres" fetchpriority="high"><figcaption>Illustration d’inspiration générée par IA · Maison non construite</figcaption></figure></section>
  <section class="dream-section" id="style-de-vie"><div class="wrap"><h2>Plus d’espace. Plus de nature.</h2><p>Le domaine envisage des terrains résidentiels sans réseaux municipaux d’aqueduc et d’égout, sous réserve des validations nécessaires.</p></div></section>
  <section class="dream-section" id="le-domaine"><div class="wrap"><h2>Entre ville, forêt et lac Magog</h2><p>Explorez le périmètre cadastral indicatif du domaine, dans le secteur de la rue des Villas à Deauville. Aucun accès privé au lac ni vue sur l’eau n’est garanti.</p><p>${mapLink} · ${projectLink}</p></div></section>`;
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
  const loading = '<div class="loading">Chargement du domaine…</div>';
  if (!html.includes(loading)) throw new Error('Conteneur public introuvable dans ' + file);

  html = html
    .replace(loading, isHome ? home() : intro(...details))
    .replace(/<link rel="canonical" href="[^"]+">/, `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`)
    .replace('<div id="site-footer"></div>', `<div id="site-footer"><footer class="footer"><nav class="wrap" aria-label="Navigation du domaine">${[lotIndex, mapLink, projectLink, roadLink, contactLink].join(' · ')}</nav></footer></div>`)
    .replace('<noscript>JavaScript nécessaire pour afficher les fiches interactives.</noscript>', '');

  if (!isHome && file !== 'carte.html' && file !== 'projet.html') {
    html = html.replace(/<link[^>]+href="https:\/\/unpkg\.com\/leaflet@[^"]+"[^>]*>/g, '')
      .replace(/<script[^>]+src="https:\/\/unpkg\.com\/leaflet@[^"]+"[^>]*><\/script>/g, '');
  }
  if (isHome) {
    html = html.replace('</head>', `<script type="application/ld+json">${structuredData()}</script></head>`);
  }
  return html;
}
