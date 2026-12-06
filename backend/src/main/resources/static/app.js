const list = document.querySelector('#analysis-list');
const count = document.querySelector('#analysis-count');
const docCount = document.querySelector('#document-count');
const form = document.querySelector('#upload-form');
const input = document.querySelector('#pdf-file');
const message = document.querySelector('#form-message');
const dialog = document.querySelector('#analysis-dialog');
const extractionPanel = document.createElement('section');
extractionPanel.className = 'extraction-panel';
extractionPanel.id = 'extraction-panel';
const highlightsPanel = document.createElement('section');
highlightsPanel.className = 'highlights-panel';
highlightsPanel.id = 'highlights-panel';
highlightsPanel.hidden = true;
const SUMMARY_LANGUAGE_KEY = 'finintelligence-summary-language';
const THEME_KEY = 'finintelligence-theme';
let summaryLanguage = localStorage.getItem(SUMMARY_LANGUAGE_KEY) === 'fr' ? 'fr' : 'en';
let darkMode = localStorage.getItem(THEME_KEY) === 'dark';
let activeMetrics = [];
let activeTopicHighlights = [];
let currentAnalysisId = null;
let currentAnalysis = null;
let uploadInProgress = false;
const translations = {
  en: {
    language:'Language', darkMode:'Dark mode', workspaceSummary:'Workspace summary', workspace:'Workspace', overview:'Overview', personalWorkspace:'Personal workspace', greeting:'Good morning.', intro:'Your company filings, organized in one place.', financialIntelligence:'FINANCIAL INTELLIGENCE',
    footerLabel:'LOCAL FINANCIAL WORKSPACE', retainedAnalyses:'RETAINED ANALYSES', recentCompleted:'Most recent completed records', documents:'DOCUMENTS', availableWorkspace:'Available in your workspace', analysisStatus:'ANALYSIS STATUS', sourceExtraction:'Source extraction', figuresLink:'Key figures link back to the PDF',
    newWork:'NEW WORK', uploadTitle:'Upload a document', uploadCopy:'Add a company filing to your workspace. PDF documents up to 50 MB are supported.', choosePdf:'Choose a PDF to upload', dropFile:'or drop a file here', pdfMax:'PDF · MAX 50 MB', uploadButton:'Upload document', saving:'Saving document…',
    yourWorkspace:'YOUR WORKSPACE', recentAnalyses:'Recent analyses', latestFive:'LATEST 5', loadingWorkspace:'Loading your workspace…', historyLocal:'History is stored on this device', refresh:'Refresh', analysisRecord:'ANALYSIS RECORD', currentStatus:'CURRENT STATUS', openSourcePdf:'Open source PDF', openRecord:'Open record', mvpFoundation:'MVP FOUNDATION', close:'Close',
    workspaceCaption:'WORKSPACE', localWorkspace:'Local workspace', privateDesign:'Private by design', selectAll:'Select all', selected:'selected', deleteSelected:'Delete selected', deleting:'Deleting…', record:'record', records:'records', deletePrompt:'Delete {items}? This action cannot be undone.', deleted:'deleted',
    noDocuments:'No documents yet', uploadFirst:'Upload a company PDF to create your first record.', unavailable:'Workspace unavailable', saved:'Saved to workspace', selectRecord:'Select record',
    added:'Added', loadingExtraction:'Loading extracted content…', documentContent:'DOCUMENT CONTENT', notExtracted:'This saved PDF has not been extracted yet.', extract:'Extract PDF text', extracting:'Extracting PDF…', extractionLocal:'Reads selectable text locally. Scanned pages without a text layer are flagged.', retryExtraction:'Try extraction again', viewSource:'View extracted source', extractedContent:'EXTRACTED DOCUMENT CONTENT', showingSource:'Showing the first {pages} pages and any pages or tables cited in the highlights.', pageText:'PAGE TEXT', noSelectableText:'{count} pages have no selectable text. Scanned pages need OCR before their contents can be analyzed.', tables:'TABLES', page:'Page', table:'Table', pages:'pages', tablesDetected:'tables', noTables:'Fast mode extracts searchable text and source excerpts. It does not rebuild tables.',
    keyFigures:'Key figures', summaryLanguage:'Summary language', financeHighlights:'FINANCIAL HIGHLIGHTS', financeHighlightsFr:'POINTS FINANCIERS', copiedValues:'Figures and excerpts copied from the source PDF.', copiedValuesFr:'Valeurs reprises des états financiers sources.', summaryTitle:'Basic financial summary', summaryTitleFr:'Résumé financier', summaryNote:'Generated locally from extracted text. Open each page reference to verify the source.', summaryNoteFr:'Résumé local fondé uniquement sur les chiffres extraits. Vérifiez les tableaux sources.', noKeyFigures:'No standard figures were recognized in a table. Review the sourced topic excerpts below.', noKeyFiguresFr:'Aucun chiffre clé reconnu. Consultez les tableaux extraits ci-dessous.',
    revenue:'Revenue', revenueFr:"Chiffre d'affaires", operatingResult:'Operating result', operatingResultFr:'Résultat opérationnel', netIncome:'Net income', netIncomeFr:'Résultat net', increased:'increased', decreased:'decreased', unchanged:'was unchanged', increasedFr:'a augmenté', decreasedFr:'a diminué', unchangedFr:'est resté stable', fromTo:'from {first} in {start} to {last} in {end}.', fromToFr:'de {first} en {start} à {last} en {end}.', source:'Source: page', sourceFr:'Source : page', tableFr:'tableau',
    localSummaryNote:'This local summary uses extracted figures and includes source references.', localSummaryNoteFr:'Ce résumé local est fondé sur les chiffres extraits et inclut les références aux sources.',
    uploadChoose:'Choose a PDF file first.', uploadPdfOnly:'Only PDF files are supported.', uploadSaved:'Document saved. Open its report to see topic highlights and source pages.',
    oneRecord:'record, source PDF, and any generated report', manyRecords:'{count} records, source PDFs, and any generated reports', deleteFailure:'Could not delete the selected records.', analysisMissing:'This record is no longer available.', loadFailure:'Could not load analyses.', noText:'No text detected on this page.',
    processingNotice:'Reading PDF text locally. This usually takes seconds for a text PDF. Scanned pages without selectable text will be flagged.', uploadProblemKicker:'UPLOAD STATUS', uploadProblemTitle:'Upload problem', uploadProblemNote:'Cleanup is limited to this incomplete upload; completed reports are not deleted. If the connection was lost, refresh the record list before retrying to check whether it finished.', closeDialog:'Close'
  },
  fr: {
    language:'Langue', darkMode:'Mode sombre', workspaceSummary:'Résumé de l’espace de travail', workspace:'Espace de travail', overview:'Vue d’ensemble', personalWorkspace:'Espace personnel', greeting:'Bonjour.', intro:'Les rapports de votre entreprise, réunis au même endroit.', financialIntelligence:'INFORMATION FINANCIÈRE',
    footerLabel:'ESPACE FINANCIER LOCAL', retainedAnalyses:'ANALYSES CONSERVÉES', recentCompleted:'Derniers dossiers terminés', documents:'DOCUMENTS', availableWorkspace:'Disponibles dans votre espace', analysisStatus:'ÉTAT DE L’ANALYSE', sourceExtraction:'Extraction des sources', figuresLink:'Les chiffres clés renvoient au PDF',
    newWork:'NOUVEAU DOCUMENT', uploadTitle:'Importer un document', uploadCopy:'Ajoutez un rapport d’entreprise à votre espace. Les PDF jusqu’à 50 Mo sont acceptés.', choosePdf:'Choisir un PDF à importer', dropFile:'ou déposer un fichier ici', pdfMax:'PDF · MAX. 50 MO', uploadButton:'Importer le document', saving:'Enregistrement…',
    yourWorkspace:'VOTRE ESPACE', recentAnalyses:'Analyses récentes', latestFive:'5 PLUS RÉCENTES', loadingWorkspace:'Chargement de votre espace…', historyLocal:'Historique stocké sur cet appareil', refresh:'Actualiser', analysisRecord:'DOSSIER D’ANALYSE', currentStatus:'ÉTAT ACTUEL', openSourcePdf:'Ouvrir le PDF source', openRecord:'Ouvrir le dossier', mvpFoundation:'VERSION MVP', close:'Fermer',
    workspaceCaption:'ESPACE DE TRAVAIL', localWorkspace:'Espace local', privateDesign:'Privé par conception', selectAll:'Tout sélectionner', selected:'sélectionné(s)', deleteSelected:'Supprimer la sélection', deleting:'Suppression…', record:'dossier', records:'dossiers', deletePrompt:'Supprimer {items} ? Cette action est irréversible.', deleted:'supprimé(s)',
    noDocuments:'Aucun document', uploadFirst:'Importez un PDF d’entreprise pour créer votre premier dossier.', unavailable:'Espace indisponible', saved:'Enregistré dans l’espace', selectRecord:'Sélectionner le dossier',
    added:'Ajouté le', loadingExtraction:'Chargement du contenu extrait…', documentContent:'CONTENU DU DOCUMENT', notExtracted:'Ce PDF enregistré n’a pas encore été extrait.', extract:'Extraire le texte du PDF', extracting:'Extraction du PDF…', extractionLocal:'Lecture locale du texte. Les pages scannees sans texte selectionnable sont signalees.', retryExtraction:'Réessayer l’extraction', viewSource:'Afficher les sources extraites', extractedContent:'CONTENU EXTRAIT DU DOCUMENT', showingSource:'Affichage des {pages} premières pages et des pages ou tableaux cités dans les points clés.', pageText:'TEXTE DES PAGES', noSelectableText:'{count} pages ne contiennent pas de texte selectionnable. Les pages scannees necessitent une OCR.', tables:'TABLEAUX', page:'Page', table:'Tableau', pages:'pages', tablesDetected:'tableaux', noTables:'Le mode rapide extrait le texte et les extraits sources, mais ne reconstruit pas les tableaux.',
    keyFigures:'Chiffres clés', summaryLanguage:'Langue du résumé', financeHighlights:'POINTS FINANCIERS', financeHighlightsFr:'POINTS FINANCIERS', copiedValues:'Chiffres et extraits repris du PDF source.', copiedValuesFr:'Valeurs reprises des états financiers sources.', summaryTitle:'Résumé financier de base', summaryTitleFr:'Résumé financier de base', summaryNote:'Resume local fonde sur le texte extrait. Consultez les pages sources citees.', summaryNoteFr:'Résumé local fondé uniquement sur les chiffres extraits. Vérifiez les tableaux sources.', noKeyFigures:'Aucun chiffre standard reconnu dans un tableau. Consultez les extraits sources ci-dessous.', noKeyFiguresFr:'Aucun chiffre clé reconnu. Consultez les tableaux extraits ci-dessous.',
    revenue:'Chiffre d’affaires', revenueFr:'Chiffre d’affaires', operatingResult:'Résultat opérationnel', operatingResultFr:'Résultat opérationnel', netIncome:'Résultat net', netIncomeFr:'Résultat net', increased:'a augmenté', decreased:'a diminué', unchanged:'est resté stable', increasedFr:'a augmenté', decreasedFr:'a diminué', unchangedFr:'est resté stable', fromTo:'de {first} en {start} à {last} en {end}.', fromToFr:'de {first} en {start} à {last} en {end}.', source:'Source : page', sourceFr:'Source : page', tableFr:'tableau',
    localSummaryNote:'Ce résumé local est fondé sur les chiffres extraits et inclut les références aux sources.', localSummaryNoteFr:'Ce résumé local est fondé sur les chiffres extraits et inclut les références aux sources.',
    uploadChoose:'Choisissez d’abord un fichier PDF.', uploadPdfOnly:'Seuls les fichiers PDF sont acceptés.', uploadSaved:'Document enregistre. Ouvrez le rapport pour consulter les points cles et les pages sources.',
    oneRecord:'dossier, PDF source et rapport généré', manyRecords:'{count} dossiers, PDF sources et rapports générés', deleteFailure:'Impossible de supprimer les dossiers sélectionnés.', analysisMissing:'Ce dossier n’est plus disponible.', loadFailure:'Impossible de charger les analyses.', noText:'Aucun texte détecté sur cette page.',
    processingNotice:'Lecture locale du texte PDF. Un PDF textuel prend normalement quelques secondes. Les pages scannees sans texte selectionnable seront signalees.', uploadProblemKicker:'ÉTAT DE L’IMPORT', uploadProblemTitle:'Problème lors de l’import', uploadProblemNote:'Le nettoyage concerne uniquement cet import incomplet ; les dossiers terminés ne sont pas supprimés. Si la connexion a été interrompue, actualisez la liste avant de réessayer pour vérifier si le traitement s’est terminé.', closeDialog:'Fermer'
  }
};
function t(key, values = {}) {
  let value = translations[summaryLanguage]?.[key] ?? translations.en[key] ?? key;
  return value.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}
function applyTranslations() {
  document.documentElement.lang = summaryLanguage;
  document.querySelector('#language-select').value = summaryLanguage;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(element => { element.setAttribute('aria-label', t(element.dataset.i18nAria)); });
  document.querySelector('#language-select').setAttribute('aria-label', t('language'));
  document.querySelector('#theme-toggle').setAttribute('aria-label', t('darkMode'));
  applyTheme();
  document.title = summaryLanguage === 'fr' ? 'FinIntelligence — Espace financier' : 'FinIntelligence — Financial workspace';
  renderBulkToolbar();
  if (currentAnalysis) renderDialog(currentAnalysis);
}
function applyTheme() {
  document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
  const toggle = document.querySelector('#theme-toggle');
  toggle.checked = darkMode;
  toggle.setAttribute('aria-checked', String(darkMode));
}
function renderBulkToolbar() {
  bulkToolbar.innerHTML = `<label class="select-all"><input type="checkbox" id="select-all"> ${t('selectAll')}</label><span class="selection-count" id="selection-count">0 ${t('selected')}</span><button class="delete-selected" id="delete-selected" type="button" disabled>${t('deleteSelected')}</button><span class="delete-feedback" id="delete-feedback" role="status" aria-live="polite"></span>`;
}

function showUploadProblem(details) {
  document.querySelector('#upload-error-kicker').textContent = t('uploadProblemKicker');
  document.querySelector('#upload-error-title').textContent = t('uploadProblemTitle');
  document.querySelector('#upload-error-message').textContent = details;
  document.querySelector('#upload-recovery-note').textContent = t('uploadProblemNote');
  document.querySelector('#upload-error-close').setAttribute('aria-label', t('closeDialog'));
  document.querySelector('#upload-error-dismiss').textContent = t('closeDialog');
  document.querySelector('#upload-error-dialog').showModal();
}

document.querySelector('#language-select').addEventListener('change', event => {
  summaryLanguage = event.target.value;
  localStorage.setItem(SUMMARY_LANGUAGE_KEY, summaryLanguage);
  applyTranslations();
  loadAnalyses();
  if (currentAnalysisId) loadExtraction(currentAnalysisId);
});
document.querySelector('#theme-toggle').addEventListener('change', event => {
  darkMode = event.target.checked;
  localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
  applyTheme();
});

window.addEventListener('beforeunload', event => {
  if (!uploadInProgress) return;
  event.preventDefault();
  event.returnValue = '';
});
dialog.querySelector('.dialog-note').before(highlightsPanel, extractionPanel);
const bulkToolbar = document.createElement('div');
bulkToolbar.className = 'bulk-toolbar';
bulkToolbar.hidden = true;
bulkToolbar.innerHTML = '<label class="select-all"><input type="checkbox" id="select-all"> Select all</label><span class="selection-count" id="selection-count">0 selected</span><button class="delete-selected" id="delete-selected" type="button" disabled>Delete selected</button><span class="delete-feedback" id="delete-feedback" role="status" aria-live="polite"></span>';
list.before(bulkToolbar);
bulkToolbar.addEventListener('change', event => {
  if (event.target.id !== 'select-all') return;
  list.querySelectorAll('.analysis-select').forEach(checkbox => { checkbox.checked = event.target.checked; });
  updateSelection();
});
bulkToolbar.addEventListener('click', event => {
  if (event.target.id === 'delete-selected') deleteAnalyses([...list.querySelectorAll('.analysis-select:checked')].map(checkbox => checkbox.value));
});

document.querySelectorAll('[data-nav-target]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const target = document.getElementById(link.dataset.navTarget);
    if (!target) return;
    document.querySelectorAll('[data-nav-target]').forEach(item => {
      const active = item === link;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    target.scrollIntoView({behavior: 'smooth', block: link.dataset.navTarget === 'recent' ? 'center' : 'start'});
    if (link.dataset.navTarget === 'recent') target.classList.add('section-highlight');
    window.setTimeout(() => target.classList.remove('section-highlight'), 1100);
  });
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
}

function formatDate(value) {
  return new Intl.DateTimeFormat(summaryLanguage === 'fr' ? 'fr-FR' : 'en-US', {dateStyle:'medium'}).format(new Date(value));
}

async function loadAnalyses() {
  list.innerHTML = `<div class="loading-state">${t('loadingWorkspace')}</div>`;
  try {
    const response = await fetch('/api/analyses/recent');
    if (!response.ok) throw new Error(t('loadFailure'));
    const analyses = await response.json();
    count.innerHTML = `${analyses.length}<small> / 5</small>`;
    docCount.textContent = analyses.length;
    if (!analyses.length) {
      bulkToolbar.hidden = true;
      list.innerHTML = `<div class="empty-state">${t('noDocuments')}<span>${t('uploadFirst')}</span></div>`;
      return;
    }
    bulkToolbar.hidden = false;
    bulkToolbar.querySelector('#select-all').checked = false;
    bulkToolbar.querySelector('#delete-feedback').textContent = '';
    list.innerHTML = analyses.map(item => `<div class="analysis-row" data-row-id="${item.id}">
      <input class="analysis-select" type="checkbox" value="${item.id}" aria-label="${escapeHtml(t('selectRecord'))} ${escapeHtml(item.title)}">
      <button class="analysis-open" type="button" data-open-id="${item.id}" aria-label="${escapeHtml(t('openRecord'))}: ${escapeHtml(item.title)}">
        <span class="file-icon">PDF</span><span class="analysis-info"><span class="analysis-title">${escapeHtml(item.title)}</span><span class="analysis-subtitle">${(item.fileSize / 1024 / 1024).toFixed(2)} MB · ${t('saved')}</span></span><span class="analysis-date">${formatDate(item.completedAt)}</span>
      </button>
      <button class="delete-record" type="button" data-delete-id="${item.id}" aria-label="${summaryLanguage === 'fr' ? 'Supprimer' : 'Delete'} ${escapeHtml(item.title)}" title="${summaryLanguage === 'fr' ? 'Supprimer ce dossier' : 'Delete this record'}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 6h12M8 6V4h4v2m3 0-.7 10H5.7L5 6m3 3v4m4-4v4"/></svg>
      </button>
    </div>`).join('');
    list.querySelectorAll('[data-open-id]').forEach(button => button.addEventListener('click', () => openAnalysis(button.dataset.openId)));
    list.querySelectorAll('[data-delete-id]').forEach(button => button.addEventListener('click', () => deleteAnalyses([button.dataset.deleteId])));
    list.querySelectorAll('.analysis-select').forEach(checkbox => checkbox.addEventListener('change', updateSelection));
    updateSelection();
  } catch (error) {
    list.innerHTML = `<div class="empty-state">${t('unavailable')}<span>${escapeHtml(error.message)}</span></div>`;
  }
}

function updateSelection() {
  const checkboxes = [...list.querySelectorAll('.analysis-select')];
  const selected = checkboxes.filter(checkbox => checkbox.checked);
  const all = bulkToolbar.querySelector('#select-all');
  bulkToolbar.querySelector('#selection-count').textContent = `${selected.length} ${t('selected')}`;
  bulkToolbar.querySelector('#delete-selected').disabled = selected.length === 0;
  all.checked = checkboxes.length > 0 && selected.length === checkboxes.length;
  all.indeterminate = selected.length > 0 && selected.length < checkboxes.length;
}

async function deleteAnalyses(ids) {
  if (!ids.length) return;
  const noun = ids.length === 1 ? t('oneRecord') : t('manyRecords', {count: ids.length});
  if (!window.confirm(t('deletePrompt', {items: noun}))) return;
  bulkToolbar.querySelector('#delete-selected').disabled = true;
  bulkToolbar.querySelector('#delete-feedback').textContent = t('deleting');
  try {
    const response = await fetch('/api/analyses', {
      method: 'DELETE',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ids})
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Could not delete the selected records.');
    await loadAnalyses();
    bulkToolbar.querySelector('#delete-feedback').textContent = `${result.deleted} ${summaryLanguage === 'fr' ? t('deleted') : `${result.deleted === 1 ? t('record') : t('records')} ${t('deleted')}`}`;
  } catch (error) {
    bulkToolbar.querySelector('#delete-feedback').textContent = error.message;
    updateSelection();
  }
}

async function openAnalysis(id) {
  try {
    const response = await fetch(`/api/analyses/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error(t('analysisMissing'));
    const item = await response.json();
    currentAnalysisId = id;
    currentAnalysis = item;
    renderDialog(item);
    document.querySelector('#document-link').href = `/api/analyses/${encodeURIComponent(id)}/document`;
    dialog.showModal();
    loadExtraction(id);
  } catch (error) { setMessage(error.message, false); }
}

function renderDialog(item) {
  document.querySelector('#dialog-title').textContent = item.title;
  document.querySelector('#dialog-meta').textContent = `${t('added')} ${formatDate(item.createdAt)} · ${(item.fileSize / 1024 / 1024).toFixed(2)} MB`;
  const legacyMatch = String(item.summary || '').match(/(\d+) pages? and (\d+) tables?/i);
  const fastMatch = String(item.summary || '').match(/PDF text extraction complete: (\d+) pages; (\d+) pages without selectable text/i);
  document.querySelector('#dialog-summary').textContent = legacyMatch
    ? (summaryLanguage === 'fr' ? `Extraction terminée : ${legacyMatch[1]} pages et ${legacyMatch[2]} tableaux détectés.` : `Extraction complete: ${legacyMatch[1]} pages and ${legacyMatch[2]} tables detected.`)
    : fastMatch
      ? (summaryLanguage === 'fr'
        ? `Texte extrait : ${fastMatch[1]} pages. ${fastMatch[2]} pages sans texte sélectionnable.`
        : `Text extracted: ${fastMatch[1]} pages. ${fastMatch[2]} pages have no selectable text.`)
      : item.summary;
  document.querySelector('.dialog-note').textContent = t('localSummaryNote');
}

async function loadExtraction(id) {
  extractionPanel.innerHTML = `<p class="extraction-loading">${t('loadingExtraction')}</p>`;
  highlightsPanel.hidden = true;
  try {
    const response = await fetch(`/api/analyses/${encodeURIComponent(id)}/extraction`);
    const extraction = await response.json();
    if (!response.ok) throw new Error(extraction.message || 'Could not load extracted content.');
    if (extraction.pageCount === 0 && extraction.tables.length === 0) {
      extractionPanel.innerHTML = `<div class="section-kicker">${t('documentContent')}</div><p class="extraction-loading">${t('notExtracted')}</p><button class="extract-now" id="extract-now" type="button">${t('extract')}</button><p class="extraction-footnote">${t('extractionLocal')}</p>`;
      extractionPanel.querySelector('#extract-now').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        button.textContent = t('extracting');
        try {
          const result = await fetch(`/api/analyses/${encodeURIComponent(id)}/extract`, {method: 'POST'});
          if (!result.ok) {
            const error = await result.json();
            throw new Error(error.message || 'Extraction failed.');
          }
          await loadExtraction(id);
        } catch (error) {
          button.disabled = false;
          button.textContent = t('retryExtraction');
          extractionPanel.querySelector('.extraction-loading').textContent = error.message;
        }
      });
      return;
    }
    const metrics = buildFinancialHighlights(extraction.tables, extraction.pages);
    const topics = (buildTopicHighlights(extraction.pages, extraction.tables, metrics) || [])
      .filter(topic => topic && Array.isArray(topic.references));
    const citedPageNumbers = new Set(topics.flatMap(topic => topic.references.map(ref => ref.pageNumber)));
    const shownPages = extraction.pages.filter((page, index) => index < 12 || citedPageNumbers.has(page.pageNumber));
    const metricTableNumbers = new Set([...metrics.map(metric => metric.tableNumber), ...topics.flatMap(topic => topic.references.map(ref => ref.tableNumber).filter(Boolean))]);
    const shownTables = extraction.tables.filter((table, index) => index < 8 || metricTableNumbers.has(table.tableNumber));
    highlightsPanel.hidden = false;
    activeMetrics = metrics;
    activeTopicHighlights = topics;
    renderHighlights(metrics, topics);

    const emptyPageCount = extraction.pages.filter(page => !String(page.text || '').trim()).length;
    const extractionWarning = emptyPageCount ? `<p class="extraction-footnote">${t('noSelectableText', {count: emptyPageCount})}</p>` : '';
    const pageMarkup = shownPages.map(page => `<details class="extracted-page" data-page-number="${page.pageNumber}"><summary>${t('page')} ${page.pageNumber}</summary><pre>${escapeHtml(repairMojibake(page.text || t('noText')))}</pre></details>`).join('');
    const tableMarkup = shownTables.map(table => {
      const rows = table.rows.map((row, index) => `<tr>${row.map(cell => index === 0 ? `<th>${escapeHtml(repairMojibake(cell))}</th>` : `<td>${escapeHtml(repairMojibake(cell))}</td>`).join('')}</tr>`).join('');
      return `<details class="extracted-table-wrap" data-table-number="${table.tableNumber}" data-page-number="${table.pageNumber}"><summary>${t('table')} ${table.tableNumber} · ${t('page').toLowerCase()} ${table.pageNumber}</summary><div class="table-scroll"><table class="extracted-table"><tbody>${rows}</tbody></table></div></details>`;
    }).join('');
    extractionPanel.innerHTML = `<details class="source-extraction"><summary><span>${t('viewSource')}</span><span>${extraction.pageCount} ${t('pages')} · ${extraction.tables.length} ${t('tablesDetected')}</span></summary><div class="source-extraction-body">${extractionWarning}<div class="extraction-heading"><div><div class="section-kicker">${t('extractedContent')}</div><p>${t('showingSource', {pages: shownPages.length})}</p></div><span class="evidence-badge">${summaryLanguage === 'fr' ? 'PAGES CITÉES' : 'PAGE REFERENCED'}</span></div>${pageMarkup ? `<div class="extraction-subheading">${t('pageText')}</div>${pageMarkup}` : ''}${tableMarkup ? `<div class="extraction-subheading">${t('tables')}</div>${tableMarkup}` : `<p class="extraction-footnote">${t('noTables')}</p>`}</div></details>`;
  } catch (error) {
    highlightsPanel.hidden = true;
    extractionPanel.innerHTML = `<p class="extraction-loading">${escapeHtml(error.message)}</p>`;
  }
}

function renderHighlights(metrics, topics = []) {
  const french = summaryLanguage === 'fr';
  const summary = metrics.length ? metrics.map(metric => escapeHtml(summarizeMetric(metric, french))).join(' ') : t('noKeyFigures');
  const topicCards = topics.map(item => `<article class="metric-card topic-card"><div class="metric-title">${french ? item.titleFr : item.title}</div><p>${escapeHtml(french ? item.summaryFr : item.summary)}</p>${item.calculated?.length ? `<ul class="ratio-list">${item.calculated.map(ratio => `<li><strong>${french ? ratio.labelFr : ratio.label}:</strong> ${escapeHtml(ratio.value)} <button class="metric-source" type="button" data-source-page="${ratio.pageNumber}">${t('page')} ${ratio.pageNumber}</button></li>`).join('')}</ul>` : ''}${item.details?.length ? `<ul class="evidence-snippets">${item.details.slice(0, 3).map((snippet, index) => `<li>${highlightEvidence(snippet)} <button class="metric-source" type="button" data-source-page="${item.references[index]?.pageNumber}">${t('page')} ${item.references[index]?.pageNumber}</button></li>`).join('')}</ul>` : !item.calculated?.length ? `<small class="topic-empty">${french ? 'Aucune mention fiable repérée dans le texte extrait.' : 'No clear mention found in the extracted text.'}</small>` : ''}</article>`).join('');
  highlightsPanel.innerHTML = `<div class="highlights-heading"><div><div class="section-kicker">${t('financeHighlights')}</div><h3>${t('keyFigures')}</h3><p>${t('copiedValues')}</p></div></div><section class="basic-summary"><div class="basic-summary-title">${t('summaryTitle')}</div><p>${summary}</p><small>${t('summaryNote')}</small></section>${metrics.length ? `<div class="metric-grid">${metrics.map(metric => `<article class="metric-card"><div class="metric-title">${french ? metric.titleFr : metric.title}</div><div class="metric-unit">${escapeHtml(metric.unit)}</div><div class="metric-values">${metric.values.map((value, index) => `<div><span>${metric.years?.[index] ?? 2022 + index}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div><button class="metric-source" type="button" data-source-page="${metric.pageNumber}">${t('source')} ${metric.pageNumber}</button></article>`).join('')}</div>` : ''}${topicCards ? `<div class="metric-grid topic-grid">${topicCards}</div>` : ''}`;
}
function highlightEvidence(value) {
  return escapeHtml(value).replace(/\b\d[\d.,]*(?:[ \u00a0]\d{3})*(?:\s?(?:%|millions?|milliards?|mad|dirhams?|dh|eur|usd))?/gi, '<mark>$&</mark>');
}
function summarizeMetric(metric, french) {
  const first = metric.values[0];
  const last = metric.values[metric.values.length - 1];
  const start = parseFinancialAmount(first);
  const end = parseFinancialAmount(last);
  const label = french ? metric.titleFr : metric.title;
  const unit = metric.unit === 'As reported' ? '' : ` ${metric.unit}`;
  const years = metric.years?.length === metric.values.length ? metric.years : inferYears('', metric.values.length);
  const startYear = years[0];
  const endYear = years[years.length - 1];
  let sentence;
  if (start == null || end == null) sentence = french ? `${label} : ${startYear}, ${first}${unit} ; ${endYear}, ${last}${unit}.` : `${label}: ${startYear}, ${first}${unit}; ${endYear}, ${last}${unit}.`;
  else {
    const direction = start === end ? t('unchanged') : end > start ? t('increased') : t('decreased');
    const values = {first: `${first}${unit}`, start: startYear, last: `${last}${unit}`, end: endYear};
    sentence = french ? `${label} ${direction}, ${t('fromTo', values)}` : `${label} ${direction} ${t('fromTo', values)}`;
  }
  return `${sentence} (${t('page')} ${metric.pageNumber}${metric.tableNumber ? `, ${t('table')} ${metric.tableNumber}` : ''})`;
}
function parseFinancialAmount(value) {
  let text = String(value || '').trim().replace(/[\s\u00a0]/g, '');
  const negative = /^\(.*\)$/.test(text) || text.startsWith('-');
  text = text.replace(/[()−-]/g, '').replace(/[^\d.,]/g, '');
  if (!/\d/.test(text)) return null;
  const separator = Math.max(text.lastIndexOf(','), text.lastIndexOf('.'));
  if (separator >= 0) text = `${text.slice(0, separator).replace(/[.,]/g, '') || '0'}.${text.slice(separator + 1).replace(/[.,]/g, '')}`;
  const amount = Number(text);
  return Number.isFinite(amount) ? (negative ? -amount : amount) : null;
}
highlightsPanel.addEventListener('click', event => {
  const button = event.target.closest('[data-source-table]');
  if (button) {
  const source = extractionPanel.querySelector('.source-extraction');
  if (!source) return;
  source.open = true;
  const table = extractionPanel.querySelector(`[data-table-number="${button.dataset.sourceTable}"]`);
  if (table) { table.open = true; table.scrollIntoView({behavior: 'smooth', block: 'center'}); }
  return;
  }
  const pageButton = event.target.closest('[data-source-page]');
  if (!pageButton) return;
  const source = extractionPanel.querySelector('.source-extraction');
  if (!source) return;
  source.open = true;
  const page = extractionPanel.querySelector(`[data-page-number="${pageButton.dataset.sourcePage}"]`);
  if (page) { page.open = true; page.scrollIntoView({behavior: 'smooth', block: 'center'}); }
});
function repairMojibake(value) {
  let text = String(value ?? '');
  const suspicious = candidate => (candidate.match(/[ÃÂâ]|[\u0080-\u009f]|\uFFFD/g) || []).length;
  for (let attempt = 0; attempt < 2 && suspicious(text) > 0; attempt++) {
    const bytes = [];
    for (const character of text) {
      const codePoint = character.codePointAt(0);
      if (codePoint > 255) return text;
      bytes.push(codePoint);
    }
    try {
      const repaired = new TextDecoder('utf-8', {fatal: true}).decode(new Uint8Array(bytes));
      if (suspicious(repaired) >= suspicious(text)) return text;
      text = repaired;
    } catch { return text; }
  }
  return text;
}

function normalizeMetricLabel(value) {
  return repairMojibake(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
}

function extractTableAmount(cell) {
  const text = String(cell || '').trim();
  const datedAmount = text.match(/31-\D*?(?:22|23|24)\s+(.+)$/i);
  if (datedAmount) return datedAmount[1].trim().replace(/[\u00a0\t]+/g, ' ');
  return /^-?\d[\d\s\u00a0]*(?:[,.]\d+)?$/.test(text) ? text.replace(/[\u00a0\t]+/g, ' ').trim() : null;
}

function buildFinancialHighlights(tables, pages = []) {
  const targets = [
    {title: 'Revenue', titleFr: "Chiffre d'affaires", pattern: /chiffre d.?affaires|revenue/},
      {title: 'Operating result', titleFr: 'R\u00e9sultat op\u00e9rationnel', pattern: /resultat operationnel|operating income|result of operational activities/},
    {title: 'Net income', titleFr: 'R\u00e9sultat net', pattern: /resultat net|net income/}
  ];
  return targets.flatMap(target => {
    for (const table of tables) {
      for (const row of table.rows) {
        const label = normalizeMetricLabel(row[0] || '');
        if (!target.pattern.test(label)) continue;
        const values = row.slice(1, 4).map(extractTableAmount).filter(value => value != null);
        if (values.length < 2) continue;
        const years = inferYears(table.rows[0]?.join(' ') || '', values.length);
        const unitCell = repairMojibake(table.rows[0]?.[0] || '');
        const unitMatch = unitCell.match(/millions\s+([A-Z]{3})/i);
        return [{
          title: target.title,
          titleFr: target.titleFr,
          unit: unitMatch ? `Millions ${unitMatch[1].toUpperCase()}` : 'As reported',
          pageNumber: table.pageNumber,
          tableNumber: table.tableNumber,
          values, years
        }];
      }
    }
    for (const page of pages) {
      const text = repairMojibake(page.text || '');
      if (!/consolidated income statement|income statement|compte de r[eé]sultat|compte de resultat/i.test(text)) continue;
      const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const headerIndex = lines.findIndex(line => extractYearHeader(line).length >= 2);
      if (headerIndex < 0) continue;
      const uniqueYears = extractYearHeader(lines[headerIndex]);
      if (uniqueYears.length < 2) continue;
      const labelPatterns = {
        Revenue: /^revenue\s+/i,
        'Operating result': /^(?:result of operational activities|operating income|operating result)\s+/i,
        'Net income': /^(?:net income\s*[-–]\s*group share|net income)\s+/i
      };
      let rowIndex = target.title === 'Net income'
        ? lines.findIndex((line, index) => index > headerIndex && /^net income\s*[-–]\s*group share\s+/i.test(line))
        : -1;
      if (rowIndex < 0) rowIndex = lines.findIndex((line, index) => index > headerIndex && labelPatterns[target.title].test(line));
      if (rowIndex < 0) continue;
      const row = lines[rowIndex];
      const labelMatch = row.match(labelPatterns[target.title]);
      let values = extractTextAmounts(row.slice(labelMatch[0].length));
      if (values.length !== uniqueYears.length || values.length < 2) continue;
      const chronological = uniqueYears.map((year, index) => ({year, value: values[index]})).sort((left, right) => left.year - right.year);
      values = chronological.map(item => item.value);
      const rowOffset = text.indexOf(row);
      const unitText = text.slice(Math.max(0, rowOffset - 240), rowOffset + row.length);
      const unitMatch = unitText.match(/millions\s+([A-Z]{3})/i);
      return [{
        title: target.title,
        titleFr: target.titleFr,
        unit: unitMatch ? `Millions ${unitMatch[1].toUpperCase()}` : 'As reported',
        pageNumber: page.pageNumber,
        tableNumber: null,
        values,
        years: chronological.map(item => item.year)
      }];
    }
    return [];
  });
}

function inferYears(text, count) {
  const found = [...String(text).matchAll(/\b(19|20)\d{2}\b/g)].map(match => Number(match[0]));
  return found.length >= count ? found.slice(0, count) : Array.from({length: count}, (_, index) => 2022 + index);
}

function extractYearHeader(text) {
  const dateYears = [...String(text).matchAll(/\b31[-/ ]?(?:dec|d[eé]c)[-. ]?((?:19|20)?\d{2})\b/gi)]
    .map(match => Number(match[1].length === 2 ? `${Number(match[1]) > 50 ? '19' : '20'}${match[1]}` : match[1]));
  if (dateYears.length >= 2) return [...new Set(dateYears)];
  return [...new Set([...String(text).matchAll(/\b(?:19|20)\d{2}\b/g)].map(match => Number(match[0])))];
}

function extractTextAmounts(text) {
  const amounts = [];
  const pattern = /(?<![\d.,])[-−]?(?:\d{1,3}(?:[\s\u00a0]\d{3})+|\d+)(?:[,.]\d+)?/g;
  for (const match of text.matchAll(pattern)) {
    const before = text[match.index - 1];
    const after = text[match.index + match[0].length];
    if (before === '(' && after === ')') continue;
    const value = match[0].trim();
    if (parseFinancialAmount(value) != null) amounts.push(value);
    if (amounts.length === 4) break;
  }
  return amounts;
}

function buildTopicHighlights(pages, tables, metrics) {
  const topics = [
    {key:'bond', title:'Bonds and loans', titleFr:'Obligations et emprunts', summary:'Bond or loan financing is mentioned in the source.', summaryFr:'Le financement obligataire ou par emprunt est mentionné dans la source.', pattern:/\b(bonds?|bond loan|bond(s)?|obligataire(s)?|debt|debts|dette(s)?|emprunt(s)?|borrowings?|loans?)\b/i},
    {key:'shares', title:'Stocks and shares', titleFr:'Actions', summary:'Shares or share capital are mentioned in the source.', summaryFr:'Les actions ou le capital social sont mentionnés dans la source.', pattern:/\b(shares?|share capital|stocks?|actions?|capital social)\b/i},
    {key:'ipo', title:'IPO', titleFr:'Introduction en bourse', summary:'An IPO or public offering is mentioned in the source.', summaryFr:'Une introduction en bourse ou une offre publique est mentionnée dans la source.', pattern:/\b(ipo|initial public offering|public offering|introduction en bourse|offre publique)\b/i},
    {key:'ma', title:'Mergers and acquisitions', titleFr:'Fusions et acquisitions', summary:'M&A activity is mentioned in the source; the cited passage identifies the transaction type when stated.', summaryFr:'Une opération de fusion-acquisition est mentionnée ; le passage cité précise le type lorsqu’il est indiqué.', pattern:/\b(merger|mergers|merging|fusion|fusions|acquisition|acquisitions|acquire|acquired|takeover|rachat|prise de contr(?:ôle|ole))\b/i},
    {key:'structure', title:'Financial structure: equity and debt', titleFr:'Structure financière : capitaux propres et dette', summary:'Equity or debt structure is shown in the source statements.', summaryFr:'La structure des capitaux propres ou de la dette figure dans les états sources.', pattern:/\b(equity|shareholders?['’]? equity|capitaux propres|total equity|financial debt|borrowings|total debt|dettes financières|emprunts)\b/i, tableOnly:true},
    {key:'ratios', title:'Financial ratios', titleFr:'Ratios financiers', summary:'Financial ratios stated or calculated from clearly labeled figures are shown below.', summaryFr:'Les ratios mentionnés ou calculés à partir de chiffres clairement libellés figurent ci-dessous.', pattern:/\b(ratio|marge nette|net margin|operating margin|gearing|debt.to.equity|current ratio|liquidity ratio)\b/i}
  ];
  topics.push(
    {key:'risk', title:'Risk analysis', titleFr:'Analyse des risques', summary:'Risk and uncertainty passages found in the report. This is not a forecast or investment recommendation.', summaryFr:'Passages sur les risques et incertitudes. Ce n\'est pas une prevision ni un conseil en investissement.', pattern:/\b(risks?|risk factors?|risque|risques|uncertaint(y|ies)|incertitude|incertitudes|exposure|exposition)\b/i},
    {key:'forecast', title:'Forecasting and outlook', titleFr:'Pr\u00e9visions et perspectives', summary:'Forecast, guidance, and outlook passages explicitly found in the report.', summaryFr:'Passages du rapport qui pr\u00e9sentent explicitement des pr\u00e9visions ou perspectives.', pattern:/\b(forecast|forecasts|forecasting|outlook|guidance|projection|projections|prevision|previsions|perspective|perspectives|objectifs?)\b/i},
    {key:'reporting', title:'Financial reporting', titleFr:'Informations financi\u00e8res', summary:'Key statement and performance passages found in the report.', summaryFr:'Principaux passages sur les \u00e9tats financiers et les performances.', pattern:/\b(revenue|revenues|sales|chiffre d.?affaires|resultat|income|benefice|profit|ebitda|ebita|cash flow|flux de tresorerie|dividend|dividende|investment|investissement)\b/i}
  );
  const results = topics.map(topic => {
    const matches = [];
    for (const page of pages || []) {
      const text = repairMojibake(page.text || '');
      const searchable = searchableTextWithOffsets(text);
      const match = searchable.value.match(topic.pattern);
      if (match) {
        const sourceMatchStart = searchable.offsets[match.index] ?? 0;
        const sourceMatchEnd = searchable.offsets[match.index + match[0].length] ?? text.length;
        const start = Math.max(0, sourceMatchStart - 100);
        const end = Math.min(text.length, sourceMatchEnd + 160);
        let snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
        if (topic.key === 'ma') {
          const kind = /\b(merger|mergers|merging|fusion|fusions)\b/i.test(match[0]) ? 'Merger' : /\b(acquisition|acquisitions|acquire|acquired|takeover|rachat)\b/i.test(match[0]) ? 'Acquisition' : null;
          if (kind) snippet = `${kind}: ${snippet}`;
        }
        matches.push({pageNumber: page.pageNumber, snippet});
      }
    }
    for (const table of tables || []) {
      const label = table.rows.map(row => repairMojibake(row[0] || '')).join(' ');
      if (topic.tableOnly && topic.pattern.test(label)) matches.push({pageNumber:table.pageNumber, tableNumber:table.tableNumber, snippet:label.slice(0, 220)});
    }
    const seenPages = new Set();
    const unique = matches.filter(match => {
      if (seenPages.has(match.pageNumber)) return false;
      seenPages.add(match.pageNumber);
      return true;
    }).slice(0, 8);
    return {...topic, references: unique, details: unique.map(item => item.snippet).filter(Boolean)};
  });
  const safeResults = results.filter(item => item && item.key);
  const ratioTopic = safeResults.find(item => item.key === 'ratios');
  const calculated = calculateSimpleRatios(tables, metrics);
  if (ratioTopic) ratioTopic.calculated = calculated;
  if (ratioTopic && calculated.length) {
    ratioTopic.summary = 'Calculated from extracted figures where labels and values were clear.';
    ratioTopic.summaryFr = 'Calculés à partir des chiffres extraits lorsque les libellés et les valeurs étaient clairs.';
  }
  return safeResults;
}

function searchableTextWithOffsets(text) {
  let value = '';
  const offsets = [];
  for (let index = 0; index < text.length;) {
    const character = String.fromCodePoint(text.codePointAt(index));
    const folded = character.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr').replace(/[’']/g, ' ');
    for (let offset = 0; offset < folded.length; offset++) offsets.push(index);
    value += folded;
    index += character.length;
  }
  return {value, offsets};
}

function calculateSimpleRatios(tables, metrics) {
  const findMetric = pattern => metrics.find(metric => pattern.test(normalizeMetricLabel(metric.title)));
  const revenue = findMetric(/revenue|chiffre d'affaires/);
  const netIncome = findMetric(/net income|resultat net/);
  const operating = findMetric(/operating result|resultat operationnel/);
  const ratios = [];
  for (const [numerator, label, labelFr] of [[netIncome,'Net margin','Marge nette'],[operating,'Operating margin','Marge opérationnelle']]) {
    if (!numerator || !revenue) continue;
    const numeratorValue = parseFinancialAmount(numerator.values[numerator.values.length - 1]);
    const denominatorValue = parseFinancialAmount(revenue.values[revenue.values.length - 1]);
    if (numeratorValue == null || denominatorValue == null || denominatorValue === 0) continue;
    const value = Number((numeratorValue / denominatorValue * 100).toFixed(1));
    if (Number.isFinite(value)) ratios.push({label,labelFr,value:`${value}%`,pageNumber:numerator.pageNumber});
  }
  const valuesByLabel = pattern => {
    for (const table of tables || []) for (const row of table.rows) {
      if (!pattern.test(normalizeMetricLabel(row[0] || ''))) continue;
      const value = extractTableAmount(row[1]);
      const parsed = parseFinancialAmount(value);
      if (parsed != null) return {value:parsed, pageNumber:table.pageNumber};
    }
    return null;
  };
  const equity = valuesByLabel(/^(total )?(shareholders )?equity$|capitaux propres/);
  const debt = valuesByLabel(/^(financial )?debt$|borrowings|dettes financieres|emprunts/);
  if (equity && debt && equity.value !== 0) ratios.push({label:'Debt-to-equity',labelFr:'Dette / capitaux propres',value:`${(debt.value / equity.value).toFixed(2)}×`,pageNumber:debt.pageNumber});
  return ratios;
}

function setMessage(text, success) {
  message.textContent = text;
  message.classList.toggle('success', success);
}

input.addEventListener('change', () => {
  document.querySelector('#file-name').textContent = input.files[0]?.name || '';
});

const dropzone = document.querySelector('.dropzone');
dropzone.addEventListener('dragover', event => { event.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', event => {
  event.preventDefault(); dropzone.classList.remove('dragover');
  const file = event.dataTransfer.files[0];
  if (file) { const transfer = new DataTransfer(); transfer.items.add(file); input.files = transfer.files; input.dispatchEvent(new Event('change')); }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const file = input.files[0];
  if (!file) { setMessage(t('uploadChoose'), false); return; }
  if (!file.name.toLowerCase().endsWith('.pdf')) { setMessage(t('uploadPdfOnly'), false); return; }
  const button = form.querySelector('button');
  uploadInProgress = true;
  button.disabled = true; button.querySelector('span:first-child').textContent = t('saving'); setMessage(t('processingNotice'), true);
  try {
    const data = new FormData(); data.append('file', file);
    const response = await fetch('/api/documents', {method:'POST', body:data});
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || result.detail || 'Upload failed.');
    setMessage(t('uploadSaved'), true);
    form.reset(); document.querySelector('#file-name').textContent = '';
    await loadAnalyses();
  } catch (error) {
    setMessage(error.message, false);
    showUploadProblem(error.message);
  }
  finally { uploadInProgress = false; button.disabled = false; button.querySelector('span:first-child').textContent = t('uploadButton'); }
});

document.querySelector('#refresh-button').addEventListener('click', loadAnalyses);
document.querySelector('#dialog-close').addEventListener('click', () => dialog.close());
document.querySelector('#upload-error-close').addEventListener('click', () => document.querySelector('#upload-error-dialog').close());
document.querySelector('#upload-error-dismiss').addEventListener('click', () => document.querySelector('#upload-error-dialog').close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
document.querySelector('#upload-error-dialog').addEventListener('click', event => { if (event.target === event.currentTarget) event.currentTarget.close(); });
dialog.addEventListener('close', () => { currentAnalysisId = null; currentAnalysis = null; });
document.querySelector('.dialog-close').setAttribute('aria-label', t('close'));
applyTranslations();
loadAnalyses();
