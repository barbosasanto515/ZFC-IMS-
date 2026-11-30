'use strict';

const originalRender = window.render;
const originalEdit = window.edit;
const originalGo = window.go;
let selectedChampionshipRace = '';
let pendingProcessId = '';
let tier2Page = 'overview';
let tier2DocumentQuery = '';
let processFormDraft = [];
let processFormDraftId = '';
let processFormState = null;
let createProcessFormAfterSave = false;
let selectedQuickLayout = '';
let processWorkspaceTab = 'overview';
let activeCaseFileId = '';

if (!states.includes('Zurückgegeben')) states.splice(states.indexOf('Genehmigt'), 0, 'Zurückgegeben');

const quickLayouts = [
  { id: 'official-letter', name: 'Offizielles Anschreiben', description: 'Briefkopf, Adressfeld, Betreff und formelle Grussformel.', kind: 'letter', accent: '#18365d', fields: [{ name: 'subject', label: 'Betreff', placeholder: 'Worum geht es in diesem Schreiben?' }, { name: 'greeting', label: 'Anrede', placeholder: 'Sehr geehrte Damen und Herren' }, { name: 'closing', label: 'Grussformel', placeholder: 'Freundliche Grüsse' }] },
  { id: 'application', name: 'Antrag & Gesuch', description: 'Antragsteller, beantragte Entscheidung und Begründung.', kind: 'application', accent: '#235b8e', fields: [{ name: 'applicant', label: 'Antragsteller / Organisation' }, { name: 'request', label: 'Beantragte Entscheidung', type: 'textarea' }, { name: 'justification', label: 'Begründung', type: 'textarea' }] },
  { id: 'decision', name: 'Entscheidung & Verfügung', description: 'Entscheid, Erwägungen und nächster Schritt.', kind: 'decision', accent: '#4b536b', fields: [{ name: 'decision', label: 'Entscheid', type: 'textarea' }, { name: 'reasoning', label: 'Begründung / Erwägungen', type: 'textarea' }, { name: 'nextSteps', label: 'Frist / nächster Schritt' }] },
  { id: 'internal-memo', name: 'Internes Memo', description: 'Empfänger, Absender, Priorität und interne Mitteilung.', kind: 'memo', accent: '#42677a', fields: [{ name: 'to', label: 'Verteiler / Empfänger' }, { name: 'priority', label: 'Priorität' }, { name: 'memo', label: 'Kernaussage', type: 'textarea' }] },
  { id: 'incident-report', name: 'Ereignisbericht', description: 'Zeit, Ort, Beteiligte, Ablauf und Folgemassnahmen.', kind: 'report', accent: '#9b493f', fields: [{ name: 'incidentDate', label: 'Zeitpunkt', type: 'datetime-local' }, { name: 'location', label: 'Ort / Bereich' }, { name: 'people', label: 'Beteiligte / Zeugen' }, { name: 'timeline', label: 'Ablauf / Sachverhalt', type: 'textarea' }] },
  { id: 'race-sheet', name: 'Renn-Aufstellung', description: 'Rennen, Division, Teilnehmer und Resultate.', kind: 'table', accent: '#2b5b4b', fields: [{ name: 'event', label: 'Rennen / Veranstaltung' }, { name: 'division', label: 'Division / Klasse' }, { name: 'participants', label: 'Teilnehmer / Startnummern', type: 'textarea' }, { name: 'results', label: 'Aufstellung / Resultate', type: 'textarea' }] },
  { id: 'meeting-minutes', name: 'Sitzungsprotokoll', description: 'Sitzungsleitung, Teilnehmende, Beschlüsse und Aufgaben.', kind: 'minutes', accent: '#57518a', fields: [{ name: 'meetingDate', label: 'Sitzungsdatum', type: 'datetime-local' }, { name: 'participants', label: 'Teilnehmende', type: 'textarea' }, { name: 'agenda', label: 'Traktanden', type: 'textarea' }, { name: 'decisions', label: 'Beschlüsse / Pendenzen', type: 'textarea' }] },
  { id: 'audit-report', name: 'Prüf- & Auditbericht', description: 'Prüfumfang, Feststellungen, Risiken und Korrekturmassnahmen.', kind: 'audit', accent: '#6f5c34', fields: [{ name: 'scope', label: 'Prüfumfang' }, { name: 'findings', label: 'Feststellungen', type: 'textarea' }, { name: 'risk', label: 'Risikoeinstufung' }, { name: 'correctiveAction', label: 'Korrekturmassnahmen', type: 'textarea' }] },
  { id: 'certificate', name: 'Bescheinigung', description: 'Person, Leistung, Gültigkeit und Bestätigung.', kind: 'certificate', accent: '#98752e', fields: [{ name: 'achievement', label: 'Leistung / Grund der Bescheinigung', type: 'textarea' }, { name: 'validity', label: 'Gültigkeit / Zeitraum' }] },
  { id: 'agreement', name: 'Vereinbarung', description: 'Vertragsparteien, Gegenstand, Bedingungen und Laufzeit.', kind: 'agreement', accent: '#375a75', fields: [{ name: 'parties', label: 'Vertragsparteien', type: 'textarea' }, { name: 'subject', label: 'Gegenstand der Vereinbarung' }, { name: 'terms', label: 'Bedingungen', type: 'textarea' }, { name: 'validity', label: 'Laufzeit' }] },
  { id: 'finance-note', name: 'Finanzbeleg', description: 'Zahlungsempfänger, Betrag, Positionen und Zahlungsziel.', kind: 'finance', accent: '#28705d', fields: [{ name: 'payee', label: 'Zahlungsempfänger' }, { name: 'amount', label: 'Gesamtbetrag', type: 'number' }, { name: 'currency', label: 'Währung / Einheit' }, { name: 'items', label: 'Positionen / Verwendungszweck', type: 'textarea' }, { name: 'dueDate', label: 'Zahlungsziel', type: 'date' }] },
  { id: 'action-checklist', name: 'Massnahmen-Checkliste', description: 'Verantwortung, Frist und nachvollziehbare Aufgabenliste.', kind: 'checklist', accent: '#48724b', fields: [{ name: 'responsible', label: 'Verantwortlich' }, { name: 'dueDate', label: 'Abschlussfrist', type: 'date' }, { name: 'checklist', label: 'Massnahmen (eine pro Zeile)', type: 'textarea' }] },
  { id: 'announcement', name: 'Offizielle Mitteilung', description: 'Zielgruppe, Gültigkeitsdatum und hervorgehobene Bekanntmachung.', kind: 'announcement', accent: '#275c91', fields: [{ name: 'audience', label: 'Zielgruppe / Verteiler' }, { name: 'effectiveDate', label: 'Gültig ab', type: 'date' }, { name: 'announcement', label: 'Mitteilung', type: 'textarea' }] },
  { id: 'case-cover', name: 'Fall-Deckblatt', description: 'Aktenzeichen, Parteien, Verfahrensart und Status.', kind: 'case', accent: '#633f62', fields: [{ name: 'caseNumber', label: 'Aktenzeichen / Referenz' }, { name: 'parties', label: 'Parteien / Beteiligte', type: 'textarea' }, { name: 'caseType', label: 'Verfahrensart' }, { name: 'caseStatus', label: 'Bearbeitungsstatus' }] },
  { id: 'training-record', name: 'Schulungsnachweis', description: 'Kurs, Teilnehmende, Dauer, Leitung und Ergebnis.', kind: 'training', accent: '#32727a', fields: [{ name: 'course', label: 'Schulung / Kurs' }, { name: 'participant', label: 'Teilnehmende Person' }, { name: 'trainer', label: 'Kursleitung' }, { name: 'duration', label: 'Dauer / Umfang' }, { name: 'outcome', label: 'Ergebnis / Kompetenznachweis', type: 'textarea' }] }
];

db.viewRole = ['Tier 2', 'Tier 3', 'Tier 3 Manager'].includes(db.viewRole) ? db.viewRole : 'Tier 3 Manager';
if (!Array.isArray(db.quickdocs)) db.quickdocs = [];
if (!Number.isInteger(db.quickdocSeq)) db.quickdocSeq = 0;
cfg.applications[2] += '|Formulareingabe';
groups.forEach(group => {
  group[1] = group[1].filter(([id]) => !['teams', 'processes', 'guidelines'].includes(id));
});
groups.find(group => group[0] === 'Administration')?.[1].push(['quickdocs', 'Sofortdokumente']);
groups.find(group => group[0] === 'Administration')?.[1].push(['user-management', 'Benutzer & Rollen']);
groups.find(group => group[0] === 'Governance & Compliance')?.[1].push(
  ['process-workspace', 'Prozessmanagement'],
  ['process-knowledgebase', 'Prozess Knowledgebase'],
  ['work-assignments', 'Vorgänge zuweisen']
);

function tier2() {
  return db.viewRole === 'Tier 2';
}

function tier3() {
  return db.viewRole === 'Tier 3';
}

function tier3Manager() {
  return db.viewRole === 'Tier 3 Manager';
}

function ensureRolePicker() {
  let badge = $('rolePicker');
  const canSwitchViews = window.canSwitchViews?.() === true;
  if (canSwitchViews && badge?.tagName !== 'SELECT') {
    badge?.remove();
    badge = null;
  } else if (!canSwitchViews && badge?.tagName === 'SELECT') {
    badge.remove();
    badge = null;
  }
  badge = $('rolePicker');
  if (!badge) {
    badge = document.createElement(canSwitchViews ? 'select' : 'span');
    badge.id = 'rolePicker';
    document.querySelector('header').insertBefore(badge, document.querySelector('header').firstChild);
  }
  if (canSwitchViews) {
    badge.setAttribute('aria-label', 'Ansicht wechseln');
    badge.innerHTML = ['Tier 2', 'Tier 3', 'Tier 3 Manager']
      .map(role => `<option value="${role}" ${db.viewRole === role ? 'selected' : ''}>${role}</option>`)
      .join('');
    badge.onchange = () => {
      if (!window.canSwitchViews?.() || !['Tier 2', 'Tier 3', 'Tier 3 Manager'].includes(badge.value)) return;
      db.viewRole = badge.value;
      tier2Page = 'overview';
      current = tier2() ? 'portal' : 'dashboard';
      window.nav();
      window.render();
    };
  } else {
    badge.setAttribute('aria-label', 'Zugewiesene Rolle');
    badge.textContent = db.viewRole;
  }
}

function enhancedNav() {
  ensureRolePicker();
  if (tier2()) {
    const pages = [
      ['portal', 'Übersicht'],
      ['portal-guidelines', 'Richtlinien'],
      ['portal-documents', 'Dokumentenbibliothek'],
      ['portal-processes', 'Prozesse ausführen'],
      ['portal-process-knowledgebase', 'Prozess Knowledgebase'],
      ['portal-forms', 'Formulare & Einreichungen'],
      ['portal-quickdocs', 'Sofortdokumente'],
      ['portal-assigned-work', 'Meine Vorgänge']
    ];
    $('nav').innerHTML = `<details open><summary>Tier 2 Bereich</summary>${pages.map(([id, name]) =>
      `<button class="${tier2Page === (id === 'portal-process-knowledgebase' ? 'knowledgebase' : id.replace('portal-', '')) || (id === 'portal' && tier2Page === 'overview') ? 'active' : ''}" onclick="go('${id}')">${name}</button>`
    ).join('')}</details>`;
    return;
  }
  if (tier3()) {
    const pages = [
      ['dashboard', 'Übersicht'],
      ['process-workspace', 'Prozessmanagement'],
      ['process-knowledgebase', 'Prozessbibliothek'],
      ['applications', 'Anträge'],
      ['cases', 'Meldungen'],
      ['documents', 'Dokumente'],
      ['quickdocs', 'Sofortdokumente'],
      ['assigned-work', 'Meine Vorgänge']
    ];
    $('nav').innerHTML = `<details open><summary>Tier 3 Bereich</summary>${pages.map(([id, name]) =>
      `<button class="${id === current ? 'active' : ''}" onclick="go('${id}')">${name}</button>`
    ).join('')}</details>`;
    return;
  }
  $('nav').innerHTML = groups.map(group =>
    `<details open><summary>${group[0]}</summary>${group[1].map(([id, name]) =>
      `<button class="${id === current ? 'active' : ''}" onclick="go('${id}')">${name}</button>`
    ).join('')}</details>`
  ).join('');
}

function enhancedGo(id) {
  if (tier2()) {
    const pages = {
      portal: 'overview',
      'portal-guidelines': 'guidelines',
      'portal-documents': 'documents',
      'portal-processes': 'processes',
      'portal-process-knowledgebase': 'knowledgebase',
      'portal-forms': 'forms',
      'portal-quickdocs': 'quickdocs',
      'portal-assigned-work': 'assigned-work'
    };
    if (id === 'portal-assigned-work') {
      current = 'assigned-work';
      tier2Page = 'assigned-work';
      enhancedNav();
      window.render();
      return;
    }
    tier2Page = pages[id] || 'overview';
    enhancedNav();
    enhancedRender();
    return;
  }
  if (tier3() && !['dashboard', 'process-workspace', 'process-knowledgebase', 'applications', 'cases', 'documents', 'quickdocs', 'assigned-work'].includes(id)) {
    toast('Dieser Bereich ist Tier-3-Managern vorbehalten.');
    return;
  }
  if (id === 'processes' || id === 'guidelines') {
    processWorkspaceTab = id;
    id = 'process-workspace';
  } else if (id === 'process-workspace') {
    processWorkspaceTab = 'overview';
  }
  if (id === 'teams') return;
  if (['process-workspace', 'process-knowledgebase'].includes(id)) {
    current = id;
    query = '';
    statusFilter = '';
    $('side').classList.remove('open');
    enhancedNav();
    enhancedRender();
    return;
  }
  if (id === 'championship') {
    current = id;
    tab = 'Aufstellung';
    query = '';
    statusFilter = '';
    $('side').classList.remove('open');
    enhancedNav();
    enhancedRender();
    return;
  }
  originalGo(id);
}

function enhancedDashboard() {
  const records = db.records.filter(record => record.module !== 'teams');
  const publicCount = records.filter(record =>
    ['documents', 'guidelines', 'processes'].includes(record.module) &&
    record.confidentiality === 'Öffentlich' &&
    ['Genehmigt', 'Abgeschlossen'].includes(record.status)
  ).length;
  const title = tier3Manager() ? 'Tier 3 Manager' : 'Tier 3 Arbeitsbereich';
  const notice = tier3Manager()
    ? 'Verwalte Vorgänge, pflege Prozesse und Richtlinien und veröffentliche freigegebene Inhalte für Tier 2 und Tier 3.'
    : 'Sieh interne, nicht vertrauliche Vorgänge ein und arbeite an deinen zugewiesenen Einreichungen.';
  const modules = tier3()
    ? ['applications', 'cases', 'documents', 'quickdocs']
    : ['championship', 'race', 'drivers', 'applications', 'cases', 'processes', 'guidelines', 'documents', 'quickdocs'];
  return heading(title, today() + ' · Verwaltung und Freigabe')
    + `<div class="notice">${notice}</div>`
    + `<div class="grid">${metric(records.filter(record => ['applications', 'cases'].includes(record.module) && record.status === 'In Prüfung').length, 'Einsendungen zur Prüfung')}${metric(records.filter(record => record.module === 'championship').length, 'Championship-Aufstellungen')}${metric(records.filter(record => record.module === 'drivers').length, 'Registrierte Fahrer')}${metric(publicCount, 'Öffentliche Ressourcen')}</div>`
    + '<div class="panel"><h2>Arbeitsbereiche</h2><div class="grid">'
    + modules.map(module =>
      `<button style="text-align:left" onclick="go('${module}')"><strong>${esc(label(module))}</strong><br><span class="muted">${module === 'quickdocs' ? (db.quickdocs || []).length : records.filter(record => record.module === module).length} Einträge</span></button>`
    ).join('')
    + `</div></div><div class="panel"><h2>${tier3Manager() ? 'Prozesse und Richtlinien' : 'Arbeitsabläufe'}</h2><p class="muted">${tier3Manager() ? 'Pflege Inhalte und veröffentliche sie für Tier 2 und Tier 3.' : 'Öffne veröffentlichte Prozesse oder starte einen dokumentbasierten Vorgang.'}</p><button onclick="go('process-workspace')">Prozessmanagement öffnen</button></div>`
    + logView();
}

function processOptions(selected = '', publishedOnly = false) {
  return db.records.filter(record =>
    record.module === 'processes' &&
    record.status !== 'Archiviert' &&
    (!publishedOnly || (record.confidentiality === 'Öffentlich' && ['Genehmigt', 'Abgeschlossen'].includes(record.status)))
  ).map(record =>
    `<option value="${esc(record.id)}" ${record.id === selected ? 'selected' : ''}>${esc(record.title)} (${esc(record.id)})</option>`
  ).join('');
}

function documentTemplates() {
  return db.records.filter(record =>
    record.module === 'documents' &&
    record.type === 'Vorlage' &&
    record.status !== 'Archiviert' &&
    (
      tier3Manager() ||
      isPublishedWorkspaceItem(record) ||
      (tier3() && !['Vertraulich', 'Restricted'].includes(record.confidentiality))
    )
  );
}

function documentTemplateOptions(selected = '', publishedOnly = false) {
  const templates = documentTemplates().filter(record => !publishedOnly || isPublishedWorkspaceItem(record));
  return templates.map(record =>
    `<option value="${esc(record.id)}" ${record.id === selected ? 'selected' : ''}>${esc(record.title)} · ${esc(record.id)}</option>`
  ).join('');
}

function previewDocumentTemplate(id) {
  const template = documentTemplates().find(record => record.id === id)
    || db.records.find(record => record.documentTemplateSnapshot?.id === id)?.documentTemplateSnapshot;
  if (!template) {
    toast('Diese Dokumentvorlage ist nicht verfügbar.');
    return;
  }
  $('modal').innerHTML = `<div class="top"><div><h2>${esc(template.title)}</h2><p class="muted">${esc(template.id)} · Version ${esc(template.version || '1.0')}</p></div><button type="button" onclick="$('modal').close()">✕</button></div><div class="panel template-preview">${esc(template.content || template.notes || 'Die Vorlage enthält noch keinen Inhalt.')}</div><p class="muted">Platzhalter wie {{Name}} werden mit passenden Prozessantworten ersetzt.</p><div class="actions"><button type="button" onclick="$('modal').close()">Schliessen</button></div>`;
  if (!$('modal').open) $('modal').showModal();
}

function documentTemplatePanel() {
  const templates = documentTemplates();
  return `<div class="panel"><div class="toolbar"><div><h2>Dokumentvorlagen</h2><p class="muted">Vorlagen können in Prozessen ausgewählt und mit Formularantworten befüllt werden.</p></div>${tier3Manager() ? '<button class="primary" onclick="edit(null,\'documents\')">+ Vorlage erstellen</button>' : ''}</div>${templates.length ? `<div class="tablewrap"><table><thead><tr><th>Vorlage</th><th>Version</th><th>Sichtbarkeit</th><th></th></tr></thead><tbody>${templates.map(template => `<tr><td><strong>${esc(template.title)}</strong><br><span class="muted">${esc(template.id)}</span></td><td>${esc(template.version || '1.0')}</td><td>${esc(template.confidentiality || 'Intern')}</td><td><button onclick="previewDocumentTemplate('${template.id}')">Vorschau</button>${tier3Manager() ? ` <button onclick="edit('${template.id}')">Bearbeiten</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Noch keine veröffentlichten Dokumentvorlagen vorhanden.</p>'}</div>`;
}

function saveProcessAndBuildForm() {
  const form = $('recordForm');
  form.dataset.openProcessBuilder = 'true';
  form.requestSubmit();
  setTimeout(() => delete form.dataset.openProcessBuilder, 0);
}

function processFormTemplate(process) {
  const topic = `${process.type || ''} ${process.title || ''}`.toLocaleLowerCase('de');
  const field = (label, type = 'text', required = true, options = []) => ({ label, type, required, options });
  if (/disziplin|untersuch|steward|einspruch|appeal|vorfall/.test(topic)) {
    return {
      name: 'Untersuchung / Einspruch',
      steps: [
        { title: 'Fall und Beteiligte', fields: [field('Aktenzeichen / Referenz'), field('Rennen oder Ereignis'), field('Datum des Ereignisses', 'date'), field('Beteiligte Personen', 'textarea')] },
        { title: 'Sachverhalt und Nachweise', fields: [field('Beschreibung des Vorfalls', 'textarea'), field('Beweismittel oder Links', 'textarea'), field('Stellungnahme', 'textarea', false)] },
        { title: 'Antrag und Erklärung', fields: [field('Gewünschte Prüfung', 'select', true, ['Untersuchung', 'Einspruch', 'Überprüfung einer Strafe', 'Sonstiges']), field('Gewünschte Lösung', 'textarea'), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  if (/rennen|renn|race|event|strecke/.test(topic)) {
    return {
      name: 'Rennbetrieb',
      steps: [
        { title: 'Veranstaltung und Anmeldung', fields: [field('Rennveranstaltung'), field('Rennformat', 'select', true, ['Rennen', 'Sprint', 'Qualifying', 'Training']), field('Veranstaltungsdatum', 'date'), field('Fahrer oder Team')] },
        { title: 'Anliegen zum Rennbetrieb', fields: [field('Thema', 'select', true, ['Anmeldung', 'Vorfall', 'Ergebnis', 'Strafe', 'Technisches Problem', 'Sonstiges']), field('Beschreibung', 'textarea'), field('Zeitpunkt oder Session')] },
        { title: 'Nachweise und Erklärung', fields: [field('Nachweise / Links', 'textarea', false), field('Gewünschte Massnahme', 'textarea'), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  if (/personal|mitarbeiter|bewerbung|onboarding|offboarding|schulung|abwesenheit/.test(topic)) {
    return {
      name: 'Personalverwaltung',
      steps: [
        { title: 'Person und Anliegen', fields: [field('Name der Person'), field('Rolle oder Bereich'), field('Anliegen', 'select', true, ['Bewerbung', 'Onboarding', 'Offboarding', 'Schulung', 'Abwesenheit', 'Evaluation', 'Sonstiges'])] },
        { title: 'Details und Zeitraum', fields: [field('Gewünschtes Datum', 'date'), field('Beschreibung / Begründung', 'textarea'), field('Kontakt-E-Mail', 'email', false)] },
        { title: 'Unterlagen und Bestätigung', fields: [field('Beigefügte Unterlagen oder Links', 'textarea', false), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  if (/lizenz|license|fahrer|driver|einstufung/.test(topic)) {
    return {
      name: 'Fahrer- und Lizenzantrag',
      steps: [
        { title: 'Fahrerangaben', fields: [field('Name des Fahrers'), field('Lizenznummer'), field('Aktuelles Team', 'text', false), field('Division oder Einstufung')] },
        { title: 'Beantragte Änderung', fields: [field('Anliegen', 'select', true, ['Neue Lizenz', 'Lizenzverlängerung', 'Divisionseinstufung', 'Fahrerwechsel', 'Ausnahme', 'Sonstiges']), field('Gewünschtes Wirksamkeitsdatum', 'date'), field('Begründung', 'textarea')] },
        { title: 'Nachweise', fields: [field('Erfahrung / Qualifikationen', 'textarea', false), field('Zusätzliche Unterlagen oder Links', 'textarea', false), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  if (/budget|finanz|sponsor|zahlung|rechnung/.test(topic)) {
    return {
      name: 'Budget und Finanzen',
      steps: [
        { title: 'Antragstellende und Budget', fields: [field('Team oder antragstellende Person'), field('Budgetbereich'), field('Betrag', 'number'), field('Währung', 'select', true, ['EUR', 'CHF', 'USD', 'Virtuelle Credits'])] },
        { title: 'Begründung und Wirkung', fields: [field('Verwendungszweck', 'textarea'), field('Erwarteter Nutzen', 'textarea'), field('Benötigt bis', 'date', false)] },
        { title: 'Belege und Bestätigung', fields: [field('Belege oder Links', 'textarea', false), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  if (/genehmig|bewillig|freigabe|ausnahme/.test(topic)) {
    return {
      name: 'Genehmigungsantrag',
      steps: [
        { title: 'Antrag und Zuständigkeit', fields: [field('Antragstellende Person oder Team'), field('Beantragte Genehmigung', 'select', true, ['Ausnahmegenehmigung', 'Vertragsfreigabe', 'Teilnahme', 'Ressource / Budget', 'Sonstiges']), field('Gewünschtes Datum', 'date', false)] },
        { title: 'Begründung und Auswirkungen', fields: [field('Sachverhalt und Begründung', 'textarea'), field('Auswirkungen / Risiken', 'textarea'), field('Betroffene Personen oder Bereiche', 'textarea', false)] },
        { title: 'Nachweise und Bestätigung', fields: [field('Unterlagen oder Links', 'textarea', false), field('Angaben bestätigt', 'select', true, ['Ja'])] }
      ]
    };
  }
  return {
    name: 'Allgemeiner Verwaltungsprozess',
    steps: [
      { title: 'Antragstellende und Bereich', fields: [field('Name der antragstellenden Person'), field('Abteilung / Team'), field('Kontakt-E-Mail', 'email', false), field('Anliegen', 'select', true, ['Lizenz', 'Teamverwaltung', 'Einspruch', 'Ausnahme', 'Dokument', 'Sonstiges'])] },
      { title: 'Antrag beschreiben', fields: [field('Beschreibung des Anliegens', 'textarea'), field('Gewünschtes Ergebnis', 'textarea'), field('Benötigt bis', 'date', false)] },
      { title: 'Unterlagen und Bestätigung', fields: [field('Ergänzende Unterlagen oder Links', 'textarea', false), field('Angaben bestätigt', 'select', true, ['Ja'])] }
    ]
  };
}

function createProcessWithForm() {
  if (!tier3Manager()) {
    toast('Prozesse können nur von Tier-3-Managern angelegt werden.');
    return;
  }
  createProcessFormAfterSave = true;
  enhancedEdit(null, 'processes');
}

function openProcessFormBuilder(id) {
  if (!tier3Manager()) {
    toast('Prozessformulare können nur von Tier-3-Managern gestaltet werden.');
    return;
  }
  const process = db.records.find(record => record.id === id && record.module === 'processes');
  if (!process) {
    toast('Prozess nicht gefunden. Speichere den Prozess zuerst.');
    return;
  }
  processFormDraftId = id;
  const template = processFormTemplate(process);
  const savedSteps = process.processFormSteps || [];
  const hasSavedFields = savedSteps.some(step => (step.fields || []).length);
  processFormDraft = hasSavedFields ? JSON.parse(JSON.stringify(savedSteps)) : template.steps;
  renderProcessFormBuilder();
  if (!$('modal').open) $('modal').showModal();
}

function loadProcessFormTemplate() {
  const process = db.records.find(record => record.id === processFormDraftId);
  if (!process || !confirm('Die aktuellen Formularschritte im Entwurf durch die thematische Kategorievorlage ersetzen?')) return;
  processFormDraft = JSON.parse(JSON.stringify(processFormTemplate(process).steps));
  renderProcessFormBuilder();
}

function renderProcessFormBuilder() {
  const process = db.records.find(record => record.id === processFormDraftId);
  if (!process) return;
  const template = processFormTemplate(process);
  $('modal').innerHTML = `<form id="processFormBuilder"><div class="top"><div><h2>Prozessformular gestalten</h2><span class="muted">${esc(process.title)} · ${esc(process.id)}</span></div><button type="button" onclick="$('modal').close()">✕</button></div><p class="notice">Formularvorschlag: <strong>${esc(template.name)}</strong> (Kategorie: ${esc(process.type || 'Allgemein')}). Passe die vorgeschlagenen Felder und Schritte an deinen konkreten Prozess an.</p><div class="toolbar"><span class="muted">Die Vorlage kann jederzeit auf die Prozesskategorie zurückgesetzt werden.</span><button type="button" onclick="loadProcessFormTemplate()">Kategorievorlage laden</button></div><div id="processFormSteps">${processFormDraft.map((step, stepIndex) => `<section class="panel process-form-step" data-step-index="${stepIndex}"><div class="toolbar"><h3>Schritt ${stepIndex + 1}</h3><button type="button" class="danger" onclick="removeProcessFormStep(${stepIndex})">Schritt entfernen</button></div><label>Schrittüberschrift<input data-process-step-title value="${esc(step.title || '')}" placeholder="z. B. Angaben zum Antragsteller"></label><div class="process-form-fields">${(step.fields || []).map((field, fieldIndex) => processBuilderField(stepIndex, fieldIndex, field)).join('')}</div><button type="button" onclick="addProcessFormField(${stepIndex})">+ Feld zu diesem Schritt</button></section>`).join('')}</div><div class="toolbar"><button type="button" onclick="addProcessFormStep()">+ Weiteren Schritt hinzufügen</button><span class="muted">${processFormDraft.length} Schritt(e)</span></div><div class="actions"><button type="button" onclick="$('modal').close()">Abbrechen</button><button type="submit" class="primary">Formular speichern</button></div></form>`;
  $('processFormBuilder').onsubmit = event => {
    event.preventDefault();
    syncProcessFormDraft();
    if (!processFormDraft.length || processFormDraft.some(step => !step.title.trim() || !step.fields.length || step.fields.some(field => !field.label.trim() || (field.type === 'select' && !field.options.length)))) {
      alert('Jeder Schritt braucht eine Überschrift und mindestens ein Feld. Auswahlfelder brauchen mindestens eine Option.');
      return;
    }
    process.processFormSteps = processFormDraft;
    process.updated = now();
    save('Prozessformular gespeichert: ' + process.id);
    $('modal').close();
    render();
    toast('Mehrschrittformular gespeichert');
  };
}

function processBuilderField(stepIndex, fieldIndex, field = {}) {
  return `<div class="panel process-form-field" data-field-index="${fieldIndex}"><div class="formgrid"><label>Feldname<input data-process-field-label value="${esc(field.label || '')}" placeholder="z. B. Begründung"></label><label>Feldtyp<select data-process-field-type onchange="toggleProcessFieldOptions(this)">${['text', 'textarea', 'email', 'date', 'number', 'select'].map(type => `<option value="${type}" ${field.type === type ? 'selected' : ''}>${type === 'textarea' ? 'Langer Text' : type === 'select' ? 'Auswahlliste' : type === 'email' ? 'E-Mail' : type === 'date' ? 'Datum' : type === 'number' ? 'Zahl' : 'Kurzer Text'}</option>`).join('')}</select></label><label data-process-options ${field.type === 'select' ? '' : 'hidden'}>Auswahlmöglichkeiten (eine pro Zeile)<textarea data-process-field-options>${esc((field.options || []).join('\\n'))}</textarea></label><label><input data-process-field-required type="checkbox" style="width:auto" ${field.required ? 'checked' : ''}> Pflichtfeld</label><div><button type="button" class="danger" onclick="removeProcessFormField(${stepIndex},${fieldIndex})">Feld entfernen</button></div></div></div>`;
}

function syncProcessFormDraft() {
  const steps = $('processFormSteps');
  if (!steps) return;
  processFormDraft = [...steps.querySelectorAll('.process-form-step')].map(step => ({
    title: step.querySelector('[data-process-step-title]').value.trim(),
    fields: [...step.querySelectorAll('.process-form-field')].map(field => ({
      label: field.querySelector('[data-process-field-label]').value.trim(),
      type: field.querySelector('[data-process-field-type]').value,
      required: field.querySelector('[data-process-field-required]').checked,
      options: field.querySelector('[data-process-field-options]').value.split('\n').map(option => option.trim()).filter(Boolean)
    }))
  }));
}

function addProcessFormStep() {
  syncProcessFormDraft();
  processFormDraft.push({ title: `Schritt ${processFormDraft.length + 1}`, fields: [] });
  renderProcessFormBuilder();
}

function removeProcessFormStep(index) {
  syncProcessFormDraft();
  processFormDraft.splice(index, 1);
  renderProcessFormBuilder();
}

function addProcessFormField(stepIndex) {
  syncProcessFormDraft();
  processFormDraft[stepIndex].fields.push({ label: '', type: 'text', required: false, options: [] });
  renderProcessFormBuilder();
}

function removeProcessFormField(stepIndex, fieldIndex) {
  syncProcessFormDraft();
  processFormDraft[stepIndex].fields.splice(fieldIndex, 1);
  renderProcessFormBuilder();
}

function toggleProcessFieldOptions(select) {
  const options = select.closest('.process-form-field').querySelector('[data-process-options]');
  options.hidden = select.value !== 'select';
}

function processFormManagementPanel() {
  const processes = db.records.filter(record => record.module === 'processes' && record.status !== 'Archiviert');
  return `<div class="panel"><div class="toolbar"><div><h2>Formulare zu Prozessen</h2><p class="muted">Jeder Prozess kann ein eigenes, thematisch angepasstes Mehrschrittformular besitzen.</p></div><button onclick="go('process-workspace')">Prozesse anlegen und ausführen</button></div>${processes.map(process => `<div class="toolbar"><div><strong>${esc(process.title)}</strong><div class="muted">${process.processFormSteps?.length || 0} Formularschritt(e) · ${esc(process.id)}</div></div><div><button onclick="openProcessFormBuilder('${process.id}')">${process.processFormSteps?.length ? 'Formular bearbeiten' : 'Formular erstellen'}</button> <button onclick="openProcessKnowledgebase('${process.id}')">Wissensseite</button></div></div>`).join('') || '<p class="muted">Lege zuerst einen Prozess an.</p>'}</div>`;
}

function isPublishedWorkspaceItem(record) {
  return record?.confidentiality === 'Öffentlich' && ['Genehmigt', 'Abgeschlossen'].includes(record.status);
}

function setProcessWorkspaceTab(tabName) {
  if (!['overview', 'processes', 'guidelines', 'start'].includes(tabName)) return;
  processWorkspaceTab = tabName;
  enhancedRender();
}

function publishWorkspaceItem(id) {
  if (!tier3Manager()) {
    toast('Veröffentlichen können nur Tier-3-Manager.');
    return;
  }
  const record = db.records.find(item => item.id === id && ['processes', 'guidelines'].includes(item.module));
  if (!record) return;
  record.confidentiality = 'Öffentlich';
  record.status = 'Genehmigt';
  record.updated = now();
  save(`Veröffentlicht: ${record.title}`);
  enhancedRender();
  toast(`${record.title} ist jetzt in Tier 2 und Tier 3 verfügbar.`);
}

function unpublishWorkspaceItem(id) {
  if (!tier3Manager()) return;
  const record = db.records.find(item => item.id === id && ['processes', 'guidelines'].includes(item.module));
  if (!record) return;
  record.confidentiality = 'Intern';
  record.status = 'Entwurf';
  record.updated = now();
  save(`Veröffentlichung zurückgezogen: ${record.title}`);
  enhancedRender();
  toast('Veröffentlichung zurückgezogen.');
}

function startOpenProcessDocument(processId = '') {
  const process = processId
    ? (tier2() ? publicResources('processes') : db.records.filter(item => item.module === 'processes')).find(item => item.id === processId)
    : null;
  if (processId && !isPublishedWorkspaceItem(process)) {
    toast('Nur veröffentlichte Prozesse können gestartet werden.');
    return;
  }
  enhancedEdit(null, 'documents');
  const form = $('recordForm');
  if (!form || !process) return;
  const template = process.documentTemplateSnapshot
    || db.records.find(record => record.id === process.documentTemplateId && record.type === 'Vorlage');
  if (template && $('docEditor')) {
    const picker = $('templatePick');
    if (picker && ![...picker.options].some(option => option.value === template.id)) {
      picker.add(new Option(`${template.title} · ${template.id}`, template.id));
    }
    if (picker) picker.value = template.id;
    $('docEditor').innerText = template.content || template.notes || '';
  }
  const processField = document.createElement('label');
  processField.className = 'wide';
  processField.innerHTML = `Zugehöriger veröffentlichter Prozess<input value="${esc(process.title)}" readonly><input type="hidden" name="processId" value="${esc(process.id)}"><input type="hidden" name="processName" value="${esc(process.title)}">`;
  form.querySelector('.actions').before(processField);
}

function processWorkspaceTable(records, kind, canManage) {
  const rows = records.map(record => {
    const published = isPublishedWorkspaceItem(record);
    const actions = [];
    if (kind === 'processes') {
      actions.push(`<button onclick="openProcessKnowledgebase('${record.id}')">Details</button>`);
      if (canManage) {
        actions.push(`<button onclick="edit('${record.id}')">Bearbeiten</button>`);
        actions.push(`<button onclick="openProcessFormBuilder('${record.id}')">${record.processFormSteps?.length ? 'Formular' : 'Formular anlegen'}</button>`);
      }
      if (published) {
        actions.push(record.processFormSteps?.length
          ? `<button class="primary" onclick="startProcessForm('${record.id}')">Starten</button>`
          : `<button class="primary" onclick="startOpenProcessDocument('${record.id}')">Dokumentvorgang starten</button>`);
      }
    } else {
      actions.push(`<button onclick="openGuidelinePreview('${record.id}')">Ansehen</button>`);
      if (canManage) actions.push(`<button onclick="edit('${record.id}')">Bearbeiten</button>`);
    }
    if (canManage) actions.push(published
      ? `<button class="danger" onclick="unpublishWorkspaceItem('${record.id}')">Zurückziehen</button>`
      : `<button class="primary" onclick="publishWorkspaceItem('${record.id}')">Veröffentlichen</button>`);
    return `<tr><td><strong>${esc(record.title)}</strong><br><span class="muted">${esc(record.type)} · ${esc(record.id)}</span></td><td>${esc(record.status)}</td><td>${esc(record.confidentiality || 'Intern')}</td><td>${kind === 'processes' ? `${record.processFormSteps?.length || 0} Schritte` : esc(record.version || '—')}</td><td><div class="actions">${actions.join(' ')}</div></td></tr>`;
  }).join('');
  return `<div class="tablewrap"><table><thead><tr><th>${kind === 'processes' ? 'Prozess' : 'Richtlinie'}</th><th>Status</th><th>Sichtbarkeit</th><th>${kind === 'processes' ? 'Formular' : 'Version'}</th><th>Aktionen</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="muted">${kind === 'processes' ? 'Noch keine Prozesse vorhanden.' : 'Noch keine Richtlinien vorhanden.'}</td></tr>`}</tbody></table></div>`;
}

function openGuidelinePreview(id) {
  const record = db.records.find(item => item.id === id && item.module === 'guidelines');
  const canRead = tier3Manager() ||
    (tier3() && !['Vertraulich', 'Restricted'].includes(record?.confidentiality)) ||
    (tier2() && isPublishedWorkspaceItem(record));
  if (!record || !canRead) {
    toast('Diese Richtlinie ist für deine Ansicht nicht verfügbar.');
    return;
  }
  const sections = [
    ['Geltungsbereich und Beschreibung', record.notes],
    ['Richtlinientext', record.content],
    ['Anforderungen und Voraussetzungen', record.requirements],
    ['Umsetzung und Prozessschritte', record.steps],
    ['Zuständigkeit und Genehmigung', record.approval],
    ['Abschlussbedingungen', record.completion],
    ['Gültigkeit', record.effective],
    ['Version und Referenzen', `Version ${record.version || '1.0'}${record.reference ? `\nReferenz: ${record.reference}` : ''}`]
  ];
  $('modal').innerHTML = `<style>.guideline-reader{max-height:68vh;overflow:auto;padding:20px 26px;background:var(--panel);border:1px solid var(--line);border-radius:10px}.guideline-reader-head{padding-bottom:18px;border-bottom:2px solid #50cfc5}.guideline-reader-head h1{font-size:26px;margin:8px 0}.guideline-reader-head p{margin:0}.guideline-reader .process-kb-section p{white-space:pre-wrap;line-height:1.75}.guideline-reader .process-kb-section li{line-height:1.75}</style><div class="top"><div><span class="tag">${esc(record.type || 'Richtlinie')}</span><h2>${esc(record.title)}</h2><p class="muted">${esc(record.id)} · ${isPublishedWorkspaceItem(record) ? 'Öffentlich freigegeben' : esc(record.confidentiality || 'Intern')} · ${esc(record.status || '')}</p></div><button type="button" aria-label="Schliessen" onclick="$('modal').close()">✕</button></div><article class="guideline-reader"><header class="guideline-reader-head"><div class="pdf-brand">ZFC | IMS · RICHTLINIEN</div><h1>${esc(record.title)}</h1><p>${esc(record.type || 'Richtlinie')} · ${esc(record.id)} · Version ${esc(record.version || '1.0')}</p>${record.effective ? `<p>Gültig ab: ${esc(record.effective)}</p>` : ''}</header>${sections.map(([title, value]) => knowledgebaseSection(title, value)).join('') || '<p class="muted">Für diese Richtlinie ist noch kein Inhalt hinterlegt.</p>'}</article><div class="actions"><button type="button" onclick="$('modal').close()">Schliessen</button><button type="button" onclick="printRecord('${record.id}')">Drucken / PDF</button>${tier3Manager() ? `<button type="button" onclick="$('modal').close();edit('${record.id}')">Bearbeiten</button>` : ''}</div>`;
  if (!$('modal').open) $('modal').showModal();
}

function processWorkspacePage() {
  const processes = db.records.filter(record => record.module === 'processes' && record.status !== 'Archiviert');
  const guidelines = db.records.filter(record => record.module === 'guidelines' && record.status !== 'Archiviert');
  const publishedProcesses = processes.filter(isPublishedWorkspaceItem);
  const canManage = tier3Manager();
  const managerActions = canManage
    ? '<button class="primary" onclick="createProcessWithForm()">+ Prozess erstellen</button><button onclick="enhancedEdit(null,\'guidelines\')">+ Richtlinie erstellen</button>'
    : '';
  const tabsMarkup = `<div class="tabs">${[['overview', 'Übersicht'], ['processes', `Prozesse ${processes.length}`], ['guidelines', `Richtlinien ${guidelines.length}`], ['start', 'Starten']].map(([id, title]) => `<button class="${processWorkspaceTab === id ? 'active' : ''}" onclick="setProcessWorkspaceTab('${id}')">${title}</button>`).join('')}</div>`;
  let content = '';
  if (processWorkspaceTab === 'processes') {
    content = `<div class="panel"><div class="toolbar"><div><h2>Prozesse</h2><p class="muted">Entwürfe bleiben intern. Nur veröffentlichte Prozesse erscheinen bei Tier 2.</p></div>${canManage ? '<button class="primary" onclick="createProcessWithForm()">+ Prozess erstellen</button>' : ''}</div>${processWorkspaceTable(processes, 'processes', canManage)}</div>`;
  } else if (processWorkspaceTab === 'guidelines') {
    content = `<div class="panel"><div class="toolbar"><div><h2>Richtlinien</h2><p class="muted">Öffentliche Richtlinien werden nach der Freigabe in Tier 2 und Tier 3 angezeigt.</p></div>${canManage ? '<button class="primary" onclick="enhancedEdit(null,\'guidelines\')">+ Richtlinie erstellen</button>' : ''}</div>${processWorkspaceTable(guidelines, 'guidelines', canManage)}</div>`;
  } else if (processWorkspaceTab === 'start') {
    content = `<div class="panel"><div class="toolbar"><div><h2>Veröffentlichte Prozesse starten</h2><p class="muted">Starte ein Prozessformular oder lege für einen dokumentbasierten Ablauf einen einzelnen Vorgang an.</p></div><button onclick="startOpenProcessDocument()">Dokumentvorgang starten</button></div>${processWorkspaceTable(publishedProcesses, 'processes', false)}</div>`;
  } else {
    content = `<div class="grid">${metric(publishedProcesses.length, 'Startbare Prozesse')}${metric(guidelines.filter(isPublishedWorkspaceItem).length, 'Veröffentlichte Richtlinien')}${metric(processes.filter(record => !isPublishedWorkspaceItem(record)).length, 'Nicht veröffentlichte Prozesse')}</div><div class="panel"><div class="toolbar"><div><h2>Jetzt starten</h2><p class="muted">Veröffentlichte Abläufe stehen Tier 2 und Tier 3 zur Verfügung.</p></div><button class="primary" onclick="setProcessWorkspaceTab('start')">Prozess auswählen</button><button onclick="startOpenProcessDocument()">Dokumentvorgang starten</button></div>${processWorkspaceTable(publishedProcesses.slice(0, 5), 'processes', false)}</div><div class="panel"><div class="toolbar"><div><h2>Zuletzt aktualisierte Richtlinien</h2><p class="muted">${guidelines.filter(isPublishedWorkspaceItem).length} veröffentlicht</p></div><button onclick="setProcessWorkspaceTab('guidelines')">Alle Richtlinien</button></div>${processWorkspaceTable(guidelines.filter(isPublishedWorkspaceItem).slice(0, 5), 'guidelines', false)}</div>`;
  }
  return heading('Prozessmanagement', canManage ? 'Prozesse und Richtlinien verwalten, prüfen und veröffentlichen' : 'Interne Abläufe einsehen und veröffentlichte Vorgänge starten', managerActions)
    + `<div class="notice">${canManage ? 'Tier-3-Manager können Prozesse und Richtlinien erstellen, Formulare gestalten und Inhalte veröffentlichen. Veröffentlichungen sind für Tier 2 und Tier 3 sichtbar.' : 'Du kannst interne, nicht vertrauliche Abläufe einsehen. Starten kannst du veröffentlichte Prozesse oder einen dokumentbasierten Vorgang.'}</div>`
    + tabsMarkup + content;
}

function processKnowledgebaseRecords() {
  return tier2()
    ? publicResources('processes')
    : db.records.filter(record => record.module === 'processes' && record.status !== 'Archiviert');
}

function processKnowledgebasePage() {
  const processes = processKnowledgebaseRecords();
  return heading('Prozess Knowledgebase', 'Prozessbeschreibungen und Arbeitsschritte nachlesen')
    + (tier2() ? tier2Notice() : `<div class="notice">${tier3Manager() ? 'Tier-3-Manager sehen alle Prozesse.' : 'Tier 3 sieht interne, nicht vertrauliche Prozesse.'} Tier 2 erhält nur öffentlich freigegebene Prozesse.</div>`)
    + `<div class="panel"><div class="toolbar"><div><h2>Verfügbare Prozesse</h2><p class="muted">Wähle einen Prozess, um Zweck, Voraussetzungen, Schritte und Abschlussbedingungen zu lesen.</p></div><input style="max-width:320px" placeholder="Prozesse durchsuchen" oninput="filterProcessKnowledgebase(this.value)"></div><div id="processKnowledgebaseList" class="process-knowledgebase-grid">${processes.map(process => `<button class="panel process-knowledgebase-card" data-process-search="${esc(`${process.title} ${process.type} ${process.notes || ''}`.toLocaleLowerCase('de'))}" onclick="openProcessKnowledgebase('${process.id}')"><strong>${esc(process.title)}</strong><span class="muted">${esc(process.type)} · ${esc(process.id)}</span><span>${esc(process.notes || process.requirements || 'Prozessbeschreibung öffnen')}</span></button>`).join('') || '<p class="muted">Keine freigegebenen Prozesse verfügbar.</p>'}</div></div>`;
}

function filterProcessKnowledgebase(value) {
  const query = value.toLocaleLowerCase('de').trim();
  $('processKnowledgebaseList')?.querySelectorAll('[data-process-search]').forEach(card => {
    card.hidden = !card.dataset.processSearch.includes(query);
  });
}

function knowledgebaseSection(title, value) {
  const lines = String(value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) return '';
  return `<section class="process-kb-section"><h3>${esc(title)}</h3>${lines.length > 1 ? `<ol>${lines.map(line => `<li>${esc(line.replace(/^\d+[.)]\s*/, ''))}</li>`).join('')}</ol>` : `<p>${esc(lines[0])}</p>`}</section>`;
}

function openProcessKnowledgebase(id) {
  const process = processKnowledgebaseRecords().find(record => record.id === id);
  if (!process) {
    toast('Dieser Prozess ist in der Knowledgebase nicht verfügbar.');
    return;
  }
  const formSteps = process.processFormSteps || [];
  const canStart = isPublishedWorkspaceItem(process);
  const startAction = canStart
    ? formSteps.length
      ? `<button class="primary" type="button" onclick="startProcessForm('${process.id}')">Prozess starten</button>`
      : `<button class="primary" type="button" onclick="startOpenProcessDocument('${process.id}')">Dokumentvorgang starten</button>`
    : '';
  $('modal').innerHTML = `<div class="top"><div><h2>${esc(process.title)}</h2><p class="muted">${esc(process.type)} · ${esc(process.id)} · ${esc(process.status)}</p></div><button type="button" onclick="$('modal').close()">✕</button></div><div class="process-kb-content">${knowledgebaseSection('Zweck und Beschreibung', process.notes)}${knowledgebaseSection('Voraussetzungen und Pflichtdokumente', process.requirements)}${knowledgebaseSection('Prozessschritte', process.steps)}${knowledgebaseSection('Zuständigkeit und Genehmigung', process.approval)}${knowledgebaseSection('Abschlussbedingungen', process.completion)}${formSteps.length ? `<section class="process-kb-section"><h3>Zugeordnetes Formular</h3>${formSteps.map((step, index) => `<div class="panel"><strong>Schritt ${index + 1}: ${esc(step.title)}</strong><ul>${(step.fields || []).map(field => `<li>${esc(field.label)}${field.required ? ' · Pflichtfeld' : ''}${field.type === 'select' ? ` · Auswahl: ${esc((field.options || []).join(', '))}` : ''}</li>`).join('')}</ul></div>`).join('')}</section>` : ''}${!process.notes && !process.requirements && !process.steps && !process.approval && !process.completion && !formSteps.length ? '<p class="muted">Für diesen Prozess ist noch kein Inhalt hinterlegt.</p>' : ''}</div><div class="actions"><button type="button" onclick="$('modal').close()">Schliessen</button>${tier3Manager() ? `<button type="button" onclick="edit('${process.id}')">Prozess bearbeiten</button>` : ''}${startAction}</div>`;
  if (!$('modal').open) $('modal').showModal();
}

function startProcessForm(id) {
  const process = publicResources('processes').find(record => record.id === id);
  if (!isPublishedWorkspaceItem(process)) {
    toast('Nur veröffentlichte Prozesse können gestartet werden.');
    return;
  }
  if (!process.processFormSteps?.length) {
    toast('Dieser Prozess ist dokumentbasiert. Starte stattdessen einen Dokumentvorgang.');
    return;
  }
  processFormState = { processId: id, stepIndex: 0, answers: {} };
  renderProcessFormStep();
}

function processFormFieldMarkup(field, name, value = '') {
  const required = field.required ? 'required' : '';
  const label = `${esc(field.label)}${field.required ? ' *' : ''}`;
  const escapedValue = esc(value);
  if (field.type === 'textarea') return `<label class="wide">${label}<textarea name="${name}" ${required}>${escapedValue}</textarea></label>`;
  if (field.type === 'select') return `<label>${label}<select name="${name}" ${required}><option value="">— Bitte auswählen —</option>${(field.options || []).map(option => `<option value="${esc(option)}" ${option === value ? 'selected' : ''}>${esc(option)}</option>`).join('')}</select></label>`;
  return `<label>${label}<input name="${name}" type="${['text', 'email', 'date', 'number'].includes(field.type) ? field.type : 'text'}" value="${escapedValue}" ${required}></label>`;
}

function captureProcessFormStep() {
  if (!processFormState) return;
  const process = db.records.find(record => record.id === processFormState.processId);
  const step = process?.processFormSteps?.[processFormState.stepIndex];
  if (!step || !$('processStepForm')) return;
  const data = new FormData($('processStepForm'));
  step.fields.forEach((field, index) => {
    processFormState.answers[`${processFormState.stepIndex}_${index}`] = data.get(`field_${index}`) || '';
  });
}

function renderProcessFormStep() {
  if (!processFormState) return;
  const process = db.records.find(record => record.id === processFormState.processId);
  if (!process) {
    toast('Der Prozess wurde nicht gefunden.');
    $('modal').close();
    return;
  }
  const steps = process.processFormSteps;
  const stepIndex = processFormState.stepIndex;
  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;
  $('modal').innerHTML = `<form id="processStepForm"><div class="top"><div><h2>${esc(process.title)}</h2><span class="muted">Schritt ${stepIndex + 1} von ${steps.length} · ${esc(process.id)}</span></div><button type="button" onclick="$('modal').close()">✕</button></div><progress value="${stepIndex + 1}" max="${steps.length}" style="width:100%;height:10px"></progress><section class="panel"><h3>${esc(step.title)}</h3><div class="formgrid">${step.fields.map((field, index) => processFormFieldMarkup(field, `field_${index}`, processFormState.answers[`${stepIndex}_${index}`])).join('')}${isLast ? '<label class="wide">Weitere Unterlage (PDF, max. 15 MB)<input name="processAttachment" type="file" accept="application/pdf,.pdf"><span class="muted">Die Datei wird nach dem Absenden sicher an die Akte angehängt.</span></label>' : ''}</div></section><div class="actions">${stepIndex ? '<button type="button" onclick="previousProcessFormStep()">Zurück</button>' : ''}<button type="button" onclick="$('modal').close()">Abbrechen</button><button class="primary" type="submit">${isLast ? 'Absenden' : 'Weiter'}</button></div></form>`;
  $('processStepForm').onsubmit = event => {
    event.preventDefault();
    captureProcessFormStep();
    if (!isLast) {
      processFormState.stepIndex += 1;
      renderProcessFormStep();
      return;
    }
    submitProcessForm();
  };
  if (!$('modal').open) $('modal').showModal();
}

function previousProcessFormStep() {
  captureProcessFormStep();
  if (!processFormState || processFormState.stepIndex <= 0) return;
  processFormState.stepIndex -= 1;
  renderProcessFormStep();
}

function formatProcessSubmissionContent(processName, steps, answers) {
  return `Prozess: ${processName}\n\n${steps.map((step, stepIndex) =>
    `${step.title}\n${step.fields.map((field, fieldIndex) =>
      `${field.label}: ${answers[`${stepIndex}_${fieldIndex}`] ?? '—'}`
    ).join('\n')}`
  ).join('\n\n')}`;
}

async function submitProcessForm() {
  const process = db.records.find(record => record.id === processFormState?.processId);
  if (!process) {
    toast('Der Prozess wurde nicht gefunden.');
    return;
  }
  const attachment = $('processStepForm')?.querySelector('[name="processAttachment"]')?.files?.[0];
  if (attachment && (attachment.type !== 'application/pdf' || attachment.size > 15 * 1024 * 1024)) {
    toast('Bitte eine PDF-Datei bis maximal 15 MB auswählen.');
    return;
  }
  if (attachment && !window.isSupabaseAuthenticated?.()) {
    toast('Für sichere Aktenanlagen bitte anmelden.');
    return;
  }
  const processFormSnapshot = JSON.parse(JSON.stringify(process.processFormSteps));
  const formAnswers = { ...processFormState.answers };
  const answers = formatProcessSubmissionContent(process.title, processFormSnapshot, formAnswers);
  let recordId;
  try {
    recordId = `APP-${new Date().getFullYear()}-${nextRandomSerialNumber('APP')}`;
  } catch (error) {
    toast(`Nummer konnte nicht vergeben werden: ${error.message}`);
    return;
  }
  const template = documentTemplates().find(record => record.id === process.documentTemplateId)
    || process.documentTemplateSnapshot;
  const substitutions = {
    name: db.profile,
    datum: today(),
    aktenzeichen: recordId,
    prozess: process.title
  };
  processFormSnapshot.forEach((step, stepIndex) => step.fields.forEach((field, fieldIndex) => {
    substitutions[field.label.toLocaleLowerCase('de')] = formAnswers[`${stepIndex}_${fieldIndex}`] || '—';
  }));
  const documentContent = template
    ? `${String(template.content || template.notes || '').replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_match, key) => substitutions[String(key).toLocaleLowerCase('de')] || '—')}\n\nEingegangene Formularantworten\n${answers}`
    : answers;
  const item = {
    module: 'applications',
    type: 'Formulareingabe',
    title: `${process.title} – ${today()}`,
    status: 'In Prüfung',
    owner: 'Tier 3 Manager',
    confidentiality: 'Intern',
    reference: process.id,
    processId: process.id,
    processName: process.title,
    content: answers,
    documentContent,
    documentTemplateId: template?.id || null,
    documentTemplateName: template?.title || '',
    processFormSnapshot,
    formAnswers,
    notes: answers,
    submittedBy: db.viewRole,
    created: now(),
    updated: now(),
    id: recordId
  };
  db.records.push(item);
  save('Prozessformular eingereicht: ' + item.id);
  processFormState = null;
  $('modal').close();
  render();
  if (attachment) {
    try {
      await window.uploadSubmissionPdf(item.id, attachment);
    } catch (error) {
      toast(`Anfrage gesendet, aber das PDF konnte nicht angehängt werden: ${error.message}`);
      return;
    }
  }
  toast('Anfrage an Tier 3 Manager gesendet');
}

function processSubmissionDocumentMarkup(record) {
  const signature = record.signature;
  return `<article class="process-submission-document"><div class="psd-brand">ZFC | IMS <span>ZENITH FORMULA CHAMPIONSHIP</span></div><p class="psd-status">${signature ? 'OFFIZIELL UNTERSCHRIEBEN' : 'ENTWURF · NICHT UNTERSCHRIEBEN'}</p><h1>${esc(record.title)}</h1><p class="psd-reference">${esc(record.id)} · ${esc(record.processName || record.processId || '')}</p><div class="psd-content">${esc(record.documentContent || record.content || '')}</div><div class="psd-signature">${signature ? `<span class="psd-script">${esc(signature.signedBy)}</span><strong>${esc(signature.signedBy)}</strong><span>Leitung Tier 3 Manager · ${esc(new Date(signature.signedAt).toLocaleDateString('de-DE'))}</span>` : '<span>Unterschrift der Tier-3-Manager-Leitung: noch nicht abgelegt</span>'}</div></article>`;
}

function printProcessSubmissionDocument(id) {
  const record = db.records.find(item => item.id === id && item.module === 'applications');
  if (!record) {
    toast('Die Prozesseinreichung wurde nicht gefunden.');
    return;
  }
  $('printsheet').innerHTML = `<style>.printsheet{font:14px/1.6 Arial,sans-serif;white-space:normal;color:#192638}.process-submission-document{max-width:180mm;margin:0 auto;padding:10mm}.psd-brand{font-weight:800;letter-spacing:1px;border-bottom:2px solid #18365d;padding-bottom:12px}.psd-brand span{float:right;font-size:10px;font-weight:400}.psd-status{font-size:10px;letter-spacing:1px;color:#526174;margin-top:24px}.process-submission-document h1{font-size:24px;margin:12px 0}.psd-reference{color:#526174;font-size:12px}.psd-content{white-space:pre-wrap;min-height:180px;margin:28px 0}.psd-signature{margin-top:60px;border-top:1px solid #9aa7b6;padding-top:10px;display:flex;flex-direction:column;gap:3px;font-size:11px}.psd-script{font:italic 28px cursive;color:#18365d}.psd-signature span:last-child{color:#667487}@media print{@page{size:A4;margin:18mm}}</style>${processSubmissionDocumentMarkup(record)}`;
  window.print();
}

function previewProcessSubmission(id) {
  const record = db.records.find(item => item.id === id && item.module === 'applications');
  if (!record) {
    toast('Die Prozesseinreichung wurde nicht gefunden.');
    return;
  }
  $('modal').innerHTML = `<style>.process-submission-document{background:#fff;color:#192638;max-width:760px;min-height:580px;margin:0 auto;padding:42px;box-shadow:0 6px 24px #17263a1c;font:14px/1.6 Arial,sans-serif}.psd-brand{font-weight:800;letter-spacing:1px;border-bottom:2px solid #18365d;padding-bottom:12px}.psd-brand span{float:right;font-size:10px;font-weight:400}.psd-status{font-size:10px;letter-spacing:1px;color:#526174;margin-top:24px}.process-submission-document h1{font-size:24px;margin:12px 0}.psd-reference{color:#526174;font-size:12px}.psd-content{white-space:pre-wrap;min-height:180px;margin:28px 0}.psd-signature{margin-top:60px;border-top:1px solid #9aa7b6;padding-top:10px;display:flex;flex-direction:column;gap:3px;font-size:11px}.psd-script{font:italic 28px cursive;color:#18365d}.psd-signature span:last-child{color:#667487}.psd-preview-wrap{background:#e9edf3;padding:18px;max-height:68vh;overflow:auto}</style><div class="top"><div><h2>Dokumentvorschau</h2><p class="muted">${esc(record.title)} · ${esc(record.id)}</p></div><button type="button" onclick="$('modal').close()">✕</button></div><div class="psd-preview-wrap">${processSubmissionDocumentMarkup(record)}</div><div class="actions"><button type="button" onclick="$('modal').close()">Schliessen</button><button type="button" onclick="printProcessSubmissionDocument('${record.id}')">Drucken / PDF</button>${tier2() ? '' : `<button type="button" onclick="openProcessSubmissionEditor('${record.id}')">Bearbeiten</button>${record.signature ? '' : `<button class="primary" type="button" onclick="openProcessSignatureDialog('${record.id}')">Unterschrift ablegen</button>`}`}</div>`;
  if (!$('modal').open) $('modal').showModal();
}

function openProcessSubmissionEditor(id) {
  if (!tier3Manager() && !window.isRemoteRecordOwner?.(id) && !window.isRemoteAssignedRecord?.(id)) {
    toast('Du kannst nur eigene Prozesseinreichungen bearbeiten.');
    return;
  }
  const record = db.records.find(item => item.id === id && item.module === 'applications' && item.type === 'Formulareingabe');
  if (!record) {
    toast('Die Prozesseinreichung wurde nicht gefunden.');
    return;
  }
  const steps = Array.isArray(record.processFormSnapshot) ? record.processFormSnapshot : [];
  const answers = record.formAnswers || {};
  const documentContent = record.documentContent || record.content || '';
  $('modal').innerHTML = `<form id="processSubmissionEdit"><div class="top"><div><h2>Prozessformular bearbeiten</h2><span class="muted">${esc(record.processName || record.processId || '')} · ${esc(record.id)}</span></div><button type="button" onclick="$('modal').close()">✕</button></div><p class="notice">Die ursprünglichen Formularschritte und Antworten sind hier wieder geöffnet. Du kannst Formularangaben und den daraus entstehenden Dokumentinhalt anpassen.</p>${steps.length ? steps.map((step, stepIndex) => `<section class="panel"><h3>${esc(step.title)}</h3><div class="formgrid">${(step.fields || []).map((field, fieldIndex) => processFormFieldMarkup(field, `answer_${stepIndex}_${fieldIndex}`, answers[`${stepIndex}_${fieldIndex}`] ?? '')).join('')}</div></section>`).join('') : '<p class="muted">Für diese ältere Einreichung sind keine strukturierten Formularfelder gespeichert. Der Dokumentinhalt bleibt bearbeitbar.</p>'}<label class="wide">Dokumenteninhalt bearbeiten<textarea name="documentContent" required>${esc(documentContent)}</textarea></label><div class="actions"><button type="button" onclick="previewProcessSubmission('${record.id}')">Vorschau / PDF</button><button type="button" onclick="$('modal').close()">Abbrechen</button><button class="primary" type="submit">Änderungen speichern</button></div></form>`;
  $('processSubmissionEdit').onsubmit = event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const updatedAnswers = { ...answers };
    steps.forEach((step, stepIndex) => (step.fields || []).forEach((field, fieldIndex) => {
      updatedAnswers[`${stepIndex}_${fieldIndex}`] = formData.get(`answer_${stepIndex}_${fieldIndex}`) || '';
    }));
    const updatedContent = String(formData.get('documentContent') || '').trim();
    const changed = updatedContent !== documentContent || JSON.stringify(updatedAnswers) !== JSON.stringify(answers);
    const signatureInvalidated = changed && Boolean(record.signature);
    record.formAnswers = updatedAnswers;
    record.documentContent = updatedContent;
    record.content = updatedContent;
    record.notes = updatedContent;
    record.updated = now();
    if (signatureInvalidated) {
      delete record.signature;
      if (record.status === 'Genehmigt') record.status = 'In Prüfung';
    }
    save('Prozessformular bearbeitet: ' + record.id);
    $('modal').close();
    enhancedRender();
    toast(signatureInvalidated ? 'Änderungen gespeichert; die frühere Unterschrift wurde aufgehoben.' : 'Änderungen gespeichert');
  };
  if (!$('modal').open) $('modal').showModal();
}

function openProcessSignatureDialog(id) {
  signCaseDocument(id);
}

function canOpenCaseFile(record) {
  return Boolean(record && (
    tier3Manager() ||
    window.isRemoteAssignedRecord?.(record.id)
  ));
}

function invalidateCaseSignature(record) {
  const invalidated = Boolean(record.caseSignature || record.signature || record.quickDocument?.signature);
  delete record.caseSignature;
  delete record.signature;
  if (record.quickDocument) delete record.quickDocument.signature;
  if (invalidated && record.status === 'Genehmigt') record.status = 'In Prüfung';
  return invalidated;
}

function createCaseDocument(recordId) {
  const record = db.records.find(item => item.id === recordId);
  if (!canOpenCaseFile(record)) return toast('Diese Akte ist nicht für dein Konto freigegeben.');
  $('modal').innerHTML = `<form id="caseDocumentForm"><div class="top"><div><h2>Akten-Dokument erstellen</h2><p class="muted">${esc(record.title)} · ${esc(record.id)}</p></div><button type="button" onclick="$('modal').close()">✕</button></div><label>Titel *<input name="title" required maxlength="160" placeholder="z. B. Prüfbericht"></label><label style="margin-top:12px">Dokumentinhalt *<textarea name="content" required placeholder="Inhalt des Dokuments"></textarea></label><div class="actions"><button type="button" onclick="$('modal').close()">Abbrechen</button><button class="primary" type="submit">Dokument anlegen</button></div></form>`;
  $('caseDocumentForm').onsubmit = event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') || '').trim();
    const content = String(form.get('content') || '').trim();
    if (!title || !content) return toast('Titel und Dokumentinhalt sind erforderlich.');
    let documentId;
    try {
      documentId = `DOC-${new Date().getFullYear()}-${nextRandomSerialNumber('DOC')}`;
    } catch (error) {
      return toast(`Nummer konnte nicht vergeben werden: ${error.message}`);
    }
    record.caseDocuments = Array.isArray(record.caseDocuments) ? record.caseDocuments : [];
    record.caseDocuments.push({
      id: documentId,
      title,
      content,
      created: now(),
      createdBy: db.profile,
      signature: null
    });
    invalidateCaseSignature(record);
    record.updated = now();
    record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
    record.caseJournal.push({ text: `Dokument angelegt: ${title}`, author: db.profile, created: record.updated });
    window.save(`Akten-Dokument erstellt: ${record.id}`);
    $('modal').close();
    renderCaseFilePage();
    toast('Dokument wurde in der Akte angelegt.');
  };
  $('modal').showModal();
}

function editCaseDocument(recordId, documentId) {
  const record = db.records.find(item => item.id === recordId);
  const documentRecord = Array.isArray(record?.caseDocuments)
    ? record.caseDocuments.find(item => item.id === documentId)
    : null;
  if (!canOpenCaseFile(record) || !documentRecord) return toast('Das Akten-Dokument wurde nicht gefunden.');
  $('modal').innerHTML = `<form id="editCaseDocumentForm"><div class="top"><div><h2>Akten-Dokument bearbeiten</h2><p class="muted">${esc(documentRecord.id)}</p></div><button type="button" onclick="$('modal').close()">✕</button></div><label>Titel *<input name="title" required maxlength="160" value="${esc(documentRecord.title)}"></label><label style="margin-top:12px">Dokumentinhalt *<textarea name="content" required>${esc(documentRecord.content)}</textarea></label><div class="actions"><button type="button" onclick="$('modal').close()">Abbrechen</button><button class="primary" type="submit">Änderungen speichern</button></div></form>`;
  $('editCaseDocumentForm').onsubmit = event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') || '').trim();
    const content = String(form.get('content') || '').trim();
    if (!title || !content) return toast('Titel und Dokumentinhalt sind erforderlich.');
    const changed = title !== documentRecord.title || content !== documentRecord.content;
    documentRecord.title = title;
    documentRecord.content = content;
    documentRecord.updated = now();
    if (changed) {
      documentRecord.signature = null;
      invalidateCaseSignature(record);
    }
    record.updated = now();
    record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
    record.caseJournal.push({ text: `Dokument bearbeitet: ${title}`, author: db.profile, created: record.updated });
    window.save(`Akten-Dokument bearbeitet: ${record.id}`);
    $('modal').close();
    renderCaseFilePage();
    toast(changed ? 'Dokument gespeichert; vorherige Unterschriften wurden aufgehoben.' : 'Dokument gespeichert.');
  };
  $('modal').showModal();
}

function signCaseDocument(recordId, documentId = '') {
  if (!tier3Manager()) return toast('Unterschriften dürfen nur Tier-3-Manager ablegen.');
  const record = db.records.find(item => item.id === recordId);
  if (!record) return toast('Die Akte wurde nicht gefunden.');
  const signedAt = now();
  if (documentId) {
    const documentRecord = Array.isArray(record.caseDocuments)
      ? record.caseDocuments.find(item => item.id === documentId)
      : null;
    if (!documentRecord) return toast('Das Akten-Dokument wurde nicht gefunden.');
    if (documentRecord.signature) return toast(`Dieses Dokument wurde bereits von ${documentRecord.signature.signedBy} unterschrieben.`);
    invalidateCaseSignature(record);
    documentRecord.signature = { signedBy: 'Santo Barbosa', signedAt };
    documentRecord.updated = signedAt;
    record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
    record.caseJournal.push({ text: `Dokument unterschrieben: ${documentRecord.title} · Santo Barbosa`, author: 'Santo Barbosa', created: signedAt });
  } else {
    const existingSignature = record.caseSignature || record.signature;
    if (existingSignature) return toast(`Diese Akte wurde bereits von ${existingSignature.signedBy} unterschrieben.`);
    record.caseSignature = { signedBy: 'Santo Barbosa', signedAt };
    record.signature = { signedBy: 'Santo Barbosa', signedAt };
    record.status = 'Genehmigt';
    record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
    record.caseJournal.push({ text: 'Gesamtakte unterschrieben und freigegeben: Santo Barbosa', author: 'Santo Barbosa', created: signedAt });
  }
  record.updated = signedAt;
  window.save(documentId ? `Akten-Dokument unterschrieben: ${record.id}` : `Gesamtakte unterschrieben: ${record.id}`);
  if ($('modal').open) $('modal').close();
  if (current === 'case-file' && activeCaseFileId === record.id) renderCaseFilePage();
  else enhancedRender();
  toast(documentId ? 'Dokument mit „Santo Barbosa“ unterschrieben.' : 'Gesamtakte mit „Santo Barbosa“ unterschrieben und freigegeben.');
}

async function completeQuickDocumentReturn(recordId, withSignature) {
  if (!tier3Manager()) return toast('Nur Tier-3-Manager dürfen Sofortdokumente zurücksenden.');
  const record = db.records.find(item => item.id === recordId && item.module === 'applications' && item.type === 'Sofortdokument');
  if (!record?.quickDocument) return toast('Das Sofortdokument wurde nicht gefunden.');

  const previous = {
    signature: record.signature,
    quickDocumentSignature: record.quickDocument.signature,
    status: record.status,
    returnedAt: record.returnedAt,
    returnedWithSignature: record.returnedWithSignature,
    returnedBy: record.returnedBy,
    updated: record.updated,
    journal: Array.isArray(record.caseJournal) ? [...record.caseJournal] : record.caseJournal,
    assignedTo: record.assignedTo,
    assigneeName: record.assigneeName
  };
  const returnedAt = now();
  const signature = withSignature ? { signedBy: 'Santo Barbosa', signedAt: returnedAt } : null;
  if (signature) {
    record.signature = signature;
    record.quickDocument.signature = signature;
  } else {
    delete record.signature;
    delete record.quickDocument.signature;
  }
  record.status = 'Zurückgegeben';
  record.returnedAt = returnedAt;
  record.returnedWithSignature = Boolean(signature);
  record.returnedBy = 'Santo Barbosa';
  record.updated = returnedAt;
  record.quickDocument.content = record.documentContent || record.content || record.quickDocument.content || '';
  record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
  record.caseJournal.push({
    text: signature ? 'Sofortdokument mit Unterschrift Santo Barbosa zurückgesendet.' : 'Sofortdokument ohne Unterschrift zurückgesendet.',
    author: 'Santo Barbosa',
    created: returnedAt
  });

  if (window.returnQuickDocumentToSender) {
    const saved = await window.returnQuickDocumentToSender(record.id);
    if (!saved) {
      if (previous.signature) record.signature = previous.signature;
      else delete record.signature;
      if (previous.quickDocumentSignature) record.quickDocument.signature = previous.quickDocumentSignature;
      else delete record.quickDocument.signature;
      record.status = previous.status;
      record.returnedAt = previous.returnedAt;
      record.returnedWithSignature = previous.returnedWithSignature;
      record.returnedBy = previous.returnedBy;
      record.updated = previous.updated;
      record.caseJournal = previous.journal || [];
      record.assignedTo = previous.assignedTo;
      record.assigneeName = previous.assigneeName;
      return;
    }
  } else {
    record.assignedTo = null;
    record.assigneeName = record.submittedBy || record.owner || '';
    window.save(`Sofortdokument ${signature ? 'unterschrieben und ' : ''}zurückgesendet: ${record.id}`);
  }

  if (current === 'case-file') await renderCaseFilePage();
  else enhancedRender();
  toast(signature
    ? 'Dokument wurde mit der Unterschrift „Santo Barbosa“ zurückgesendet.'
    : 'Dokument wurde ohne Unterschrift zurückgesendet.');
}

function openCaseFile(id) {
  const record = db.records.find(item => item.id === id);
  if (!record || !['applications', 'cases', 'documents'].includes(record.module)) {
    toast('Die Anfrage oder Akte wurde nicht gefunden.');
    return;
  }
  if (!canOpenCaseFile(record)) {
    toast('Die Akte ist nur für Tier-3-Manager, den Ersteller und zuständige Mitarbeitende verfügbar.');
    return;
  }
  activeCaseFileId = id;
  current = 'case-file';
  enhancedNav();
  enhancedRender();
}

async function renderCaseFilePage() {
  const record = db.records.find(item => item.id === activeCaseFileId);
  if (!canOpenCaseFile(record)) {
    $('app').innerHTML = heading('Kein Zugriff', 'Diese Akte ist nicht für dein Konto freigegeben.');
    return;
  }
  const canManage = tier3Manager();
  const allowedStatuses = canManage
    ? ['In Prüfung', 'In Bearbeitung', 'Zurückgegeben', 'Genehmigt', 'Abgelehnt', 'Abgeschlossen']
    : ['In Bearbeitung', 'In Prüfung', 'Zurückgegeben', 'Abgeschlossen'];
  if (record.status && !allowedStatuses.includes(record.status)) allowedStatuses.unshift(record.status);
  let workers = [];
  let workerError = '';
  if (canManage && window.getCaseFileWorkers) {
    try {
      workers = await window.getCaseFileWorkers();
    } catch (error) {
      workerError = error.message;
    }
  }
  if (current !== 'case-file' || activeCaseFileId !== record.id) return;
  const attachments = Array.isArray(record.attachments) ? record.attachments : [];
  const journal = Array.isArray(record.caseJournal) ? [...record.caseJournal].reverse() : [];
  const caseSignature = record.caseSignature || record.signature;
  const signatureAction = canManage && record.type !== 'Sofortdokument'
    ? caseSignature
      ? `<button type="button" class="signature-complete" disabled>✓ Gesamtakte unterschrieben · ${esc(caseSignature.signedBy)}</button>`
      : `<button type="button" class="primary" onclick="signCaseDocument('${record.id}')">Gesamtakte unterschreiben · Santo Barbosa</button>`
    : '';
  const quickDocumentReturnPanel = canManage && record.type === 'Sofortdokument'
    ? `<section class="panel quick-document-return"><h2>Dokument zurücksenden</h2><p class="muted">Gewählte Versandart: <strong>${esc(record.transferModeLabel || 'Zur Prüfung')}</strong>. Du kannst das Ergebnis mit oder ohne Namensunterschrift an die einreichende Person zurückgeben.</p><div class="actions"><button type="button" onclick="previewQuickDocument('${record.id}')">Dokument / PDF prüfen</button><button type="button" onclick="completeQuickDocumentReturn('${record.id}',false)">Ohne Unterschrift zurücksenden</button><button type="button" class="primary" onclick="completeQuickDocumentReturn('${record.id}',true)">Mit Unterschrift zurücksenden · Santo Barbosa</button></div></section>`
    : '';
  const caseDocuments = Array.isArray(record.caseDocuments) ? record.caseDocuments : [];
  const documentsPanel = `<section class="panel"><div class="toolbar"><div><h2>Akten-Dokumente <span class="tag">${caseDocuments.length}</span></h2><p class="muted">Erstelle einzelne Dokumente und unterschreibe sie unabhängig von der Gesamtakte.</p></div><button class="primary" type="button" onclick="createCaseDocument('${record.id}')">+ Dokument erstellen</button></div>${caseDocuments.length ? `<div class="case-file-documents">${caseDocuments.map(documentRecord => `<article class="case-file-document"><div class="case-file-document-heading"><div><strong>${esc(documentRecord.title)}</strong><span class="muted">${esc(documentRecord.id)} · ${esc(documentRecord.createdBy || 'Unbekannt')} · ${esc(documentRecord.created ? new Date(documentRecord.created).toLocaleDateString('de-DE') : '—')}</span></div>${documentRecord.signature ? `<button type="button" class="signature-complete" disabled>✓ Unterschrieben · ${esc(documentRecord.signature.signedBy)}</button>` : canManage ? `<button type="button" class="primary" onclick="signCaseDocument('${record.id}','${documentRecord.id}')">Dokument unterschreiben · Santo Barbosa</button>` : '<span class="muted">Noch nicht unterschrieben</span>'}</div><div class="case-file-document-content">${esc(documentRecord.content || '')}</div><div class="actions"><button type="button" onclick="editCaseDocument('${record.id}','${documentRecord.id}')">Bearbeiten</button><button type="button" onclick="downloadCaseDossierPdf('${record.id}','${documentRecord.id}')">Einzel-PDF herunterladen</button></div></article>`).join('')}</div>` : '<p class="muted">Noch keine separaten Dokumente in dieser Akte angelegt.</p>'}</section>`;
  const fields = [
    ['Eingereichtes Dokument', record.documentContent || record.content || ''],
    ['Antrag / Sachverhalt', record.notes || record.content || ''],
    ['Beteiligte', record.parties || ''],
    ['Weitere Akteninhalte', record.caseContent || ''],
    ['Prüfung / Analyse', record.analysis || ''],
    ['Entscheidung / Bearbeitungsnotiz', record.decision || '']
  ];
  $('app').innerHTML = heading('Bearbeitungsakte', `${record.title} · ${record.id} · ${record.processName || record.type || 'Anfrage'}`,
    `<button onclick="closeCaseFile()">Zur Übersicht</button><button onclick="downloadCaseDossierPdf('${record.id}')">Gesamtakte als PDF</button>${signatureAction}`)
    + `<div class="case-file-summary"><div class="case-file-mark"><span>IMS</span><strong>${esc(record.id)}</strong></div><div><span class="muted">Eingereicht von</span><strong>${esc(record.submittedBy || record.owner || 'Unbekannt')}</strong></div><div><span class="muted">Status</span><strong>${esc(record.status || 'Offen')}</strong></div><div><span class="muted">Zuständig</span><strong>${esc(record.assigneeName || record.owner || 'Nicht zugewiesen')}</strong></div><div><span class="muted">Eingang</span><strong>${esc(record.created ? new Date(record.created).toLocaleString('de-DE') : '—')}</strong></div><div><span class="muted">Freigabe</span><strong>${esc(caseSignature?.signedBy || 'Noch nicht unterschrieben')}</strong></div></div>`
    + quickDocumentReturnPanel
    + (canManage ? `<section class="panel"><div class="toolbar"><div><h2>Akte zuweisen</h2><p class="muted">Zugewiesene Tier-2- und Tier-3-Mitarbeitende können die Akte öffnen, bearbeiten und ergänzen.</p></div></div>${workerError ? `<p class="notice">Mitarbeitende konnten nicht geladen werden: ${esc(workerError)}</p>` : `<div class="case-file-assign"><select id="caseFileAssignee" aria-label="Mitarbeiter auswählen"><option value="">Mitarbeiter auswählen</option>${workers.map(worker => `<option value="${esc(worker.id)}" ${record.assignedTo === worker.id ? 'selected' : ''}>${esc(worker.display_name || worker.email)} · ${worker.role === 'tier2' ? 'Tier 2' : 'Tier 3'}</option>`).join('')}</select><button class="primary" onclick="assignCaseFile('${record.id}')">Zuweisen</button>${record.assignedTo ? `<button class="danger" onclick="releaseCaseFile('${record.id}')">Zuweisung lösen</button>` : ''}</div>`}</section>` : '')
    + `<section class="panel"><div class="toolbar"><div><h2>Akteninhalt</h2><p class="muted">Bearbeitungsvermerke und Ergänzungen werden mit der Akte synchronisiert.</p></div></div><form id="caseFileForm" class="case-file-form"><label class="wide">Titel<input name="title" value="${esc(record.title || '')}" required></label>${fields.map(([label, value], index) => `<label class="wide">${label}<textarea name="${['documentContent', 'notes', 'parties', 'caseContent', 'analysis', 'decision'][index]}">${esc(value)}</textarea></label>`).join('')}<label>Frist<input name="due" type="date" value="${esc(record.due || '')}"></label><label>Status<select name="status">${allowedStatuses.map(status => `<option ${record.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></label><div class="actions wide"><button class="primary" type="submit">Akteninhalt speichern</button></div></form></section>`
    + `<section class="panel"><div class="toolbar"><div><h2>Anlagen <span class="tag">${attachments.length}</span></h2><p class="muted">Eingereichte Originale und ergänzende PDF-Unterlagen.</p></div><label class="case-file-upload">+ PDF zur Akte<input id="caseFileUploads" type="file" accept="application/pdf,.pdf" multiple hidden></label></div><div class="case-file-attachments">${attachments.map((attachment, index) => `<div class="case-file-attachment"><div><strong>${esc(attachment.name)}</strong><span class="muted">${esc(attachment.uploadedAt ? new Date(attachment.uploadedAt).toLocaleString('de-DE') : 'PDF-Anlage')} · ${(Number(attachment.size || 0) / 1024 / 1024).toFixed(2)} MB</span></div><button onclick="openSubmissionPdf('${record.id}',${index})">Öffnen</button></div>`).join('') || '<p class="muted">Noch keine PDF-Anlagen.</p>'}</div></section>`
    + documentsPanel
    + `<section class="panel"><div class="toolbar"><div><h2>Aktenverlauf</h2><p class="muted">Chronologische Bearbeitungs- und Gesprächsnotizen.</p></div></div><form id="caseJournalForm"><label>Neuer Vermerk<textarea name="note" required placeholder="Bearbeitung, Rückfrage oder Ergebnis dokumentieren"></textarea></label><div class="actions"><button class="primary" type="submit">Vermerk hinzufügen</button></div></form><div class="case-file-timeline">${journal.map(entry => `<article class="case-file-journal"><span class="case-file-dot"></span><div><strong>${esc(entry.author || 'Mitarbeitende')}</strong><span class="muted">${esc(entry.created ? new Date(entry.created).toLocaleString('de-DE') : '')}</span><p>${esc(entry.text)}</p></div></article>`).join('') || '<p class="muted">Noch keine Vermerke dokumentiert.</p>'}</div></section>`;
  $('caseFileForm').onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const signedContentFields = ['title', 'due', 'status', 'documentContent', 'notes', 'parties', 'caseContent', 'analysis', 'decision'];
    const documentChanged = signedContentFields.some(field => {
      const previous = field === 'documentContent' ? (record.documentContent || record.content || '') : (record[field] || '');
      return previous !== values[field];
    });
    const signatureInvalidated = documentChanged && invalidateCaseSignature(record);
    Object.assign(record, values, { updated: now() });
    if (record.type === 'Formulareingabe') record.content = values.documentContent;
    if (record.type === 'Sofortdokument' && record.quickDocument) {
      record.quickDocument.title = values.title || record.quickDocument.title;
      record.quickDocument.content = values.documentContent || '';
      record.content = values.documentContent || '';
    }
    if (signatureInvalidated && record.status === 'Genehmigt') record.status = 'In Prüfung';
    window.save(`Akte aktualisiert: ${record.id}`);
    toast(signatureInvalidated
      ? 'Akteninhalt gespeichert; eine bestehende Unterschrift wurde aufgehoben.'
      : 'Akteninhalt gespeichert.');
    renderCaseFilePage();
  };
  $('caseJournalForm').onsubmit = event => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get('note') || '').trim();
    if (!text) return;
    record.caseJournal = Array.isArray(record.caseJournal) ? record.caseJournal : [];
    record.caseJournal.push({ text, author: db.profile, created: now() });
    record.updated = now();
    const signatureInvalidated = invalidateCaseSignature(record);
    window.save(`Aktenvermerk hinzugefügt: ${record.id}`);
    if (signatureInvalidated) toast('Vermerk gespeichert; die bisherige Unterschrift wurde aufgehoben.');
    renderCaseFilePage();
  };
  $('caseFileUploads').onchange = async event => {
    const files = [...event.currentTarget.files];
    if (files.some(file => file.type !== 'application/pdf' || file.size > 15 * 1024 * 1024)) {
      toast('Jede Anlage muss eine PDF-Datei bis maximal 15 MB sein.');
      event.currentTarget.value = '';
      return;
    }
    if (files.length && !window.isSupabaseAuthenticated?.()) {
      toast('Für sichere Aktenanlagen bitte anmelden.');
      return;
    }
    try {
      for (const file of files) await window.uploadSubmissionPdf(record.id, file);
      if (invalidateCaseSignature(record)) {
        window.save(`Unterschrift nach neuer Aktenanlage aufgehoben: ${record.id}`);
      }
      toast(`${files.length} PDF-Anlage(n) zur Akte hinzugefügt.`);
      await renderCaseFilePage();
    } catch (error) {
      toast(`PDF-Anlage fehlgeschlagen: ${error.message}`);
    }
  };
}

function closeCaseFile() {
  current = 'applications';
  enhancedNav();
  enhancedRender();
}

function processSubmissionReviewPanel() {
  const submissions = db.records.filter(record =>
    record.module === 'applications' && record.type === 'Formulareingabe' &&
    (tier3Manager() || window.isRemoteRecordOwner?.(record.id) || window.isRemoteAssignedRecord?.(record.id))
  ).sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  const quickSubmissions = db.records.filter(record =>
    record.module === 'applications' && record.type === 'Sofortdokument' &&
    (tier3Manager() || window.isRemoteRecordOwner?.(record.id) ||
      window.isRemoteAssignedRecord?.(record.id) ||
      (!window.isSupabaseAuthenticated?.() && record.owner === db.profile))
  ).sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  return `<div class="panel"><h2>Sofortdokumente zur Prüfung / Unterschrift</h2><p class="muted">Hier erscheinen eingereichte Sofortdokumente samt gewählter Versandart. Tier-3-Manager können die vollständige Akte öffnen und das Dokument mit oder ohne Unterschrift zurücksenden.</p>${quickSubmissions.length ? `<div class="tablewrap"><table><thead><tr><th>Dokument</th><th>Versandart</th><th>Status</th><th>Eingereicht von</th><th>Aktionen</th></tr></thead><tbody>${quickSubmissions.map(record => {
    const canManage = tier3Manager();
    const canWork = canManage || window.isRemoteAssignedRecord?.(record.id);
    const action = canWork
      ? `<button class="primary" onclick="openCaseFile('${record.id}')">Akte öffnen</button>`
      : `<button class="primary" onclick="previewQuickDocument('${record.id}')">Dokument öffnen</button>`;
    const returnStatus = record.returnedAt
      ? `<br><span class="muted">Zurückgesendet ${record.returnedWithSignature ? 'mit Unterschrift' : 'ohne Unterschrift'}</span>`
      : record.signature ? `<br><span class="muted">Unterschrieben von ${esc(record.signature.signedBy)}</span>` : '';
    return `<tr><td><strong>${esc(record.title)}</strong><br><span class="muted">${esc(record.id)} · ${esc(quickLayout(record.quickDocument?.layoutId)?.name || 'Dokument')}</span></td><td>${esc(record.transferModeLabel || 'Zur Prüfung')}</td><td>${tag(record.status)}${returnStatus}</td><td>${esc(record.submittedBy || record.owner || '—')}</td><td>${action} <button onclick="previewQuickDocument('${record.id}')">PDF-Vorschau</button></td></tr>`;
  }).join('')}</tbody></table></div>` : '<p class="muted">Noch keine zugänglichen Sofortdokumente eingereicht.</p>'}</div>`
    + `<div class="panel"><h2>Prozessformular-Einreichungen</h2><p class="muted">Tier-2- und Tier-3-Einreichungen erscheinen hier als Anfrage. Für die Leitung und zuständige Mitarbeitende öffnet sich die vollständige Bearbeitungsakte.</p>${submissions.length ? `<div class="tablewrap"><table><thead><tr><th>Einreichung</th><th>Prozess</th><th>Status</th><th>Anlagen</th><th>Aktionen</th></tr></thead><tbody>${submissions.map(record => `<tr><td>${esc(record.title)}<br><span class="muted">${esc(record.id)}</span></td><td>${esc(record.processName || record.processId || '—')}</td><td>${tag(record.status)}</td><td>${record.attachments?.length || 0}</td><td>${canOpenCaseFile(record) ? `<button class="primary" onclick="openCaseFile('${record.id}')">Akte öffnen</button>` : `<button onclick="edit('${record.id}')">Meine Anfrage bearbeiten</button>`} <button onclick="previewProcessSubmission('${record.id}')">Anfrage ansehen</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Noch keine zugänglichen Prozesseinreichungen vorhanden.</p>'}</div>`;
}

function enhancedEdit(id, module) {
  const existingRecord = db.records.find(record => record.id === id);
  const targetModule = existingRecord?.module || module;
  if (existingRecord?.type === 'Sofortdokument') {
    if (tier3Manager() || window.isRemoteAssignedRecord?.(id)) openCaseFile(id);
    else previewQuickDocument(id);
    return;
  }
  if (!tier3Manager() && ['processes', 'guidelines'].includes(targetModule)) {
    toast('Prozesse und Richtlinien können nur Tier-3-Manager bearbeiten.');
    return;
  }
  if (existingRecord?.module === 'documents' && existingRecord.type === 'Vorlage' && !tier3Manager()) {
    toast('Dokumentvorlagen können nur Tier-3-Manager bearbeiten.');
    return;
  }
  if (existingRecord && ['applications', 'cases'].includes(existingRecord.module) &&
      (tier3Manager() || window.isRemoteAssignedRecord?.(id))) {
    openCaseFile(id);
    return;
  }
  if (existingRecord?.module === 'applications' && existingRecord.type === 'Formulareingabe') {
    if (tier3Manager() || window.isRemoteAssignedRecord?.(id)) {
      openCaseFile(id);
      return;
    }
    if (tier2() && !window.isRemoteRecordOwner?.(id)) {
      toast('Prozess-Einreichungen können nur vom Ersteller, einem zuständigen Mitarbeiter oder einem Tier-3-Manager bearbeitet werden.');
      return;
    }
    openProcessSubmissionEditor(id);
    return;
  }
  originalEdit(id, module);
  const form = $('recordForm');
  if (!form) return;
  if (!existingRecord && typeof form.onsubmit === 'function') {
    const submit = form.onsubmit;
    form.onsubmit = event => {
      try {
        db.seq = nextRandomSerialNumber(cfg[targetModule][0]) - 1;
      } catch (error) {
        event.preventDefault();
        toast(`Nummer konnte nicht vergeben werden: ${error.message}`);
        return;
      }
      return submit.call(form, event);
    };
  }
  const existing = db.records.find(record => record.id === id);
  const recordModule = existing?.module || module;

  if (recordModule === 'documents') {
    const typeSelect = form.querySelector('[name="type"]');
    if (tier3Manager() && typeSelect && ![...typeSelect.options].some(option => option.value === 'Vorlage')) {
      typeSelect.add(new Option('Dokumentvorlage', 'Vorlage'));
    }
    if (existing?.type === 'Vorlage' && typeSelect) typeSelect.value = 'Vorlage';
    if (typeSelect && !tier3Manager()) {
      [...typeSelect.options].filter(option => option.value === 'Vorlage').forEach(option => option.remove());
    }
    const templatePicker = form.querySelector('#templatePick');
    if (templatePicker) {
      templatePicker.innerHTML = `<option value="">— Vorlage auswählen —</option>${documentTemplateOptions()}`;
    }
    if (tier3Manager() && typeSelect) {
      const templateHint = document.createElement('p');
      templateHint.className = 'notice wide';
      templateHint.textContent = 'Dokumentvorlage: verwende Platzhalter wie {{Name}} oder {{Aktenzeichen}}. Setze Vertraulichkeit auf „Öffentlich“ und Status auf „Genehmigt“, damit sie in Tier-2-/Tier-3-Prozessen auswählbar ist.';
      templateHint.hidden = typeSelect.value !== 'Vorlage';
      typeSelect.addEventListener('change', () => {
        templateHint.hidden = typeSelect.value !== 'Vorlage';
      });
      form.querySelector('.formgrid').appendChild(templateHint);
    }
  }

  if (['applications', 'cases', 'documents'].includes(recordModule)) {
    const formIntro = document.createElement('div');
    formIntro.className = 'submission-intro notice';
    const copy = {
      applications: ['Antrag einreichen', 'Beschreibe dein Anliegen nachvollziehbar. Die zuständige Leitung prüft den Antrag und ergänzt die formelle Entscheidung.'],
      cases: ['Meldung einreichen', 'Halte Sachverhalt, Beteiligte und Nachweise getrennt fest. Sensible Angaben werden nur berechtigten Rollen angezeigt.'],
      documents: ['Dokument zur Prüfung einreichen', 'Füge ein PDF als Originalanlage hinzu und beschreibe kurz den gewünschten Prüfauftrag.']
    }[recordModule];
    formIntro.innerHTML = `<strong>${copy[0]}</strong><span>${copy[1]}</span>`;
    form.querySelector('.top').after(formIntro);
  }

  if (recordModule === 'applications' || recordModule === 'cases') {
    const processField = document.createElement('label');
    processField.className = 'wide';
    processField.innerHTML = `Zugehöriger Prozess<select name="processId"><option value="">— Prozess auswählen —</option>${processOptions(existing?.processId, tier2())}</select>`;
    const processName = document.createElement('input');
    processName.type = 'hidden';
    processName.name = 'processName';
    processField.appendChild(processName);
    const selector = processField.querySelector('select');
    const syncProcess = () => {
      processName.value = db.records.find(record => record.id === selector.value)?.title || '';
    };
    selector.addEventListener('change', syncProcess);
    if (pendingProcessId) selector.value = pendingProcessId;
    syncProcess();
    pendingProcessId = '';
    form.querySelector('.actions').before(processField);
  }

  if (recordModule === 'documents') {
    const attachmentField = document.createElement('label');
    attachmentField.className = 'wide';
    attachmentField.innerHTML = `Prüfunterlage als PDF<input name="pdfAttachment" type="file" accept="application/pdf,.pdf"><span class="muted">PDF bis 15 MB. Für den geschützten Upload bitte anmelden.</span>${existing?.attachments?.length ? `<div class="attachment-list">${existing.attachments.map((attachment, index) => `<button type="button" onclick="openSubmissionPdf('${existing.id}',${index})">PDF öffnen · ${esc(attachment.name)}</button>`).join(' ')}</div>` : ''}`;
    form.querySelector('.actions').before(attachmentField);
    const originalSubmit = form.onsubmit;
    form.onsubmit = event => {
      const attachmentInput = form.querySelector('[name="pdfAttachment"]');
      const file = attachmentInput.files[0];
      if (file && !window.isSupabaseAuthenticated?.()) {
        event.preventDefault();
        toast('Für den sicheren PDF-Upload bitte anmelden.');
        return;
      }
      attachmentInput.removeAttribute('name');
      originalSubmit.call(form, event);
      if (!file) return;
      const savedRecord = existing || db.records[db.records.length - 1];
      window.uploadSubmissionPdf(savedRecord.id, file).then(() => {
        toast('PDF sicher an den Vorgang angehängt.');
      }).catch(error => {
        toast(`PDF-Upload fehlgeschlagen: ${error.message}`);
      });
    };
  }

  if (existing && window.isRemoteAssignedRecord?.(existing.id)) {
    const status = form.querySelector('[name="status"]');
    const confidentiality = form.querySelector('[name="confidentiality"]');
    const owner = form.querySelector('[name="owner"]');
    status.innerHTML = ['In Bearbeitung', 'In Prüfung', 'Zurückgegeben', 'Abgeschlossen']
      .map(value => `<option value="${value}" ${existing.status === value ? 'selected' : ''}>${value}</option>`).join('');
    confidentiality.disabled = true;
    owner.disabled = true;
  }

  if (recordModule === 'processes') {
    const savedTemplate = existing?.documentTemplateSnapshot;
    const templateOptions = documentTemplateOptions(existing?.documentTemplateId || '', true);
    const savedTemplateOption = savedTemplate && !templateOptions.includes(`value="${esc(savedTemplate.id)}"`)
      ? `<option value="${esc(savedTemplate.id)}" selected>${esc(savedTemplate.title)} · gespeicherte Prozessversion</option>`
      : '';
    const templateField = document.createElement('div');
    templateField.className = 'wide process-template-field';
    templateField.innerHTML = `<label>Dokumentvorlage für Einreichungen<select name="documentTemplateId"><option value="">— Keine Dokumentvorlage —</option>${templateOptions}${savedTemplateOption}</select></label><span class="muted">Die Vorlage wird beim Starten mit passenden Antworten befüllt. Formularschritte bleiben separat konfigurierbar.</span>`;
    const templatePreviewButton = document.createElement('button');
    templatePreviewButton.type = 'button';
    templatePreviewButton.textContent = 'Vorlage vorschauen';
    templatePreviewButton.onclick = () => previewDocumentTemplate(templateField.querySelector('select').value);
    templateField.appendChild(templatePreviewButton);
    form.querySelector('.actions').before(templateField);

    const autoOpenForm = !existing && createProcessFormAfterSave;
    createProcessFormAfterSave = false;
    const builderButton = document.createElement('button');
    builderButton.type = 'button';
    builderButton.textContent = existing?.processFormSteps?.length ? 'Formular bearbeiten' : 'Formular erstellen';
    builderButton.onclick = () => existing
      ? openProcessFormBuilder(existing.id)
      : saveProcessAndBuildForm();
    form.querySelector('.actions').insertBefore(builderButton, form.querySelector('.actions').firstChild);
    const originalSubmit = form.onsubmit;
    form.onsubmit = event => {
      const openBuilder = autoOpenForm || form.dataset.openProcessBuilder === 'true';
      delete form.dataset.openProcessBuilder;
      const templateId = templateField.querySelector('select').value;
      const template = documentTemplates().find(item => item.id === templateId);
      const savedSnapshot = existing?.documentTemplateSnapshot?.id === templateId
        ? existing.documentTemplateSnapshot
        : null;
      if (templateId && !isPublishedWorkspaceItem(template) && !savedSnapshot) {
        event.preventDefault();
        toast('Bitte eine veröffentlichte Dokumentvorlage auswählen.');
        return;
      }
      originalSubmit.call(form, event);
      const savedProcess = existing || db.records[db.records.length - 1];
      if (savedProcess?.module === 'processes') {
        savedProcess.documentTemplateSnapshot = template
          ? { id: template.id, title: template.title, content: template.content || template.notes || '' }
          : savedSnapshot;
        window.save(`Dokumentvorlage für Prozess gespeichert: ${savedProcess.id}`);
      }
      if (openBuilder && savedProcess?.module === 'processes') openProcessFormBuilder(savedProcess.id);
    };
  }

  if (!tier3Manager() && !existing && ['applications', 'cases', 'documents'].includes(recordModule)) {
    form.querySelector('[name="status"]').value = 'In Prüfung';
    form.querySelector('[name="owner"]').value = 'Tier 3 Manager';
  }

  if (recordModule !== 'championship') return;

  const driverInput = form.querySelector('[name="driver"]');
  const eventInput = form.querySelector('[name="event"]');
  const titleInput = form.querySelector('[name="title"]');
  const driverLabel = driverInput.closest('label');
  const eventLabel = eventInput.closest('label');
  const drivers = db.records.filter(record =>
    record.module === 'drivers' && record.status !== 'Archiviert' &&
    !['Gesperrt', 'Entzogen'].includes(record.licenseStatus)
  );
  const races = db.records.filter(record => record.module === 'race' && record.status !== 'Archiviert');

  driverLabel.innerHTML = `Fahrer<select name="driver" required><option value="">— Fahrer auswählen —</option>${drivers.map(driver =>
    `<option value="${esc(driver.title)}" data-id="${esc(driver.id)}" data-team="${esc(driver.team || '')}" data-division="${esc(driver.division || '')}" ${driver.title === existing?.driver ? 'selected' : ''}>${esc(driver.title)}${driver.license ? ` · ${esc(driver.license)}` : ''}</option>`
  ).join('')}</select>`;
  eventLabel.innerHTML = `Rennveranstaltung<select name="event" required><option value="">— Rennen aus Race Operations auswählen —</option>${races.map(race =>
    `<option value="${esc(race.title)}" data-id="${esc(race.id)}" data-date="${esc(race.eventDate || '')}" ${race.id === existing?.raceId ? 'selected' : ''}>${esc(race.title)}${race.eventDate ? ` · ${esc(race.eventDate)}` : ''}</option>`
  ).join('')}</select>`;
  const hidden = document.createElement('input');
  hidden.type = 'hidden';
  hidden.name = 'raceId';
  form.querySelector('.actions').before(hidden);

  ['points', 'adjust'].forEach(name => {
    const input = form.querySelector(`[name="${name}"]`);
    if (input) input.closest('label').remove();
  });
  const position = form.querySelector('[name="position"]');
  position.min = '1';
  position.step = '1';
  position.required = true;
  position.closest('label').firstChild.textContent = 'Platzierung';
  const penalty = document.createElement('label');
  penalty.innerHTML = `Strafpunkte<input name="penaltyPoints" type="number" min="0" step="0.1" value="${esc(existing?.penaltyPoints ?? '')}">`;
  form.querySelector('.actions').before(penalty);
  const notes = form.querySelector('[name="notes"]');
  notes.closest('label').firstChild.textContent = 'Anmerkungen / Strafbegründung';

  const driverSelect = form.querySelector('[name="driver"]');
  const eventSelect = form.querySelector('[name="event"]');
  const syncEntry = () => {
    const driver = driverSelect.selectedOptions[0];
    const race = eventSelect.selectedOptions[0];
    hidden.value = race?.dataset.id || '';
    const driverRecord = drivers.find(item => item.id === driver?.dataset.id);
    const raceRecord = races.find(item => item.id === race?.dataset.id);
    if (driverRecord) {
      form.querySelector('[name="team"]').value = driverRecord.team || '';
      form.querySelector('[name="division"]').value = driverRecord.division || '';
    }
    if (raceRecord?.season) form.querySelector('[name="season"]').value = raceRecord.season;
    if (driver?.value && race?.value) titleInput.value = `${driver.value} – ${race.value}`;
  };
  driverSelect.addEventListener('change', syncEntry);
  eventSelect.addEventListener('change', syncEntry);
  if (existing?.title) titleInput.value = existing.title;
  syncEntry();
  $('modal').querySelector('.actions').insertAdjacentHTML('afterbegin',
    `<button type="button" onclick="$('modal').close();go('drivers')">Fahrer verwalten</button><button type="button" onclick="$('modal').close();go('race')">Rennen verwalten</button>`
  );
}

function championshipEntries() {
  return db.records.filter(record =>
    record.module === 'championship' &&
    record.type === 'Rennergebnis' &&
    record.status !== 'Archiviert' &&
    (!selectedChampionshipRace || record.raceId === selectedChampionshipRace)
  ).sort((a, b) => Number(a.position || 9999) - Number(b.position || 9999) || String(a.driver).localeCompare(String(b.driver)));
}

function championshipTable(rows) {
  const eventColumn = selectedChampionshipRace ? '' : '<th>Veranstaltung</th>';
  return `<div class="tablewrap"><table><thead><tr><th>Platz</th><th>Fahrer</th>${eventColumn}<th>Team</th><th>Strafpunkte</th><th>Anmerkung</th><th>Aktion</th></tr></thead><tbody>${rows.map(record =>
    `<tr><td><strong>${esc(record.position || '—')}</strong></td><td>${esc(record.driver || record.title)}</td>${selectedChampionshipRace ? '' : `<td>${esc(db.records.find(race => race.id === record.raceId)?.title || record.event || '—')}</td>`}<td>${esc(record.team || '—')}</td><td>${esc(record.penaltyPoints ?? '—')}</td><td>${esc(record.notes || '—')}</td><td><button onclick="edit('${record.id}')">Bearbeiten</button></td></tr>`
  ).join('') || `<tr><td colspan="${selectedChampionshipRace ? 6 : 7}" class="muted">Für diese Veranstaltung gibt es noch keine Aufstellung.</td></tr>`}</tbody></table></div>`;
}

function renderChampionship() {
  const races = db.records.filter(record => record.module === 'race' && record.status !== 'Archiviert');
  const rows = championshipEntries();
  const selectedRace = races.find(record => record.id === selectedChampionshipRace);
  $('app').innerHTML = heading('Championship Management', 'Rennaufstellungen · Platzierungen und Strafpunkte · ohne Punktewertung')
    + '<div class="notice">Wähle die Veranstaltung aus Race Operations und trage die registrierten Fahrer, ihre Platzierung und Strafpunkte ein. Die Aufstellung ist zur Weitergabe an die zuständige Stelle vorgesehen; Punkte werden hier nicht berechnet.</div>'
    + tabs(['Aufstellung', 'Richtlinien', 'Verlauf'])
    + `<div class="panel"><div class="toolbar"><label style="max-width:480px">Rennveranstaltung<select id="championshipRace" onchange="selectedChampionshipRace=this.value;renderChampionship()"><option value="">Alle Veranstaltungen</option>${races.map(race => `<option value="${esc(race.id)}" ${race.id === selectedChampionshipRace ? 'selected' : ''}>${esc(race.title)}${race.eventDate ? ` · ${esc(race.eventDate)}` : ''}</option>`).join('')}</select></label><div><button onclick="printChampionship()">Aufstellung als PDF / Drucken</button> <button class="primary" onclick="edit(null,'championship')">+ Fahrerplatzierung</button></div></div><p class="muted">${selectedRace ? `${esc(selectedRace.title)} · ${esc(selectedRace.eventDate || 'Datum nicht angegeben')}` : 'Alle erfassten Veranstaltungen'}</p>${championshipTable(rows)}</div>`
    ;
  if (tab === 'Richtlinien') $('app').insertAdjacentHTML('beforeend', register(db.records.filter(record => record.module === 'guidelines' && (!record.relatedModule || record.relatedModule === 'championship') && record.status !== 'Archiviert')));
  if (tab === 'Verlauf') $('app').insertAdjacentHTML('beforeend', logView());
}

function printChampionship() {
  const rows = championshipEntries();
  if (!rows.length) {
    toast('Für den PDF-Export gibt es keine Einträge.');
    return;
  }
  const race = db.records.find(record => record.id === selectedChampionshipRace);
  const title = race?.title || 'Championship-Aufstellung';
  const printEventColumn = selectedChampionshipRace ? '' : '<th>Veranstaltung</th>';
  $('printsheet').innerHTML = `<style>@media print{.submission{font:11pt/1.45 Arial,sans-serif;color:#17263a}.submission h1{font-size:23pt;color:#142d50}.submission .meta{color:#52657d;margin:8px 0 22px}.submission table{border-collapse:collapse;width:100%;white-space:normal}.submission th{background:#18365d;color:#fff;text-align:left;padding:10px}.submission td{padding:10px;border-bottom:1px solid #d5deea}.submission tr:nth-child(even){background:#f2f5fa}.submission .sign{margin-top:42px;display:flex;justify-content:space-between}}</style><div class="submission"><h1>ZFC | IMS · Championship-Aufstellung</h1><h2>${esc(title)}</h2><div class="meta">Saison: ${esc(rows[0].season || race?.season || '—')} · Division: ${esc(rows[0].division || '—')} · Erstellt: ${esc(today())}<br>Einreichung zur Prüfung und Übernahme in die offiziellen Standings. Diese Aufstellung enthält keine Punktewertung.</div><table><thead><tr><th>Platz</th><th>Fahrer</th>${printEventColumn}<th>Team</th><th>Strafpunkte</th><th>Anmerkungen</th></tr></thead><tbody>${rows.map(record => `<tr><td>${esc(record.position || '—')}</td><td>${esc(record.driver || record.title)}</td>${selectedChampionshipRace ? '' : `<td>${esc(db.records.find(item => item.id === record.raceId)?.title || record.event || '—')}</td>`}<td>${esc(record.team || '—')}</td><td>${esc(record.penaltyPoints ?? '—')}</td><td>${esc(record.notes || '—')}</td></tr>`).join('')}</tbody></table><div class="sign"><span>Eingereicht von: ____________________</span><span>Prüfung / Freigabe: ____________________</span></div></div>`;
  window.print();
}

function openChampionshipRace(id) {
  selectedChampionshipRace = id;
  go('championship');
}

function addChampionshipEntry() {
  edit(null, 'championship');
}

function raceResultsPanel() {
  const races = db.records.filter(record => record.module === 'race' && record.status !== 'Archiviert');
  if (!races.length) return '';
  return `<div class="panel"><h2>Championship-Aufstellungen zu den Rennen</h2><div class="tablewrap"><table><thead><tr><th>Veranstaltung</th><th>Datum</th><th>Aufstellungen</th><th></th></tr></thead><tbody>${races.map(race => {
    const count = db.records.filter(record => record.module === 'championship' && record.raceId === race.id && record.status !== 'Archiviert').length;
    return `<tr><td>${esc(race.title)}</td><td>${esc(race.eventDate || '—')}</td><td>${count}</td><td><button onclick="openChampionshipRace('${race.id}')">Aufstellung öffnen</button></td></tr>`;
  }).join('')}</tbody></table></div></div>`;
}

function publicResources(module) {
  return db.records.filter(record =>
    record.module === module &&
    !(module === 'documents' && record.type === 'Tier-2-Formular') &&
    !(module === 'documents' && record.type === 'Vorlage') &&
    record.confidentiality === 'Öffentlich' &&
    ['Genehmigt', 'Abgeschlossen'].includes(record.status)
  ).sort((a, b) => String(b.updated || b.created || '').localeCompare(String(a.updated || a.created || '')));
}

function downloadResource(id) {
  const record = db.records.find(item => item.id === id);
  if (!record) {
    toast('Dokument nicht gefunden.');
    return;
  }
  const content = record.content || record.notes || record.steps || record.requirements || 'Kein Dokumentinhalt hinterlegt.';
  const html = `<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(record.title)}</title><style>body{font:16px/1.6 Arial,sans-serif;max-width:850px;margin:50px auto;padding:0 24px;color:#192638}h1{color:#18365d}small{color:#607086}article{white-space:pre-wrap;margin-top:30px}</style><h1>${esc(record.title)}</h1><small>${esc(record.id)} · ${esc(record.type)} · Version ${esc(record.version || '1.0')} · ${esc(today())}</small><article>${esc(content)}</article></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${record.id}.html`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function publicResourceTable(records) {
  return `<div class="tablewrap"><table><thead><tr><th>Titel</th><th>Kategorie</th><th>Referenz</th><th>Zuletzt aktualisiert</th><th></th></tr></thead><tbody>${records.map(record =>
    `<tr><td><strong>${esc(record.title)}</strong></td><td>${esc(record.type)}</td><td>${esc(record.id)}</td><td>${esc(record.updated || record.created ? new Date(record.updated || record.created).toLocaleDateString('de-DE') : '—')}</td><td>${record.module === 'guidelines' ? `<button class="primary" onclick="openGuidelinePreview('${record.id}')">Richtlinie öffnen</button>` : `<button onclick="printRecord('${record.id}')">Öffnen / PDF</button> <button onclick="downloadResource('${record.id}')">Herunterladen</button>`}</td></tr>`
  ).join('') || '<tr><td colspan="5" class="muted">Derzeit sind keine öffentlichen Inhalte freigegeben.</td></tr>'}</tbody></table></div>`;
}

function startPortalProcess(module) {
  pendingProcessId = $('portalProcess').value;
  edit(null, module);
}

function tier2Notice() {
  return '<div class="notice">Hier findest du von Tier-3-Managern freigegebene Inhalte. Neue Einreichungen werden zur Bearbeitung an Tier 3 übermittelt. Daten und Freigaben werden zwischen angemeldeten Geräten synchronisiert.</div>';
}

function tier2DocumentList() {
  const documents = publicResources('documents').filter(record =>
    !tier2DocumentQuery || JSON.stringify(record).toLowerCase().includes(tier2DocumentQuery.toLowerCase())
  );
  return `<div class="toolbar"><input style="max-width:420px" placeholder="Dokumente nach Titel, Kategorie oder Referenz durchsuchen" value="${esc(tier2DocumentQuery)}" oninput="tier2DocumentQuery=this.value;document.getElementById('tier2DocumentRows').innerHTML=tier2DocumentTable()"></div><div id="tier2DocumentRows">${tier2DocumentTable(documents)}</div>`;
}

function tier2DocumentTable(records = publicResources('documents').filter(record =>
  !tier2DocumentQuery || JSON.stringify(record).toLowerCase().includes(tier2DocumentQuery.toLowerCase())
)) {
  return `<div class="tablewrap"><table><thead><tr><th>Dokument</th><th>Kategorie</th><th>Version</th><th>Aktualisiert</th><th>Aktion</th></tr></thead><tbody>${records.map(record =>
    `<tr><td><strong>${esc(record.title)}</strong><br><span class="muted">${esc(record.id)}</span></td><td>${esc(record.type)}</td><td>${esc(record.version || '—')}</td><td>${esc(record.updated || record.created ? new Date(record.updated || record.created).toLocaleDateString('de-DE') : '—')}</td><td><button onclick="printRecord('${record.id}')">Öffnen / PDF</button> <button onclick="downloadResource('${record.id}')">Herunterladen</button></td></tr>`
  ).join('') || '<tr><td colspan="5" class="muted">Noch keine Dokumente von Tier 3 Managern öffentlich freigegeben.</td></tr>'}</tbody></table></div>`;
}

function quickLayout(id) {
  return quickLayouts.find(layout => layout.id === id);
}

function quickLayoutSvg(layoutId) {
  const layout = quickLayout(layoutId);
  if (!layout) return '';
  let detail = '<rect x="17" y="46" width="102" height="4" rx="2" fill="#d9e1eb"/><rect x="17" y="59" width="84" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="75" width="102" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="84" width="95" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="103" width="102" height="30" rx="2" fill="#f3f6fa"/><rect x="17" y="143" width="43" height="3" rx="1.5" fill="#d9e1eb"/>';
  if (layout.kind === 'certificate') detail = '<rect x="11" y="22" width="114" height="143" rx="4" fill="none" stroke="#c6a85c" stroke-width="2"/><circle cx="68" cy="72" r="13" fill="#f2e7c8" stroke="#c6a85c" stroke-width="2"/><path d="M47 98h42M39 108h58M48 119h40M52 145h32" stroke="#d7c58d" stroke-width="3"/>';
  if (layout.kind === 'table' || layout.kind === 'finance') detail = '<rect x="17" y="48" width="102" height="77" fill="#fff" stroke="#cbd5e1"/><path d="M17 61h102M17 77h102M17 93h102M17 109h102M51 48v77M89 48v77" stroke="#cbd5e1"/><rect x="17" y="48" width="102" height="13" fill="#eaf0f6"/><path d="M17 143h60M17 151h42" stroke="#d9e1eb" stroke-width="3"/>';
  if (layout.kind === 'checklist') detail = '<rect x="18" y="48" width="10" height="10" rx="2" fill="none" stroke="#78917b"/><path d="M35 53h75" stroke="#d9e1eb" stroke-width="3"/><rect x="18" y="69" width="10" height="10" rx="2" fill="none" stroke="#78917b"/><path d="M35 74h68" stroke="#d9e1eb" stroke-width="3"/><rect x="18" y="90" width="10" height="10" rx="2" fill="none" stroke="#78917b"/><path d="M35 95h77" stroke="#d9e1eb" stroke-width="3"/><rect x="18" y="111" width="10" height="10" rx="2" fill="none" stroke="#78917b"/><path d="M35 116h59" stroke="#d9e1eb" stroke-width="3"/>';
  if (layout.kind === 'memo' || layout.kind === 'announcement') detail = '<rect x="16" y="47" width="104" height="20" rx="2" fill="#f0f3f7"/><rect x="22" y="54" width="38" height="3" rx="1" fill="#b9c5d3"/><rect x="22" y="60" width="79" height="2" rx="1" fill="#d5dde6"/><rect x="17" y="79" width="98" height="3" rx="1" fill="#e5eaf0"/><rect x="17" y="88" width="88" height="3" rx="1" fill="#e5eaf0"/><rect x="17" y="108" width="102" height="22" rx="2" fill="#f4f6f9"/>';
  if (layout.kind === 'minutes') detail = '<circle cx="23" cy="55" r="5" fill="#dddaf0"/><path d="M36 53h76M36 59h61" stroke="#d9e1eb" stroke-width="3"/><circle cx="23" cy="79" r="5" fill="#dddaf0"/><path d="M36 77h72M36 83h58" stroke="#d9e1eb" stroke-width="3"/><circle cx="23" cy="103" r="5" fill="#dddaf0"/><path d="M36 101h76M36 107h65" stroke="#d9e1eb" stroke-width="3"/><rect x="17" y="122" width="102" height="17" fill="#f3f1fa"/>';
  if (layout.kind === 'case' || layout.kind === 'report' || layout.kind === 'audit') detail = '<rect x="17" y="47" width="102" height="21" rx="2" fill="#f1f3f6"/><path d="M23 54h38M23 61h78M17 79h102M17 89h92M17 99h97" stroke="#d8e0e9" stroke-width="3"/><rect x="17" y="111" width="102" height="25" fill="#f8f9fb" stroke="#e1e6ec"/><path d="M23 119h48M23 127h82" stroke="#d8e0e9" stroke-width="3"/>';
  if (layout.kind === 'agreement' || layout.kind === 'training') detail = '<rect x="17" y="48" width="102" height="4" rx="2" fill="#d9e1eb"/><rect x="17" y="62" width="93" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="71" width="98" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="80" width="84" height="3" rx="1.5" fill="#e5eaf0"/><rect x="17" y="105" width="42" height="22" rx="2" fill="#f3f6fa"/><rect x="76" y="105" width="42" height="22" rx="2" fill="#f3f6fa"/><path d="M19 143h39M78 143h39" stroke="#c7d1dc" stroke-width="2"/>';
  if (layout.kind === 'letter') detail = '<rect x="17" y="43" width="62" height="3" fill="#d9e1eb"/><rect x="17" y="53" width="45" height="15" rx="2" fill="#f1f4f8"/><rect x="76" y="80" width="43" height="4" fill="#d5dde6"/><rect x="17" y="91" width="102" height="3" fill="#e5eaf0"/><rect x="17" y="101" width="95" height="3" fill="#e5eaf0"/><rect x="17" y="111" width="102" height="3" fill="#e5eaf0"/><path d="M17 137h48" stroke="#b8c5d4" stroke-width="2"/>';
  if (layout.kind === 'application') detail = '<rect x="17" y="43" width="102" height="13" rx="2" fill="#eaf0f6"/><rect x="17" y="66" width="102" height="22" rx="2" fill="#f5f8fb" stroke="#d7e0eb"/><rect x="17" y="96" width="102" height="32" rx="2" fill="#f5f8fb" stroke="#d7e0eb"/><path d="M23 74h42M23 81h82M23 104h51M23 112h78M23 120h62" stroke="#bdcbd9" stroke-width="2"/>';
  if (layout.kind === 'decision') detail = '<rect x="17" y="43" width="102" height="24" rx="2" fill="#f0f1f4"/><rect x="23" y="50" width="55" height="3" fill="#b9c1cc"/><rect x="23" y="57" width="82" height="3" fill="#d1d6de"/><rect x="17" y="77" width="102" height="30" rx="2" fill="#edf2f7"/><path d="M24 86h68M24 94h87M24 101h55M17 126h102" stroke="#bdc7d3" stroke-width="2"/>';
  if (layout.kind === 'memo') detail = '<rect x="17" y="43" width="102" height="27" rx="2" fill="#edf2f5"/><path d="M23 51h34M23 59h70M23 66h52M17 81h102M17 91h93M17 101h98M17 111h83" stroke="#c8d3dc" stroke-width="2"/><rect x="17" y="125" width="35" height="8" rx="2" fill="#e6edf1"/>';
  if (layout.kind === 'report') detail = '<rect x="17" y="43" width="102" height="18" fill="#f4ecea"/><circle cx="24" cy="74" r="4" fill="#d8a39c"/><path d="M24 78v32M34 73h79M34 82h69M34 94h80M34 103h63M17 120h102M17 129h90" stroke="#d7c6c3" stroke-width="2"/>';
  if (layout.kind === 'minutes') detail = '<rect x="17" y="43" width="102" height="16" fill="#f0eef7"/><circle cx="24" cy="73" r="4" fill="#b8b2d0"/><path d="M35 72h76M35 79h59" stroke="#d0ccdf" stroke-width="2"/><circle cx="24" cy="96" r="4" fill="#b8b2d0"/><path d="M35 95h76M35 102h65" stroke="#d0ccdf" stroke-width="2"/><rect x="17" y="114" width="102" height="19" fill="#f7f6fa"/>';
  if (layout.kind === 'audit') detail = '<rect x="17" y="43" width="102" height="18" fill="#f1eee8"/><rect x="17" y="70" width="33" height="25" fill="#f7f5f0" stroke="#ded8ca"/><rect x="57" y="70" width="62" height="25" fill="#faf9f6" stroke="#ded8ca"/><rect x="17" y="103" width="102" height="28" fill="#f7f5f0" stroke="#ded8ca"/><path d="M22 78h21M62 78h45M22 86h23M62 86h49M22 111h76M22 119h84" stroke="#cfc8b7" stroke-width="2"/>';
  if (layout.kind === 'certificate') detail = '<rect x="11" y="22" width="114" height="143" rx="4" fill="#fffdf7" stroke="#c6a85c" stroke-width="2"/><circle cx="68" cy="76" r="16" fill="#f7efdb" stroke="#c6a85c" stroke-width="2"/><path d="M39 103h58M32 113h72M42 124h52M50 145h36" stroke="#d7c58d" stroke-width="3"/>';
  if (layout.kind === 'agreement') detail = '<rect x="17" y="43" width="102" height="18" fill="#edf1f5"/><path d="M17 72h102M17 81h92M17 90h98M17 99h82" stroke="#d5dde5" stroke-width="2"/><rect x="17" y="111" width="45" height="24" fill="#f5f7f9" stroke="#cbd5df"/><rect x="74" y="111" width="45" height="24" fill="#f5f7f9" stroke="#cbd5df"/>';
  if (layout.kind === 'finance') detail = '<rect x="17" y="43" width="102" height="32" rx="3" fill="#eaf4ef"/><path d="M24 52h31M24 61h43M80 53h31M17 84h102M17 93h102M17 102h102M17 111h102" stroke="#bfd7ca" stroke-width="2"/><path d="M17 84v34M68 84v34M99 84v34M119 84v34" stroke="#bfd7ca" stroke-width="1"/>';
  if (layout.kind === 'checklist') detail = '<rect x="17" y="43" width="102" height="17" fill="#edf4ed"/><rect x="19" y="68" width="9" height="9" fill="#fff" stroke="#8ba58d"/><path d="M35 72h74" stroke="#d0dbd0" stroke-width="2"/><rect x="19" y="85" width="9" height="9" fill="#fff" stroke="#8ba58d"/><path d="M35 89h67" stroke="#d0dbd0" stroke-width="2"/><rect x="19" y="102" width="9" height="9" fill="#fff" stroke="#8ba58d"/><path d="M35 106h75M17 122h102" stroke="#d0dbd0" stroke-width="2"/>';
  if (layout.kind === 'announcement') detail = '<rect x="11" y="39" width="114" height="38" rx="3" fill="#eaf0f8"/><rect x="21" y="50" width="55" height="4" fill="#a9bbd0"/><rect x="21" y="60" width="85" height="3" fill="#c6d1de"/><path d="M17 91h102M17 101h92M17 111h98M17 121h75" stroke="#d9e1eb" stroke-width="2"/>';
  if (layout.kind === 'case') detail = '<rect x="17" y="43" width="102" height="33" fill="#f3eef3" stroke="#ddd0dc"/><path d="M24 51h46M24 59h82M24 68h62M17 86h102M17 96h92M17 106h98" stroke="#d6cad5" stroke-width="2"/><rect x="17" y="117" width="102" height="18" fill="#f8f6f8"/>';
  if (layout.kind === 'training') detail = '<circle cx="68" cy="60" r="15" fill="#e7f2f2" stroke="#7eaeb0" stroke-width="2"/><path d="M59 60l6 6 13-14" fill="none" stroke="#4d8588" stroke-width="3"/><rect x="23" y="85" width="90" height="18" fill="#edf5f5"/><path d="M30 93h75M24 115h88M35 125h66M50 145h36" stroke="#c5dcdc" stroke-width="2"/>';
  return `<svg viewBox="0 0 136 178" role="img" aria-label="Layoutvorschau: ${esc(layout.name)}" class="layout-thumbnail"><rect x="3" y="3" width="130" height="172" rx="5" fill="#fff" stroke="#d7dee8"/><rect x="3" y="3" width="130" height="8" rx="4" fill="${layout.accent}"/><rect x="16" y="22" width="30" height="10" rx="2" fill="#e8edf3"/><rect x="91" y="22" width="27" height="7" rx="2" fill="#f1f4f7"/>${detail}<path d="M17 159h102" stroke="${layout.accent}" stroke-opacity=".35" stroke-width="2"/></svg>`;
}

function quickDocumentCss() {
  return `.quick-document{--accent:#18365d;background:#fff;color:#1b2737;box-sizing:border-box;width:min(100%,800px);min-height:820px;margin:0 auto;padding:54px 60px;font:14px/1.65 Arial,sans-serif;border-top:9px solid var(--accent);box-shadow:0 6px 24px #17263a1c}.quick-document *{box-sizing:border-box}.quick-document .qd-brand{display:flex;justify-content:space-between;align-items:center;color:#526174;font-size:11px;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #dfe5ec;padding-bottom:14px}.quick-document .qd-mark{font-size:20px;font-weight:800;color:var(--accent);letter-spacing:2px}.quick-document h1{font-size:25px;line-height:1.2;color:#1b2737;margin:30px 0 20px}.quick-document .qd-category{color:var(--accent);font-size:11px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase}.quick-document .qd-meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:15px;background:#f4f6f9;margin:20px 0}.quick-document .qd-meta span{display:block;color:#758194;font-size:10px;text-transform:uppercase}.quick-document .qd-content{white-space:pre-wrap;min-height:250px;margin-top:24px}.quick-document .qd-signatures{display:flex;gap:40px;margin-top:65px}.quick-document .qd-signatures div{flex:1;border-top:1px solid #9aa7b6;padding-top:8px;color:#667487;font-size:11px}.quick-document footer{margin-top:42px;padding-top:12px;border-top:1px solid #dfe5ec;color:#718096;font-size:10px;display:flex;justify-content:space-between}.quick-document.layout-certificate{border:6px double var(--accent);text-align:center;padding:64px}.quick-document.layout-certificate .qd-meta{display:block;background:transparent}.quick-document.layout-certificate .qd-title{font:30px Georgia,serif}.quick-document.layout-certificate .qd-content{min-height:160px}.quick-document.layout-memo .qd-meta,.quick-document.layout-announcement .qd-meta{border-left:5px solid var(--accent)}.quick-document.layout-case .qd-meta,.quick-document.layout-audit .qd-meta{border:1px solid #dfe5ec;background:#fff}.quick-document.layout-checklist .qd-content{border-left:3px solid var(--accent);padding-left:18px}.quick-document.layout-table .qd-content,.quick-document.layout-finance .qd-content{border:1px solid #dfe5ec;padding:18px}.quick-document.layout-minutes h1{border-bottom:3px solid var(--accent);padding-bottom:12px}@media print{.quick-document{width:auto;min-height:250mm;margin:0;padding:16mm;box-shadow:none}.quick-document.layout-certificate{padding:20mm}.quick-document .qd-content{min-height:120mm}}`;
}

const baseQuickDocumentCss = quickDocumentCss;
quickDocumentCss = () => baseQuickDocumentCss() + `.quick-document .qd-field-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;margin:20px 0}.quick-document .qd-field{min-height:58px;padding:10px 12px;border:1px solid #dfe5ec;overflow-wrap:anywhere}.quick-document .qd-field:nth-child(odd){background:#f7f9fb}.quick-document .qd-field strong{display:block;margin-bottom:4px;color:#667487;font-size:9px;letter-spacing:.08em;text-transform:uppercase}.quick-document .qd-field-wide{grid-column:1/-1}.quick-document .qd-content{padding:16px;border-top:1px solid #dfe5ec}.quick-document .qd-signed{display:grid;gap:5px;max-width:290px;margin:44px 0 0 auto;padding:14px 0 0;border-top:1px solid #9aa7b6;color:#526174;font-size:11px}.quick-document .qd-signature-script{font:italic 30px cursive;color:#18365d}.quick-document .qd-signed small{color:#718096}.quick-document.layout-letter{border-top:0}.quick-document.layout-letter .qd-brand{padding:18px;background:#f4f6f9;border-bottom:3px solid var(--accent)}.quick-document.layout-letter .qd-category{margin-top:35px}.quick-document.layout-letter .qd-meta{margin-top:24px;background:#fff;border-left:3px solid var(--accent)}.quick-document.layout-letter .qd-field-list{grid-template-columns:1fr}.quick-document.layout-application{border-left:14px solid var(--accent);border-top:0}.quick-document.layout-application h1{padding-bottom:14px;border-bottom:2px solid #e6ebf0}.quick-document.layout-application .qd-field{border-left:4px solid var(--accent);margin-bottom:8px;background:#f6f8fb}.quick-document.layout-decision{border-top:18px solid #343d51}.quick-document.layout-decision .qd-category{padding:8px 12px;background:#eef0f4;color:#343d51}.quick-document.layout-decision h1{font-family:Georgia,serif;font-size:32px}.quick-document.layout-decision .qd-field-list{grid-template-columns:1fr}.quick-document.layout-decision .qd-field:first-child{background:#f1f3f6;border:2px solid var(--accent);font-weight:700}.quick-document.layout-memo{border-top:0;border-left:12px solid var(--accent);padding-top:34px}.quick-document.layout-memo .qd-meta{border-left:0;border-bottom:2px solid var(--accent)}.quick-document.layout-memo .qd-field-list{grid-template-columns:1fr 1fr}.quick-document.layout-report{border-top:14px solid #273547}.quick-document.layout-report .qd-category{color:#a3483f}.quick-document.layout-report .qd-field-list{grid-template-columns:1fr}.quick-document.layout-report .qd-field{border:0;border-left:3px solid #d4a19b;margin:0 0 10px;background:#fbf6f5}.quick-document.layout-table .qd-brand{padding:12px 16px;background:#e9f2ee;color:#315b4a}.quick-document.layout-table .qd-field-list{grid-template-columns:repeat(2,minmax(0,1fr));border:1px solid #b9d1c5}.quick-document.layout-table .qd-field{border-color:#d2e0d8}.quick-document.layout-table .qd-field:nth-child(odd){background:#eef5f1}.quick-document.layout-minutes{border-top:0}.quick-document.layout-minutes .qd-brand{border-bottom:4px double var(--accent)}.quick-document.layout-minutes .qd-field-list{grid-template-columns:1fr}.quick-document.layout-minutes .qd-field{border:0;border-bottom:1px solid #ddd9e8;padding-left:34px;position:relative}.quick-document.layout-minutes .qd-field:before{content:'•';position:absolute;left:12px;color:var(--accent);font-size:18px}.quick-document.layout-audit{border-top:14px solid #665634}.quick-document.layout-audit .qd-meta{border:1px solid #d9d2c3;background:#f7f5f0}.quick-document.layout-audit .qd-field-list{grid-template-columns:1fr 2fr}.quick-document.layout-audit .qd-field{background:#faf9f6;border-color:#e4dfd4}.quick-document.layout-certificate{background:linear-gradient(135deg,#fffdf7,#f8f2df);outline:1px solid #c6a85c;outline-offset:-18px}.quick-document.layout-certificate .qd-brand{justify-content:center;border:0}.quick-document.layout-certificate .qd-field-list{grid-template-columns:1fr;text-align:center}.quick-document.layout-certificate .qd-field{border:0;background:transparent}.quick-document.layout-agreement{border-top:0;border-left:5px double var(--accent);border-right:5px double var(--accent)}.quick-document.layout-agreement .qd-field-list{grid-template-columns:1fr}.quick-document.layout-agreement .qd-field{border:0;border-bottom:1px solid #bbc6d0;background:transparent}.quick-document.layout-finance .qd-brand{border-bottom:2px solid #b6d2c3}.quick-document.layout-finance .qd-meta{background:#eaf4ef;border:1px solid #b9d5c7}.quick-document.layout-finance .qd-field-list{grid-template-columns:1fr 1fr}.quick-document.layout-finance .qd-field{background:#f2f8f4;border-color:#d3e4da}.quick-document.layout-checklist .qd-field-list{grid-template-columns:1fr}.quick-document.layout-checklist .qd-field{border:0;border-bottom:1px solid #d6e0d5;background:#f5f8f4;padding:14px 16px}.quick-document.layout-checklist .qd-field:before{content:'☐';float:left;margin-right:10px;color:var(--accent)}.quick-document.layout-announcement{border-top:0;padding-top:28px}.quick-document.layout-announcement .qd-category{display:inline-block;padding:6px 10px;background:var(--accent);color:#fff}.quick-document.layout-announcement h1{padding:20px;background:#edf2f8;border-left:8px solid var(--accent);font-size:32px}.quick-document.layout-announcement .qd-field-list{grid-template-columns:1fr}.quick-document.layout-case{border-top:0;padding-top:24px}.quick-document.layout-case .qd-brand{padding:12px;background:#f3eef3;border-left:8px solid var(--accent)}.quick-document.layout-case .qd-meta{border:1px solid #ddd0dc;background:#faf7fa}.quick-document.layout-case .qd-field-list{grid-template-columns:repeat(2,minmax(0,1fr))}.quick-document.layout-training{border-top:0;text-align:center;background:linear-gradient(180deg,#f3f9f9,#fff 40%)}.quick-document.layout-training .qd-brand{justify-content:center}.quick-document.layout-training .qd-field-list{grid-template-columns:repeat(2,minmax(0,1fr));text-align:left}.quick-document.layout-training .qd-field{background:#f4f9f9;border-color:#d0e3e3}@media(max-width:600px){.quick-document .qd-field-list,.quick-document.layout-audit .qd-field-list{grid-template-columns:1fr}.quick-document{padding:26px 18px;min-height:0}}@media print{.quick-document .qd-signed{break-inside:avoid}.quick-document.layout-certificate{outline-offset:-12mm}}`;

function quickDocumentMarkup(documentRecord) {
  const source = documentRecord.quickDocument || documentRecord;
  const layout = quickLayout(source.layoutId) || quickLayouts[0];
  const fieldValues = source.layoutFields || {};
  const signature = documentRecord.signature || source.signature;
  const fieldsMarkup = layout.fields.map(field => {
    const value = fieldValues[field.name];
    return value ? `<div class="qd-field ${field.type === 'textarea' ? 'qd-field-wide' : ''}"><strong>${esc(field.label)}</strong>${esc(value)}</div>` : '';
  }).join('');
  const signedMarkup = signature
    ? `<div class="qd-signed"><span class="qd-signature-script">${esc(signature.signedBy)}</span><strong>Unterschrieben</strong><small>${esc(new Date(signature.signedAt).toLocaleString('de-DE'))}</small></div>`
    : '<div class="qd-signatures"><div>Unterschrift / Freigabe</div><div>Datum</div></div>';
  return `<article class="quick-document layout-${layout.kind}" style="--accent:${layout.accent}"><div class="qd-brand"><span class="qd-mark">ZFC | IMS</span><span>ZENITH FORMULA CHAMPIONSHIP</span></div><p class="qd-category">${esc(layout.name)}</p><h1 class="${layout.kind === 'certificate' ? 'qd-title' : ''}">${esc(source.title)}</h1><div class="qd-meta"><div><span>Empfänger / Beteiligte</span>${esc(source.recipient || '—')}</div><div><span>Referenz</span>${esc(source.reference || documentRecord.id)}</div><div><span>Datum</span>${esc(source.date || today())}</div><div><span>Erstellt von</span>${esc(source.createdBy || db.viewRole)}</div></div>${fieldsMarkup ? `<div class="qd-field-list">${fieldsMarkup}</div>` : ''}<div class="qd-content">${esc(source.content || '')}</div>${signedMarkup}<footer><span>${esc(source.id)}</span><span>${documentRecord.id !== source.id ? `Application Center · ${esc(documentRecord.id)}` : ''} · ${esc(layout.name)}</span></footer></article>`;
}

function renderQuickDocsPage() {
  const history = [...(db.quickdocs || [])].sort((a, b) => String(b.created || '').localeCompare(String(a.created || '')));
  $('app').innerHTML = heading('Sofortdokumente', 'Professionelle Vorlagen ausfüllen und an Tier 3 zur Prüfung oder Unterschrift senden')
    + '<div class="notice">Nach dem Erstellen wird das Dokument im Application Center als Anfrage erfasst. Dort ist sichtbar, ob du Prüfung oder Unterschrift gewählt hast; die Leitung kann es mit oder ohne Unterschrift zurücksenden.</div>'
    + (selectedQuickLayout ? quickDocumentComposer() : `<div class="panel"><div class="toolbar"><div><h2>Dokumenttyp auswählen</h2><p class="muted">Jeder Typ hat passende Eingabefelder und ein eigenes Seitenlayout. Vorschau öffnen oder direkt ausfüllen.</p></div></div><div class="quick-layout-grid">${quickLayouts.map(layout => `<div class="panel quick-layout-card layout-card-${layout.kind}"><button class="layout-image-button" title="Vorschau ${esc(layout.name)}" onclick="previewQuickLayout('${layout.id}')">${quickLayoutSvg(layout.id)}</button><h3>${esc(layout.name)}</h3><p class="muted">${esc(layout.description)}</p><div class="actions"><button onclick="previewQuickLayout('${layout.id}')">Vorschau</button><button class="primary" onclick="selectQuickLayout('${layout.id}')">Ausfüllen</button></div></div>`).join('')}</div></div>`)
    + `<div class="panel"><h2>Zuletzt erstellte Sofortdokumente</h2>${history.length ? `<div class="tablewrap"><table><thead><tr><th>Dokument</th><th>Layout</th><th>Versand</th><th>Status</th><th>Erstellt</th><th></th></tr></thead><tbody>${history.slice(0, 10).map(item => `<tr><td>${esc(item.title)}</td><td>${esc(quickLayout(item.layoutId)?.name || 'Layout')}</td><td>${esc(item.transferModeLabel || 'Entwurf')}</td><td>${esc(db.records.find(record => record.id === item.applicationId)?.status || item.status || 'Entwurf')}</td><td>${esc(item.created ? new Date(item.created).toLocaleString('de-DE') : '—')}</td><td><button onclick="previewQuickDocument('${item.applicationId || item.id}')">Vorschau / PDF</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Noch keine Sofortdokumente erstellt.</p>'}</div>`;
  const form = $('quickDocumentForm');
  if (form) form.onsubmit = submitQuickDocument;
}

function quickDocumentFormField(field) {
  const name = `layout_${field.name}`;
  const required = field.required ? 'required' : '';
  const control = field.type === 'textarea'
    ? `<textarea name="${name}" ${required} placeholder="${esc(field.placeholder || '')}"></textarea>`
    : `<input name="${name}" type="${esc(field.type || 'text')}" ${required} placeholder="${esc(field.placeholder || '')}">`;
  return `<label class="${field.type === 'textarea' ? 'wide' : ''}">${esc(field.label)}${control}</label>`;
}

function quickDocumentComposer() {
  const layout = quickLayout(selectedQuickLayout);
  if (!layout) {
    selectedQuickLayout = '';
    return '';
  }
  return `<div class="panel"><div class="toolbar"><div><h2>${esc(layout.name)} ausfüllen</h2><p class="muted">${esc(layout.description)}</p></div><button onclick="selectedQuickLayout='';renderQuickDocsPage()">Dokumenttyp wechseln</button></div><div class="quick-composer-grid"><div class="panel quick-layout-preview-card"><h3>Seitenaufbau</h3>${quickLayoutSvg(layout.id)}<p class="muted">Vorschau im tatsächlichen Layout</p><button onclick="previewQuickLayout('${layout.id}')">Grosse Vorschau</button></div><form id="quickDocumentForm" class="panel" data-layout="${esc(layout.kind)}"><div class="formgrid"><label class="wide">Dokumenttitel *<input name="title" required placeholder="${esc(layout.name)}"></label><label>Empfänger / Beteiligte<input name="recipient"></label><label>Referenz<input name="reference"></label><label>Dokumentdatum<input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}"></label><label>Erstellt von<input name="createdBy" value="${esc(db.profile)}" readonly></label>${layout.fields.map(quickDocumentFormField).join('')}<label class="wide">Zusätzlicher Inhalt / Bemerkungen<textarea name="content" placeholder="Weitere Angaben für das Dokument"></textarea></label><fieldset class="wide quick-send-options"><legend>Wohin soll das Dokument gesendet werden?</legend><label><input type="radio" name="transferMode" value="review" checked> Zur Prüfung senden</label><label><input type="radio" name="transferMode" value="signature"> Zur Unterschrift senden</label><span class="muted">Das Application Center zeigt diese Versandart an.</span></fieldset></div><div class="actions"><button type="button" onclick="selectedQuickLayout='';renderQuickDocsPage()">Abbrechen</button><button class="primary" type="submit">Dokument erstellen und senden</button></div></form></div></div>`;
}

function selectQuickLayout(id) {
  if (!quickLayout(id)) return;
  selectedQuickLayout = id;
  renderQuickDocsPage();
}

function previewQuickLayout(id) {
  const layout = quickLayout(id);
  if (!layout) return;
  const previewRecord = {
    id: 'VORSCHAU',
    title: `Beispiel: ${layout.name}`,
    layoutId: layout.id,
    recipient: 'Beispielorganisation',
    reference: 'ZFC-IMS-2026-001',
    date: today(),
    createdBy: 'ZFC | IMS',
    content: 'Hier erscheint der ergänzende Dokumentinhalt. Die zusätzlichen Felder und die Gestaltung richten sich nach dem gewählten Dokumenttyp.',
    layoutFields: Object.fromEntries(layout.fields.map(field => [field.name, `Beispiel ${field.label.toLocaleLowerCase('de')}`]))
  };
  $('modal').innerHTML = `<style>${quickDocumentCss()}.layout-preview-page{background:#e9edf3;padding:20px}.layout-preview-page .quick-document{transform-origin:top center;max-width:680px}</style><div class="top"><div><h2>Layoutvorschau</h2><p class="muted">${esc(layout.name)} · ${esc(layout.description)}</p></div><button onclick="$('modal').close()">✕</button></div><div class="layout-preview-page">${quickDocumentMarkup(previewRecord)}</div><div class="actions"><button onclick="$('modal').close()">Schliessen</button><button class="primary" onclick="chooseQuickLayoutFromPreview('${layout.id}')">Dieses Layout verwenden</button></div>`;
  $('modal').showModal();
}

function chooseQuickLayoutFromPreview(id) {
  $('modal').close();
  selectQuickLayout(id);
}

function findQuickDocument(id) {
  return db.records.find(record =>
    record.type === 'Sofortdokument' &&
    (record.id === id || record.sourceQuickdocId === id || record.quickDocument?.id === id)
  ) || db.quickdocs.find(documentRecord => documentRecord.id === id || documentRecord.applicationId === id);
}

function submitQuickDocument(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const layout = quickLayout(selectedQuickLayout);
  if (!layout) {
    toast('Bitte zuerst ein Layout auswählen.');
    return;
  }
  if (!Number.isInteger(db.quickdocSeq)) db.quickdocSeq = 0;
  if (!Array.isArray(db.quickdocs)) db.quickdocs = [];
  const transferMode = data.transferMode === 'signature' ? 'signature' : 'review';
  const transferModeLabel = transferMode === 'signature' ? 'Zur Unterschrift' : 'Zur Prüfung';
  let id;
  let applicationId;
  try {
    id = `QCK-${new Date().getFullYear()}-${nextRandomSerialNumber('QCK')}`;
    applicationId = `APP-${new Date().getFullYear()}-${nextRandomSerialNumber('APP')}`;
  } catch (error) {
    toast(`Nummer konnte nicht vergeben werden: ${error.message}`);
    return;
  }
  const layoutFields = Object.fromEntries(layout.fields.map(field => [
    field.name,
    String(data[`layout_${field.name}`] || '').trim()
  ]));
  const created = now();
  const item = {
    title: String(data.title || '').trim(),
    recipient: String(data.recipient || '').trim(),
    reference: String(data.reference || '').trim(),
    date: data.date || '',
    content: String(data.content || '').trim(),
    layoutFields,
    layoutId: layout.id,
    createdBy: String(data.createdBy || db.profile).trim(),
    transferMode,
    transferModeLabel,
    status: 'In Prüfung',
    applicationId,
    created,
    id
  };
  const details = layout.fields
    .map(field => layoutFields[field.name] ? `${field.label}\n${layoutFields[field.name]}` : '')
    .filter(Boolean)
    .join('\n\n');
  const searchableContent = [details, item.content].filter(Boolean).join('\n\n');
  db.records.push({
    id: applicationId,
    module: 'applications',
    type: 'Sofortdokument',
    title: item.title,
    status: 'In Prüfung',
    confidentiality: 'Intern',
    owner: db.profile,
    submittedBy: db.profile,
    transferMode,
    transferModeLabel,
    sourceQuickdocId: item.id,
    quickDocument: item,
    documentContent: item.content,
    content: searchableContent,
    reference: item.reference || item.id,
    notes: `Sofortdokument ${item.transferModeLabel.toLocaleLowerCase('de')} gesendet · ${layout.name}`,
    created,
    updated: created
  });
  item.applicationId = applicationId;
  db.quickdocs.push(item);
  save(`Sofortdokument ${item.transferModeLabel.toLocaleLowerCase('de')} gesendet: ${applicationId}`);
  selectedQuickLayout = '';
  renderQuickDocsPage();
  previewQuickDocument(applicationId);
}

function previewQuickDocument(id) {
  const item = findQuickDocument(id);
  if (!item) {
    toast('Sofortdokument nicht gefunden.');
    return;
  }
  $('modal').innerHTML = `<style>${quickDocumentCss()}.quick-preview-wrap{background:#e9edf3;padding:20px}.quick-preview-wrap .quick-document{max-width:760px}</style><div class="top"><div><h2>PDF-Vorschau</h2><p class="muted">${esc(item.title)} · ${esc(item.id)}${item.transferModeLabel ? ` · ${esc(item.transferModeLabel)}` : ''}</p></div><button onclick="$('modal').close()">✕</button></div><div class="quick-preview-wrap">${quickDocumentMarkup(item)}</div><div class="actions"><button onclick="$('modal').close()">Schliessen</button><button class="primary" onclick="printQuickDocument('${item.id}')">Als PDF speichern / Drucken</button></div>`;
  $('modal').showModal();
}

function printQuickDocument(id) {
  const item = findQuickDocument(id);
  if (!item) {
    toast('Sofortdokument nicht gefunden.');
    return;
  }
  $('printsheet').innerHTML = `<style>${quickDocumentCss()}</style>${quickDocumentMarkup(item)}`;
  window.print();
}

function tier2Portal() {
  const guidelines = publicResources('guidelines');
  const documents = publicResources('documents');
  const processes = publicResources('processes');
  if (tier2Page === 'knowledgebase') return processKnowledgebasePage();
  if (tier2Page === 'guidelines') {
    return heading('Richtlinienbibliothek', 'Aktuelle, von Tier-3-Managern freigegebene Richtlinien')
      + tier2Notice()
      + `<div class="panel"><h2>Richtlinien und Vorgaben <span class="tag">${guidelines.length}</span></h2><p class="muted">Diese Liste aktualisiert sich mit den Richtlinien, die Tier-3-Manager als „Öffentlich“ kennzeichnen und freigeben.</p>${publicResourceTable(guidelines)}</div>`;
  }
  if (tier2Page === 'documents') {
    return heading('Dokumentenbibliothek', 'Live-Liste der durch Tier-3-Manager veröffentlichten Dokumente')
      + tier2Notice()
      + `<div class="panel"><h2>Freigegebene Dokumente <span class="tag">${documents.length}</span></h2><p class="muted">Neueste Aktualisierungen stehen zuerst. Suche, öffne oder lade eine freigegebene Version herunter.</p>${tier2DocumentList()}</div>`;
  }
  if (tier2Page === 'processes') {
    return heading('Prozesse ausführen', 'Einen freigegebenen Prozess starten und einreichen')
      + tier2Notice()
      + `<div class="grid">${processes.map(process => `<div class="panel"><h2>${esc(process.title)}</h2><p class="muted">${esc(process.notes || process.requirements || '')}</p><p>${process.processFormSteps?.length || 0} Formularschritt(e)</p>${process.processFormSteps?.length ? `<button class="primary" onclick="startProcessForm('${process.id}')">Prozessformular starten</button>` : `<button class="primary" onclick="startOpenProcessDocument('${process.id}')">Dokumentvorgang starten</button>`}<p><button onclick="openProcessKnowledgebase('${process.id}')">Prozess nachlesen</button></p></div>`).join('') || '<div class="panel">Derzeit sind keine Prozesse freigegeben.</div>'}</div>`
      + `<div class="panel"><h2>Allgemeine Einreichung</h2><p class="muted">Für Vorgänge ohne eigenes mehrstufiges Prozessformular.</p><div class="toolbar"><select id="portalProcess" style="max-width:520px"><option value="">— Öffentlichen Prozess auswählen —</option>${processes.map(record => `<option value="${esc(record.id)}">${esc(record.title)} (${esc(record.id)})</option>`).join('')}</select><div><button onclick="startPortalProcess('applications')">Antrag starten</button> <button onclick="startPortalProcess('cases')">Meldung / Verfahren starten</button></div></div></div>`;
  }
  if (tier2Page === 'forms') {
    return heading('Formulare & Einreichungen', 'Schnellzugriff für Dokumente, Anträge und Meldungen')
      + tier2Notice()
      + `<div class="panel"><h2>Prozessformulare</h2><p>Formulare, die Tier-3-Manager einem Prozess zugeordnet haben, findest du unter „Prozesse ausführen“. Mehrstufige Formulare lassen sich dort Schritt für Schritt ausfüllen.</p><button class="primary" onclick="go('portal-processes')">Zu den Prozessformularen</button></div>`
      + `<div class="grid"><div class="panel"><h2>Sofortdokument</h2><p>Erstelle ein formatiertes Dokument und öffne sofort die PDF-Vorschau – unabhängig von einer Prüfung.</p><button class="primary" onclick="go('portal-quickdocs')">Sofortdokument erstellen</button></div><div class="panel"><h2>Antrag stellen</h2><p>Ein allgemeiner Antrag wird an Tier 3 zur weiteren Bearbeitung übermittelt.</p><button class="primary" onclick="edit(null,'applications')">Antragsformular öffnen</button></div><div class="panel"><h2>Meldung einreichen</h2><p>Erstelle eine Meldung oder ein Verfahren für Tier 3.</p><button class="primary" onclick="edit(null,'cases')">Meldeformular öffnen</button></div><div class="panel"><h2>Dokument zur Prüfung</h2><p>Reiche ein Dokument zur offiziellen Prüfung durch Tier 3 ein.</p><button class="primary" onclick="edit(null,'documents')">Dokument einsenden</button></div></div>`;
  }
  return heading('Tier 2 Portal', 'Dein Zugang zu Richtlinien, Dokumenten und Prozessen')
    + tier2Notice()
    + `<div class="grid"><button class="panel" onclick="go('portal-guidelines')"><h2>Richtlinien</h2><span class="metric">${guidelines.length}</span><span class="muted">freigegeben</span></button><button class="panel" onclick="go('portal-documents')"><h2>Dokumente</h2><span class="metric">${documents.length}</span><span class="muted">freigegeben</span></button><button class="panel" onclick="go('portal-processes')"><h2>Prozesse</h2><span class="metric">${processes.length}</span><span class="muted">verfügbar</span></button></div>`
    + `<div class="panel"><div class="toolbar"><div><h2>Zuletzt veröffentlichte Dokumente</h2><p class="muted">Die aktuellste Tier-3-Freigabe erscheint zuerst.</p></div><button onclick="go('portal-documents')">Alle Dokumente ansehen</button></div>${tier2DocumentTable(documents.slice(0, 5))}</div>`
    + `<div class="panel"><h2>Schnellzugriff</h2><button onclick="go('portal-processes')">Prozess starten</button> <button onclick="go('portal-forms')">Formular öffnen</button></div>`;
}

let globalSearchQuery = '';

function nextRandomSerialNumber(prefix) {
  if (!window.crypto?.getRandomValues) throw new Error('Zufällige Nummern sind in diesem Browser nicht verfügbar.');
  const year = new Date().getFullYear();
  const existingIds = new Set([
    ...db.records.map(record => String(record.id)),
    ...db.records.flatMap(record => Array.isArray(record.caseDocuments)
      ? record.caseDocuments.map(documentRecord => String(documentRecord.id))
      : []),
    ...(db.quickdocs || []).map(record => String(record.id))
  ]);
  const lowerBound = 10_000_000_000_000n;
  const range = 80_000_000_000_000n;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const values = new Uint32Array(2);
    window.crypto.getRandomValues(values);
    const randomValue = (BigInt(values[0]) << 32n) | BigInt(values[1]);
    const serial = String(lowerBound + randomValue % range);
    if (!existingIds.has(`${prefix}-${year}-${serial}`)) return Number(serial);
  }
  throw new Error('Es konnte keine freie zufällige Nummer vergeben werden.');
}

function isGlobalSearchRecordVisible(record) {
  if (tier3Manager()) return true;

  const isOwner = window.isRemoteRecordOwner?.(record.id) ||
    (!window.isSupabaseAuthenticated?.() && record.owner === db.profile);
  const isAssigned = window.isRemoteAssignedRecord?.(record.id);

  if (tier2()) {
    if (['documents', 'guidelines', 'processes'].includes(record.module)) {
      return publicResources(record.module).some(item => item.id === record.id);
    }
    return isOwner || isAssigned;
  }

  if (['processes', 'guidelines'].includes(record.module)) {
    return record.status !== 'Archiviert' && !['Vertraulich', 'Restricted'].includes(record.confidentiality);
  }
  if (record.module === 'documents') {
    return record.status !== 'Archiviert' && !['Vertraulich', 'Restricted'].includes(record.confidentiality) &&
      !['Vorlage', 'Tier-2-Formular'].includes(record.type);
  }
  return isOwner || isAssigned;
}

function openGlobalSearchResult(id) {
  const record = db.records.find(item => item.id === id);
  if (!record || !isGlobalSearchRecordVisible(record)) {
    toast('Dieser Eintrag ist nicht verfügbar.');
    return;
  }
  if (record.module === 'processes') {
    if (record.status === 'Archiviert' && tier3Manager()) enhancedEdit(record.id);
    else openProcessKnowledgebase(record.id);
    return;
  }
  if (record.module === 'guidelines') {
    openGuidelinePreview(record.id);
    return;
  }
  if (['applications', 'cases'].includes(record.module)) {
    if (record.type === 'Sofortdokument') {
      if (tier3Manager() || window.isRemoteAssignedRecord?.(record.id)) openCaseFile(record.id);
      else previewQuickDocument(record.id);
      return;
    }
    if (tier3Manager() || window.isRemoteAssignedRecord?.(record.id)) {
      openCaseFile(record.id);
    } else if (record.module === 'applications' && record.type === 'Formulareingabe') {
      previewProcessSubmission(record.id);
    } else {
      enhancedEdit(record.id);
    }
    return;
  }
  if (record.module === 'documents') {
    const body = record.content || record.notes || record.requirements || record.steps || 'Kein Dokumentinhalt hinterlegt.';
    $('modal').innerHTML = `<div class="top"><div><h2>${esc(record.title)}</h2><p class="muted">${esc(record.type)} · ${esc(record.id)} · ${esc(record.status)}</p></div><button type="button" aria-label="Schliessen" onclick="$('modal').close()">✕</button></div><article class="panel" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(body)}</article><div class="actions"><button type="button" onclick="$('modal').close()">Schliessen</button><button type="button" onclick="downloadResource('${record.id}')">Herunterladen</button>${tier3Manager() ? `<button type="button" onclick="$('modal').close();edit('${record.id}')">Bearbeiten</button>` : ''}</div>`;
    if (!$('modal').open) $('modal').showModal();
    return;
  }
  enhancedEdit(record.id);
}

function renderGlobalSearch() {
  const terms = globalSearchQuery.toLocaleLowerCase('de').trim().split(/\s+/).filter(Boolean);
  const records = terms.length ? db.records
    .filter(isGlobalSearchRecordVisible)
    .map(record => {
      const searchable = JSON.stringify(record).toLocaleLowerCase('de');
      return { record, searchable, exact: String(record.id).toLocaleLowerCase('de') === globalSearchQuery.toLocaleLowerCase('de') };
    })
    .filter(({ searchable }) => terms.every(term => searchable.includes(term)))
    .sort((a, b) => Number(b.exact) - Number(a.exact) ||
      String(b.record.updated || b.record.created || '').localeCompare(String(a.record.updated || a.record.created || ''))) : [];

  const typeNames = { applications: 'Akte / Anfrage', cases: 'Akte', documents: 'Dokument', guidelines: 'Richtlinie', processes: 'Prozess' };
  const resultRows = records.map(({ record }) => {
    const type = typeNames[record.module] || label(record.module);
    const encodedId = encodeURIComponent(record.id).replace(/'/g, '%27');
    return `<article class="panel global-search-result"><div><span class="tag">${esc(type)}</span><h2>${esc(record.title)}</h2><p class="muted">${esc(record.id)} · ${esc(record.type || '')} · ${esc(record.status || '')}</p>${record.notes || record.content ? `<p>${esc(String(record.notes || record.content).slice(0, 220))}</p>` : ''}</div><button class="primary" onclick="openGlobalSearchResult(decodeURIComponent('${encodedId}'))">Öffnen</button></article>`;
  }).join('');

  return heading('Globale Suche', globalSearchQuery ? `${records.length} Treffer` : 'Suche nach Nummer, Akte, Richtlinie, Prozess oder Dokument')
    + `<div class="panel"><div class="toolbar"><input id="globalSearchInput" aria-label="Globale Suche" placeholder="Nummer, Aktenzeichen oder Suchbegriff eingeben" value="${esc(globalSearchQuery)}" onkeydown="if(event.key==='Enter'){globalSearchQuery=this.value.trim();$('global').value=globalSearchQuery;renderGlobalSearch()}"><button class="primary" onclick="globalSearchQuery=$('globalSearchInput').value.trim();$('global').value=globalSearchQuery;renderGlobalSearch()">Suchen</button></div>${globalSearchQuery ? resultRows || '<p class="muted">Keine passenden, für deine Rolle verfügbaren Einträge gefunden.</p>' : '<p class="muted">Du kannst nach einer Richtlinien- oder Prozessnummer, einem Aktenzeichen, einem Dokumenttitel oder Begriffen aus den Inhalten suchen.</p>'}</div>`;
}

window.searchAll = () => {
  globalSearchQuery = $('global').value.trim();
  current = 'search';
  nav();
  render();
};
if ($('global')) $('global').placeholder = 'Suche: Aktenzeichen, Richtlinien, Prozesse, Dokumente …';

function enhancedRender() {
  ensureRolePicker();
  if (current === 'search') {
    $('app').innerHTML = renderGlobalSearch();
    return;
  }
  if (current === 'case-file') {
    renderCaseFilePage().catch(error => {
      $('app').innerHTML = heading('Akte konnte nicht geladen werden', error.message);
    });
    return;
  }
  if (tier2()) {
    current = 'portal';
    $('side').classList.remove('open');
    if (tier2Page === 'quickdocs') {
      renderQuickDocsPage();
      return;
    }
    if (tier2Page === 'knowledgebase') {
      $('app').innerHTML = processKnowledgebasePage();
      return;
    }
    $('app').innerHTML = tier2Portal();
    return;
  }
  if (current === 'process-workspace') {
    $('app').innerHTML = processWorkspacePage();
    return;
  }
  if (current === 'process-knowledgebase') {
    $('app').innerHTML = processKnowledgebasePage();
    return;
  }
  if (current === 'championship') {
    renderChampionship();
    return;
  }
  if (current === 'quickdocs') {
    renderQuickDocsPage();
    return;
  }
  originalRender();
  if (current === 'documents') $('app').insertAdjacentHTML('beforeend', documentTemplatePanel());
  if (current === 'processes') {
    $('app').insertAdjacentHTML('beforeend', processFormManagementPanel());
    const createButton = $('app').querySelector('.top .primary');
    if (createButton) {
      createButton.textContent = '+ Prozess erstellen';
      createButton.onclick = createProcessWithForm;
    }
  }
  if (current === 'applications') $('app').insertAdjacentHTML('beforeend', processSubmissionReviewPanel());
  if (current === 'documents') {
    const actions = $('app').querySelector('.top');
    actions?.insertAdjacentHTML('beforeend', '<button onclick="openQuickDocs()">Sofortdokument erstellen</button>');
  }
  if (current === 'race') $('app').insertAdjacentHTML('beforeend', raceResultsPanel());
}

function enhancedModuleSelect(name, title, value) {
  const modules = Object.keys(cfg).filter(module => module !== 'teams');
  return `<label>${title}<select name="${name}"><option value="">—</option>${modules.map(module =>
    `<option value="${module}" ${module === value ? 'selected' : ''}>${esc(label(module))}</option>`
  ).join('')}</select></label>`;
}

function openQuickDocs() {
  go('quickdocs');
}

window.render = enhancedRender;
window.go = enhancedGo;
window.nav = enhancedNav;
window.edit = enhancedEdit;
window.dashboard = enhancedDashboard;
window.moduleSelect = enhancedModuleSelect;
window.printChampionship = printChampionship;
window.openChampionshipRace = openChampionshipRace;
window.addChampionshipEntry = addChampionshipEntry;
window.downloadResource = downloadResource;
window.startPortalProcess = startPortalProcess;
window.openCaseFile = openCaseFile;
window.createCaseDocument = createCaseDocument;
window.editCaseDocument = editCaseDocument;
window.signCaseDocument = signCaseDocument;
window.closeCaseFile = closeCaseFile;
window.assignCaseFile = id => window.assignCaseFileHandler?.(id);
window.releaseCaseFile = id => window.releaseCaseFileHandler?.(id);
window.downloadCaseDossierPdf = (id, documentId) => window.downloadCaseDossierPdfHandler?.(id, documentId);
window.previewDocumentTemplate = previewDocumentTemplate;
window.openGuidelinePreview = openGuidelinePreview;
window.renderChampionship = renderChampionship;
window.tier2DocumentTable = tier2DocumentTable;
window.saveProcessAndBuildForm = saveProcessAndBuildForm;
window.createProcessWithForm = createProcessWithForm;
window.openProcessFormBuilder = openProcessFormBuilder;
window.loadProcessFormTemplate = loadProcessFormTemplate;
window.addProcessFormStep = addProcessFormStep;
window.removeProcessFormStep = removeProcessFormStep;
window.addProcessFormField = addProcessFormField;
window.removeProcessFormField = removeProcessFormField;
window.toggleProcessFieldOptions = toggleProcessFieldOptions;
window.startProcessForm = startProcessForm;
window.openProcessKnowledgebase = openProcessKnowledgebase;
window.filterProcessKnowledgebase = filterProcessKnowledgebase;
window.previousProcessFormStep = previousProcessFormStep;
window.openProcessSubmissionEditor = openProcessSubmissionEditor;
window.previewProcessSubmission = previewProcessSubmission;
window.printProcessSubmissionDocument = printProcessSubmissionDocument;
window.openProcessSignatureDialog = openProcessSignatureDialog;
window.renderQuickDocsPage = renderQuickDocsPage;
window.previewQuickLayout = previewQuickLayout;
window.selectQuickLayout = selectQuickLayout;
window.chooseQuickLayoutFromPreview = chooseQuickLayoutFromPreview;
window.previewQuickDocument = previewQuickDocument;
window.printQuickDocument = printQuickDocument;
window.openQuickDocs = openQuickDocs;
const enhancementStyles = document.createElement('style');
enhancementStyles.textContent = '#rolePicker{width:auto;min-width:110px}.submission{max-width:100%}.quick-layout-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.quick-layout-card{margin:0}.quick-layout-card h3{margin-top:10px}.quick-layout-card p{min-height:44px}.layout-image-button{display:block;width:100%;padding:10px;background:#eef2f6;border:0}.layout-thumbnail{display:block;width:min(100%,160px);height:auto;margin:auto}.quick-layout-card .actions{justify-content:space-between}.quick-composer-grid{display:grid;grid-template-columns:minmax(180px,.7fr) minmax(0,2fr);gap:16px}.process-form-field{padding:14px}.quick-preview-wrap{max-height:65vh;overflow:auto}.process-workspace-list,.process-knowledgebase-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px}.process-workspace-card{margin:0}.process-workspace-card .actions{justify-content:flex-start}.process-knowledgebase-card{display:flex;flex-direction:column;gap:8px;text-align:left;width:100%;margin:0}.process-kb-content{max-height:68vh;overflow:auto}.process-kb-section{border-bottom:1px solid var(--line);padding:14px 0}.process-kb-section h3{margin-bottom:8px}.process-kb-section li{margin:5px 0}.quick-document.layout-letter .qd-brand{border-bottom:3px solid var(--accent)}.quick-document.layout-application .qd-meta{border-top:3px solid var(--accent)}.quick-document.layout-decision h1{padding-left:14px;border-left:5px solid var(--accent)}.quick-document.layout-report .qd-content{border-left:3px solid var(--accent);padding-left:16px}.quick-document.layout-agreement .qd-signatures{margin-top:100px}.quick-document.layout-training .qd-meta{border-bottom:2px solid var(--accent)}.quick-document.layout-finance .qd-meta{background:#f1f7f4}.quick-document.layout-announcement h1{background:#f1f5fa;padding:16px}.quick-document.layout-audit .qd-category{border-bottom:1px solid var(--accent);padding-bottom:8px}.quick-document.layout-case .qd-category{font-weight:800}.quick-document.layout-table .qd-category{border-bottom:2px solid var(--accent);padding-bottom:8px}.quick-document.layout-checklist .qd-signatures{margin-top:100px}@media(max-width:800px){.quick-composer-grid{grid-template-columns:1fr}}';
enhancementStyles.textContent += '.case-file-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:1px;overflow:hidden;margin:18px 0 22px;border:1px solid var(--line);border-radius:12px;background:var(--line)}.case-file-summary>div{display:grid;align-content:center;gap:5px;min-height:90px;padding:14px 16px;background:var(--panel)}.case-file-summary .case-file-mark{background:linear-gradient(135deg,#102b43,#1b5264);color:#fff}.case-file-mark span{font-size:10px;letter-spacing:2px;color:#8cebe4}.case-file-mark strong{font-size:16px;overflow-wrap:anywhere}.case-file-assign{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.case-file-assign select{max-width:420px}.case-file-form .actions{justify-content:flex-start}.case-file-attachments{display:grid;gap:8px}.case-file-attachment{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--line);border-radius:9px}.case-file-attachment>div{display:grid;gap:4px;overflow-wrap:anywhere}.case-file-upload{display:inline-flex!important;align-items:center;width:auto!important;padding:9px 13px;border-radius:7px;background:var(--accent);color:white!important;font-size:13px!important;font-weight:650;cursor:pointer}.case-file-timeline{display:grid;gap:0;margin-top:20px}.case-file-journal{position:relative;display:grid;grid-template-columns:16px 1fr;gap:10px;padding:0 0 18px}.case-file-dot{width:9px;height:9px;margin-top:5px;border-radius:50%;background:#50cfc5;box-shadow:0 0 0 4px color-mix(in srgb,#50cfc5 16%,transparent)}.case-file-journal>div{display:grid;gap:4px}.case-file-journal p{margin:4px 0 0;white-space:pre-wrap}.template-preview{white-space:pre-wrap;max-height:60vh;overflow:auto;padding:28px}.case-file-form textarea{min-height:100px}@media(max-width:700px){.case-file-attachment{align-items:flex-start;flex-direction:column}.case-file-assign select{max-width:none}}';
enhancementStyles.textContent += '.signature-complete{background:#187b50!important;border-color:#187b50!important;color:#fff!important;opacity:1!important;cursor:default!important;box-shadow:0 0 0 3px rgba(24,123,80,.15)}';
enhancementStyles.textContent += '.case-file-documents{display:grid;gap:14px}.case-file-document{padding:18px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--panel) 95%,var(--accent))}.case-file-document-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}.case-file-document-heading>div{display:grid;gap:4px}.case-file-document-content{margin-top:16px;padding:14px;border-radius:8px;background:var(--panel);white-space:pre-wrap;overflow-wrap:anywhere;min-height:70px}.case-file-document .actions{justify-content:flex-start}@media(max-width:700px){.case-file-document-heading{display:grid}}';
enhancementStyles.textContent += `@media(max-width:900px){aside{width:min(280px,86vw);transform:translateX(-105%);transition:transform .22s ease;box-shadow:none}aside.open{transform:translateX(0);box-shadow:16px 0 42px rgba(2,12,25,.35)}main{margin-left:0}.mobile{display:block}header{padding:10px 16px;flex-wrap:wrap;gap:8px}header input{max-width:none;min-width:120px;flex:1 1 200px}.content{padding:22px}}@media(max-width:600px){header{gap:6px;padding:8px}header button{min-height:40px;padding:8px 10px;font-size:12px}header #rolePicker{order:-1;max-width:100%;min-height:40px}header #global{order:1;flex:1 1 145px;min-width:0;font-size:13px;padding:9px}header #global+button{order:2}header #global+button+button{order:3}header #global+button+button+button{order:4}#supabaseLogout,#supabaseLoginButton{flex:0 0 auto}.content{padding:14px 12px}.content h1{font-size:25px;line-height:1.2}.content h2{font-size:18px}.panel{padding:14px;margin-bottom:12px;border-radius:10px}.grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:10px;margin:14px 0}.metric{font-size:25px}.top,.toolbar{align-items:flex-start;gap:8px;margin-bottom:14px}.top>div:first-child,.toolbar>div:first-child{min-width:0;max-width:100%}.top h1{overflow-wrap:anywhere}.formgrid{grid-template-columns:minmax(0,1fr);gap:10px}.wide{grid-column:1/-1}input,select,textarea{min-height:42px;padding:9px;font-size:16px}textarea{min-height:100px}.actions{justify-content:stretch;gap:7px}.actions button{flex:1 1 auto;min-height:42px;white-space:normal}.tablewrap{max-width:100%;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}table{min-width:max-content}th,td{padding:9px 8px}td button{min-height:38px;white-space:nowrap}.tabs{gap:6px;margin:14px 0}.tabs button{padding:8px 11px}.notice{padding:10px;margin-bottom:12px}dialog#modal{width:calc(100vw - 16px);max-width:800px;max-height:calc(100dvh - 16px);padding:14px;margin:auto;border-radius:12px}dialog#modal .top{align-items:center}dialog#modal .top>div{min-width:0}dialog#modal .top h2{overflow-wrap:anywhere}.editor{min-height:220px;padding:14px}.case-file-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.case-file-summary>div{min-height:76px;padding:10px}.case-file-document{padding:12px}.case-file-document-content{padding:11px}.case-file-assign{display:grid;grid-template-columns:minmax(0,1fr)}.case-file-assign select{max-width:none}.assignment-actions{min-width:0;grid-template-columns:minmax(0,1fr)}.assignment-actions button{white-space:normal}.guideline-reader{padding:14px!important;max-height:65dvh!important}.guideline-reader-head h1{font-size:22px!important}.quick-composer-grid{grid-template-columns:minmax(0,1fr)}.quick-document{min-height:0!important;padding:24px 18px!important}.quick-document .qd-meta{grid-template-columns:minmax(0,1fr)!important}.quick-document .qd-signatures{gap:18px}.quick-preview-wrap,.layout-preview-page{padding:10px!important}#toast{left:12px;right:12px;bottom:12px;max-width:none;text-align:center}}@media(min-width:601px) and (max-width:900px){.content{padding:20px}.formgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:1/-1}.case-file-summary{grid-template-columns:repeat(3,minmax(0,1fr))}.assignment-actions{min-width:0;grid-template-columns:minmax(130px,1fr) auto}}`;
enhancementStyles.textContent += '.global-search-result{display:flex;align-items:center;justify-content:space-between;gap:14px}.global-search-result>div{min-width:0}.global-search-result h2{margin:10px 0 4px}.global-search-result p{overflow-wrap:anywhere}@media(max-width:600px){.global-search-result{align-items:stretch;flex-direction:column}.global-search-result>button{width:100%}}';
enhancementStyles.textContent += '.quick-send-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;padding:14px;border:1px solid var(--line);border-radius:9px}.quick-send-options legend{padding:0 6px;font-weight:700;color:var(--text)}.quick-send-options label{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);font-size:14px}.quick-send-options input{width:auto;min-height:0;margin:0;accent-color:var(--accent)}.quick-send-options .muted{grid-column:1/-1}.quick-layout-preview-card{align-self:start;text-align:center}.quick-layout-preview-card .layout-thumbnail{width:min(100%,220px)}.quick-layout-card{border-top:5px solid var(--accent)}.quick-layout-card .layout-image-button{border-radius:7px}.layout-card-letter{--accent:#18365d}.layout-card-application{--accent:#235b8e}.layout-card-decision{--accent:#4b536b}.layout-card-memo{--accent:#42677a}.layout-card-report{--accent:#9b493f}.layout-card-table{--accent:#2b5b4b}.layout-card-minutes{--accent:#57518a}.layout-card-audit{--accent:#6f5c34}.layout-card-certificate{--accent:#98752e}.layout-card-agreement{--accent:#375a75}.layout-card-finance{--accent:#28705d}.layout-card-checklist{--accent:#48724b}.layout-card-announcement{--accent:#275c91}.layout-card-case{--accent:#633f62}.layout-card-training{--accent:#32727a}.quick-document-return .actions{justify-content:flex-start}.quick-document-return .actions button{min-height:44px}@media(max-width:600px){.quick-send-options{grid-template-columns:1fr}.quick-layout-preview-card .layout-thumbnail{width:min(100%,180px)}}';
document.head.appendChild(enhancementStyles);
enhancedNav();
enhancedRender();
