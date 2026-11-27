const GITHUB_USER = 'Thomas-Ncle';
const PORTFOLIO_REPO = 'Thomas-Ncle.github.io';
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&direction=desc&per_page=100&type=owner`;

const grid = document.querySelector('#repo-grid');
const status = document.querySelector('#repo-status');
const searchInput = document.querySelector('#repo-search');
const languageFilter = document.querySelector('#language-filter');
const refreshButton = document.querySelector('#refresh-repos');
const emptyState = document.querySelector('#empty-state');
const clearFilters = document.querySelector('#clear-filters');
let repositories = [];

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(dateString));
}

function renderRepository(repo) {
  const card = makeElement('article', 'repo-card');
  const top = makeElement('div', 'repo-card-top');
  const icon = makeElement('span', 'repo-icon', '{ }');
  icon.setAttribute('aria-hidden', 'true');
  top.append(icon, makeElement('span', 'repo-visibility', 'PUBLIC'));

  const title = makeElement('h3', 'repo-title');
  const nameLink = makeElement('a', '', repo.name.replaceAll('-', ' ').replaceAll('_', ' '));
  nameLink.href = repo.html_url;
  nameLink.target = '_blank';
  nameLink.rel = 'noreferrer';
  title.append(nameLink);

  const description = makeElement('p', 'repo-description', repo.description || 'Dépôt GitHub — détails à découvrir dans le code.');
  const meta = makeElement('div', 'repo-meta');
  if (repo.language) {
    const language = makeElement('span', 'repo-language');
    language.append(makeElement('i', 'language-dot'), document.createTextNode(repo.language));
    meta.append(language);
  }
  if (repo.stargazers_count > 0) meta.append(makeElement('span', 'repo-stat', `★ ${repo.stargazers_count}`));
  meta.append(makeElement('span', 'repo-updated', `MAJ ${formatDate(repo.updated_at)}`));

  const link = makeElement('a', 'repo-link', 'Explorer le dépôt');
  link.href = repo.html_url;
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.setAttribute('aria-label', `Explorer le dépôt ${repo.name} sur GitHub`);
  link.append(makeElement('span', '', '↗'));
  card.append(top, title, description, meta, link);
  return card;
}

function renderRepositories() {
  const query = searchInput.value.trim().toLocaleLowerCase('fr');
  const selectedLanguage = languageFilter.value;
  const visibleRepos = repositories.filter((repo) => {
    const content = `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLocaleLowerCase('fr');
    return content.includes(query) && (selectedLanguage === 'all' || repo.language === selectedLanguage);
  });

  grid.replaceChildren(...visibleRepos.map(renderRepository));
  emptyState.hidden = visibleRepos.length > 0;
  if (repositories.length) {
    status.textContent = `${visibleRepos.length} projet${visibleRepos.length > 1 ? 's' : ''} affiché${visibleRepos.length > 1 ? 's' : ''} · synchronisé avec GitHub`;
  }
}

function populateLanguages() {
  const languages = [...new Set(repositories.map((repo) => repo.language).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  languageFilter.replaceChildren(new Option('Tous', 'all'), ...languages.map((language) => new Option(language, language)));
}

async function loadRepositories() {
  refreshButton.disabled = true;
  refreshButton.classList.add('is-loading');
  status.textContent = 'Synchronisation avec GitHub…';
  try {
    const response = await fetch(API_URL, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!response.ok) {
      if (response.status === 403 || response.status === 429) throw new Error('Limite temporaire de l’API GitHub atteinte. Réessayez dans quelques minutes.');
      throw new Error(`GitHub a répondu avec le statut ${response.status}.`);
    }
    const data = await response.json();
    repositories = data
      .filter((repo) => !repo.fork && !repo.private && repo.name.toLowerCase() !== PORTFOLIO_REPO.toLowerCase())
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    populateLanguages();
    renderRepositories();
    if (!repositories.length) status.textContent = 'Aucun dépôt public à afficher pour le moment.';
  } catch (error) {
    status.textContent = error.message || 'Impossible de charger les projets. Vérifiez votre connexion puis réessayez.';
    if (!repositories.length) grid.replaceChildren();
  } finally {
    refreshButton.disabled = false;
    refreshButton.classList.remove('is-loading');
  }
}

searchInput.addEventListener('input', renderRepositories);
languageFilter.addEventListener('change', renderRepositories);
refreshButton.addEventListener('click', loadRepositories);
clearFilters.addEventListener('click', () => {
  searchInput.value = '';
  languageFilter.value = 'all';
  renderRepositories();
  searchInput.focus();
});
document.querySelector('#year').textContent = new Date().getFullYear();
loadRepositories();
