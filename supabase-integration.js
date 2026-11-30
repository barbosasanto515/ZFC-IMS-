'use strict';

(() => {
  const SUPABASE_URL = 'https://czcbqauuvrilxcshqdtl.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_b7dZ3KdFIYHasJz1aJgxfw_DwH5veZ6';
  const originalRender = window.render;
  const originalGo = window.go;
  const originalEdit = window.edit;
  const originalSave = window.save;
  const originalPrint = window.print.bind(window);
  const originalPrintRecord = window.printRecord;
  let supabase;
  let session;
  let profile;
  let localMode = false;
  let recordChannel;
  let syncTimer;
  let pushing = false;
  let pushAgain = false;
  let lastSynced = new Map();
  let ownedRecordIds = new Set();
  let recordCreatorIds = new Map();
  let clientSequenceBase;
  let motionTimer;
  let pdfLibPromise;

  function ensureClientSequence() {
    if (!clientSequenceBase) {
      let shard = Number(localStorage.getItem('zfc-id-shard'));
      if (!Number.isInteger(shard) || shard < 10_000_000 || shard > 99_999_999) {
        const random = new Uint32Array(1);
        crypto.getRandomValues(random);
        shard = 10_000_000 + (random[0] % 90_000_000);
        localStorage.setItem('zfc-id-shard', String(shard));
      }
      clientSequenceBase = shard * 10_000_000;
    }
    const recordSequence = Number.isSafeInteger(db.seq) && db.seq >= 0 ? db.seq : 0;
    const quickdocSequence = Number.isSafeInteger(db.quickdocSeq) && db.quickdocSeq >= 0 ? db.quickdocSeq : 0;
    if (recordSequence < clientSequenceBase || recordSequence >= clientSequenceBase + 10_000_000) {
      db.seq = clientSequenceBase + (recordSequence % 10_000_000);
    }
    if (quickdocSequence < clientSequenceBase || quickdocSequence >= clientSequenceBase + 10_000_000) {
      db.quickdocSeq = clientSequenceBase + (quickdocSequence % 10_000_000);
    }
  }

  function isManager() {
    return profile?.role === 'tier3_manager';
  }

  function setStatus(message, connected = false) {
    let status = document.getElementById('supabaseStatus');
    if (!status) {
      status = document.createElement('span');
      status.id = 'supabaseStatus';
      document.querySelector('header').appendChild(status);
    }
    status.textContent = message;
    status.dataset.connected = String(connected);
  }

  function showMotion(kind, duration = 1550) {
    clearTimeout(motionTimer);
    document.getElementById('zfcMotion')?.remove();
    const opening = kind === 'opening';
    const overlay = document.createElement('div');
    overlay.id = 'zfcMotion';
    overlay.className = `zfc-motion zfc-motion-${kind}`;
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.innerHTML = `<div class="motion-core"><div class="motion-mark" aria-label="ZFC IMS"><span class="motion-ring motion-ring-a"></span><span class="motion-ring motion-ring-b"></span><span class="motion-ring motion-ring-c"></span><div class="motion-wordmark"><strong>ZFC</strong><small>IMS</small></div></div><div class="motion-copy"><strong>${opening ? 'ZFC | IMS' : 'Zugang bestätigt'}</strong><span>${opening ? 'INTEGRATED MANAGEMENT SYSTEM' : 'LIVE-DATEN UND BERECHTIGUNGEN WERDEN GELADEN'}</span></div><div class="motion-progress"><span></span></div></div>`;
    document.body.appendChild(overlay);
    motionTimer = setTimeout(() => {
      overlay.classList.add('is-leaving');
      setTimeout(() => overlay.remove(), 220);
    }, duration);
  }

  function renderLogin(error = '') {
    setStatus('Nicht angemeldet');
    document.getElementById('rolePicker')?.remove();
    document.getElementById('supabaseLogout')?.remove();
    document.getElementById('supabaseLoginButton')?.remove();
    $('app').innerHTML = `<section class="auth-shell"><form id="supabaseLogin" class="panel auth-panel"><p class="auth-kicker">ZFC · IMS</p><h1>Anmelden</h1><p class="muted">Anmelden für Cloud-Synchronisierung und deine zugewiesene Rolle. Konten werden in Supabase angelegt.</p>${error ? `<p class="notice auth-error">${esc(error)}</p>` : ''}<label>E-Mail-Adresse<input name="email" type="email" autocomplete="username" required></label><label>Passwort<input name="password" type="password" autocomplete="current-password" required></label><button class="primary" type="submit">Anmelden</button><button type="button" class="auth-local-button" id="localModeButton">Ohne Anmeldung lokal weiterarbeiten</button></form></section>`;
    $('localModeButton').onclick = enterLocalMode;
    $('supabaseLogin').onsubmit = async event => {
      event.preventDefault();
      if (!supabase) {
        renderLogin('Supabase wird noch verbunden. Bitte gleich erneut anmelden.');
        return;
      }
      const form = new FormData(event.currentTarget);
      const button = event.currentTarget.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Anmeldung läuft …';
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: String(form.get('email')).trim(),
        password: String(form.get('password'))
      });
      if (signInError) renderLogin('Anmeldung fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort.');
    };
  }

  function enterLocalMode() {
    localMode = true;
    profile = null;
    db.viewRole = 'Tier 2';
    db.profile = 'Lokaler Zugriff';
    originalSave();
    addLoginButton();
    window.nav();
    window.render();
  }

  function addLoginButton() {
    let button = document.getElementById('supabaseLoginButton');
    if (!button) {
      button = document.createElement('button');
      button.id = 'supabaseLoginButton';
      button.textContent = 'Anmelden';
      button.onclick = () => renderLogin();
      document.querySelector('header').appendChild(button);
    }
  }

  function renderAuthError(message) {
    setStatus('Verbindungsfehler');
    $('app').innerHTML = `<section class="auth-shell"><div class="panel auth-panel"><p class="auth-kicker">ZFC · IMS</p><h1>Supabase nicht erreichbar</h1><p>${esc(message)}</p><button onclick="location.reload()">Erneut versuchen</button></div></section>`;
  }

  function addLogoutButton() {
    let button = document.getElementById('supabaseLogout');
    if (!button) {
      button = document.createElement('button');
      button.id = 'supabaseLogout';
      button.textContent = 'Abmelden';
      button.onclick = async () => {
        await supabase.auth.signOut();
      };
      document.querySelector('header').appendChild(button);
    }
  }

  function serialized(record) {
    return JSON.stringify(record);
  }

  function localRecords() {
    const quickdocs = (db.quickdocs || []).map(record => ({ ...record, module: 'quickdocs' }));
    return [...db.records, ...quickdocs];
  }

  function updateLocalCache() {
    originalSave();
  }

  async function fetchRemoteRecords() {
    const { data, error } = await supabase
      .from('app_records')
      .select('id,payload,created_by,assigned_to')
      .order('id');
    if (error) throw error;
    return data || [];
  }

  function applyRemoteRecords(rows) {
    const records = rows.map(row => ({ ...row.payload, assignedTo: row.assigned_to || null }));
    db.records = records.filter(record => record.module !== 'quickdocs');
    db.quickdocs = records.filter(record => record.module === 'quickdocs');
    ownedRecordIds = new Set(rows.filter(row => row.created_by === session.user.id).map(row => row.id));
    recordCreatorIds = new Map(rows.map(row => [row.id, row.created_by]));
    lastSynced = new Map(records.map(record => [record.id, serialized(record)]));
    updateLocalCache();
  }

  async function loadRemoteRecords(allowLocalBootstrap = true) {
    let rows = await fetchRemoteRecords();
    const local = localRecords();
    if (allowLocalBootstrap && isManager() && rows.length === 0 && local.length) {
      const { error } = await supabase.from('app_records').insert(local.map(record => ({ id: record.id, payload: record, assigned_to: record.assignedTo || null })));
      if (error) throw error;
      rows = await fetchRemoteRecords();
    }
    applyRemoteRecords(rows);
  }

  async function refreshFromRealtime() {
    if (!session || syncTimer || pushing) return;
    try {
      await loadRemoteRecords(false);
      if (current === 'user-management') await renderUsers();
      else if (current === 'work-assignments') await managerAssignmentPage();
      else if (current === 'assigned-work') await assignedWorkPage();
      else window.render();
    } catch (error) {
      setStatus('Synchronisierung fehlgeschlagen');
      console.error('Supabase-Realtime-Sync:', error.message);
    }
  }

  function startRealtime() {
    if (recordChannel) supabase.removeChannel(recordChannel);
    recordChannel = supabase.channel(`zfc-${session.user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_records' }, refreshFromRealtime)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, payload => {
        if (payload.new?.id === session.user.id) refreshOwnProfile();
        else if (current === 'user-management' && isManager()) renderUsers();
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') setStatus('Echtzeit verbunden', true);
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setStatus('Echtzeit getrennt');
      });
  }

  async function refreshOwnProfile() {
    const previousRole = profile?.role;
    const { data, error } = await supabase.from('profiles').select('id,email,display_name,role').eq('id', session.user.id).single();
    if (error || !data) return;
    profile = data;
    db.viewRole = ({ tier2: 'Tier 2', tier3: 'Tier 3', tier3_manager: 'Tier 3 Manager' })[profile.role] || 'Tier 2';
    db.profile = profile.display_name || profile.email || session.user.email;
    await loadRemoteRecords(false);
    if (profile.role === 'tier2') current = 'portal';
    else if (previousRole === 'tier2' || (current === 'user-management' && !isManager())) current = 'dashboard';
    window.nav();
    window.render();
  }

  function schedulePush() {
    if (!session || !profile) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(pushChangedRecords, 350);
  }

  async function pushChangedRecords() {
    syncTimer = null;
    if (!session || !profile) return;
    if (pushing) {
      pushAgain = true;
      return;
    }
    pushing = true;
    try {
      const changed = localRecords().filter(record => {
        if (lastSynced.get(record.id) === serialized(record)) return false;
        if (isManager()) return true;
        if (record.module === 'quickdocs') return true;
        const isNewSubmission = ['applications', 'cases', 'documents'].includes(record.module)
          && record.status === 'In Prüfung'
          && record.confidentiality !== 'Öffentlich';
        return ownedRecordIds.has(record.id) || record.assignedTo === session.user.id || isNewSubmission;
      });
      if (changed.length) {
        const { error } = await supabase.from('app_records').upsert(
          changed.map(record => ({ id: record.id, payload: record, assigned_to: record.assignedTo || null })),
          { onConflict: 'id' }
        );
        if (error) throw error;
        changed.forEach(record => {
          lastSynced.set(record.id, serialized(record));
          ownedRecordIds.add(record.id);
        });
      }
      {
        const currentIds = new Set(localRecords().map(record => record.id));
        const deletedIds = [...lastSynced.keys()].filter(id => {
          if (currentIds.has(id)) return false;
          if (isManager()) return true;
          return ownedRecordIds.has(id) && JSON.parse(lastSynced.get(id)).module === 'quickdocs';
        });
        if (deletedIds.length) {
          const { error } = await supabase.from('app_records').delete().in('id', deletedIds);
          if (error) throw error;
          deletedIds.forEach(id => {
            lastSynced.delete(id);
            ownedRecordIds.delete(id);
          });
        }
      }
      setStatus('Echtzeit verbunden', true);
    } catch (error) {
      setStatus('Synchronisierung fehlgeschlagen');
      toast(`Supabase-Synchronisierung fehlgeschlagen: ${error.message}`);
    } finally {
      pushing = false;
      if (pushAgain) {
        pushAgain = false;
        schedulePush();
      }
    }
  }

  function roleTitle(role) {
    return ({ tier2: 'Tier 2 · Mitarbeitende', tier3: 'Tier 3 · Fachbereich', tier3_manager: 'Tier 3 Manager · Leitung' })[role] || 'Unbekannte Rolle';
  }

  async function uploadSubmissionPdf(recordId, file) {
    if (!session || !profile) throw new Error('Melde dich für einen sicheren PDF-Upload an.');
    if (!file || file.type !== 'application/pdf' || file.size > 15 * 1024 * 1024) {
      throw new Error('Bitte eine PDF-Datei bis maximal 15 MB auswählen.');
    }
    const record = db.records.find(item => item.id === recordId);
    if (!record) throw new Error('Der Vorgang wurde nicht gefunden.');
    const fileName = file.name.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'eingereicht.pdf';
    const path = `${recordId}/${session.user.id}/${crypto.randomUUID()}-${fileName}`;
    const { data: existingRow, error: lookupError } = await supabase
      .from('app_records')
      .select('id')
      .eq('id', record.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    const rowWrite = existingRow
      ? supabase.from('app_records').update({ payload: record, assigned_to: record.assignedTo || null }).eq('id', record.id)
      : supabase.from('app_records').insert({ id: record.id, payload: record, assigned_to: record.assignedTo || null });
    const { error: rowError } = await rowWrite;
    if (rowError) throw rowError;
    const { error: uploadError } = await supabase.storage.from('review-pdfs').upload(path, file, {
      contentType: 'application/pdf',
      upsert: false
    });
    if (uploadError) throw uploadError;
    record.attachments = [...(record.attachments || []), {
      bucket: 'review-pdfs',
      path,
      name: file.name,
      size: file.size,
      uploadedAt: new Date().toISOString()
    }];
    window.save(`PDF angehängt: ${record.id}`);
    return record.attachments[record.attachments.length - 1];
  }

  async function openSubmissionPdf(recordId, attachmentIndex) {
    const record = db.records.find(item => item.id === recordId);
    const attachment = record?.attachments?.[attachmentIndex];
    if (!attachment) return toast('PDF-Anhang nicht gefunden.');
    const pdfWindow = window.open('about:blank', '_blank');
    if (!pdfWindow) return toast('Der Browser hat das PDF-Fenster blockiert. Erlaube Pop-ups für diese Seite.');
    const { data, error } = await supabase.storage.from(attachment.bucket || 'review-pdfs').createSignedUrl(attachment.path, 60);
    if (error) {
      pdfWindow.close();
      return toast(`PDF konnte nicht geöffnet werden: ${error.message}`);
    }
    pdfWindow.opener = null;
    pdfWindow.location = data.signedUrl;
  }

  function loadPdfLib() {
    if (window.PDFLib?.PDFDocument) return Promise.resolve(window.PDFLib);
    if (!pdfLibPromise) {
      pdfLibPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
        script.onload = () => {
          if (window.PDFLib?.PDFDocument) resolve(window.PDFLib);
          else {
            pdfLibPromise = null;
            reject(new Error('Die PDF-Bibliothek wurde geladen, ist aber nicht verfügbar.'));
          }
        };
        script.onerror = () => {
          pdfLibPromise = null;
          reject(new Error('Die PDF-Bibliothek konnte nicht geladen werden. Prüfe die Internetverbindung.'));
        };
        document.head.appendChild(script);
      });
    }
    return pdfLibPromise;
  }

  async function downloadCaseDossierPdfHandler(recordId, documentId = '') {
    const record = db.records.find(item => item.id === recordId);
    if (!record) return toast('Die Akte wurde nicht gefunden.');
    if (!isManager() && record.assignedTo !== session?.user.id) {
      return toast('Nur Tier-3-Manager und zuständige Mitarbeitende können die Gesamtakte exportieren.');
    }
    try {
      const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
      const clean = value => String(value || '—').replace(/[^\u0020-\u00ff]/g, ' ');
      if (documentId) {
        const documentRecord = Array.isArray(record.caseDocuments)
          ? record.caseDocuments.find(item => item.id === documentId)
          : null;
        if (!documentRecord) return toast('Das Akten-Dokument wurde nicht gefunden.');
        const pdf = await PDFDocument.create();
        const font = await pdf.embedFont(StandardFonts.Helvetica);
        const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
        const margin = 52;
        const size = [595.28, 841.89];
        let page = pdf.addPage(size);
        let y = size[1] - margin;
        const addPage = () => {
          page = pdf.addPage(size);
          y = size[1] - margin;
        };
        const drawWrapped = (value, { heading = false } = {}) => {
          const fontSize = heading ? 17 : 11;
          const activeFont = heading ? bold : font;
          const maxWidth = size[0] - margin * 2;
          const lines = String(value || '—').split(/\r?\n/).flatMap(paragraph => {
            const words = clean(paragraph).split(/\s+/);
            const result = [];
            let line = '';
            for (const word of words) {
              const candidate = line ? `${line} ${word}` : word;
              if (line && activeFont.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
                result.push(line);
                line = word;
              } else line = candidate;
            }
            result.push(line);
            return result;
          });
          for (const line of lines) {
            if (y < margin + fontSize + 6) addPage();
            page.drawText(line || ' ', {
              x: margin,
              y,
              size: fontSize,
              font: activeFont,
              color: heading ? rgb(0.08, 0.22, 0.34) : rgb(0.12, 0.18, 0.25)
            });
            y -= heading ? 25 : 17;
          }
        };
        drawWrapped('ZFC | IMS · AKTEN-DOKUMENT', { heading: true });
        drawWrapped(`Akte: ${record.id} · Dokument: ${documentRecord.id}`);
        drawWrapped(`Erstellt von: ${documentRecord.createdBy || '—'} · ${documentRecord.created ? new Date(documentRecord.created).toLocaleString('de-DE') : '—'}`);
        y -= 14;
        drawWrapped(documentRecord.title, { heading: true });
        y -= 8;
        drawWrapped(documentRecord.content);
        y -= 20;
        drawWrapped(documentRecord.signature
          ? `UNTERSCHRIFT: ${documentRecord.signature.signedBy} · ${new Date(documentRecord.signature.signedAt).toLocaleString('de-DE')}`
          : 'Noch nicht unterschrieben.');
        const bytes = await pdf.save();
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `${documentRecord.id}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
      const dossier = await PDFDocument.create();
      const font = await dossier.embedFont(StandardFonts.Helvetica);
      const bold = await dossier.embedFont(StandardFonts.HelveticaBold);
      let page = dossier.addPage([595.28, 841.89]);
      const { width, height } = page.getSize();
      const margin = 48;
      let y = height - margin;
      const addPage = () => {
        page = dossier.addPage([595.28, 841.89]);
        y = height - margin;
      };
      const drawLines = (value, size = 10, lineHeight = 15) => {
        const maxChars = size <= 10 ? 92 : 72;
        const lines = String(value || '—').split(/\r?\n/).flatMap(line => {
          const words = clean(line).split(/\s+/);
          const wrapped = [];
          let currentLine = '';
          for (const word of words) {
            if (currentLine && `${currentLine} ${word}`.length > maxChars) {
              wrapped.push(currentLine);
              currentLine = word;
            } else {
              currentLine = currentLine ? `${currentLine} ${word}` : word;
            }
          }
          wrapped.push(currentLine);
          return wrapped;
        });
        for (const line of lines) {
          if (y < margin + lineHeight) addPage();
          page.drawText(line || ' ', { x: margin, y, size, font, color: rgb(0.12, 0.18, 0.25) });
          y -= lineHeight;
        }
      };
      const section = (title, value) => {
        if (!value) return;
        y -= 8;
        if (y < margin + 32) addPage();
        page.drawText(clean(title), { x: margin, y, size: 12, font: bold, color: rgb(0.08, 0.28, 0.38) });
        y -= 19;
        drawLines(value);
      };

      page.drawText('ZFC | IMS · GESAMTAKTE', { x: margin, y, size: 18, font: bold, color: rgb(0.08, 0.22, 0.34) });
      y -= 30;
      drawLines(`Aktenzeichen: ${record.id} · Status: ${record.status || 'Offen'}`);
      drawLines(`Titel: ${record.title} · Eingegangen: ${record.created ? new Date(record.created).toLocaleString('de-DE') : '—'}`);
      drawLines(`Eingereicht von: ${record.submittedBy || record.owner || '—'} · Zuständig: ${record.assigneeName || 'Nicht zugewiesen'}`);
      drawLines(`Prozess: ${record.processName || '—'} · Frist: ${record.due || '—'}`);
      section('Anfrage / eingereichte Angaben', record.documentContent || record.content || record.notes);
      section('Sachverhalt', record.notes !== record.content ? record.notes : '');
      section('Beteiligte', record.parties);
      section('Weitere Akteninhalte', record.caseContent);
      section('Prüfung und Analyse', record.analysis);
      section('Entscheidung', record.decision);
      const caseSignature = record.caseSignature || record.signature;
      section('Unterschrift / Freigabe', caseSignature
        ? `Unterschrieben von: ${caseSignature.signedBy}\nZeitpunkt: ${new Date(caseSignature.signedAt).toLocaleString('de-DE')}`
        : 'Noch nicht unterschrieben.');
      for (const documentRecord of Array.isArray(record.caseDocuments) ? record.caseDocuments : []) {
        section(`Akten-Dokument: ${documentRecord.title} · ${documentRecord.id}`, documentRecord.content);
        section('Unterschrift des Dokuments', documentRecord.signature
          ? `Unterschrieben von: ${documentRecord.signature.signedBy}\nZeitpunkt: ${new Date(documentRecord.signature.signedAt).toLocaleString('de-DE')}`
          : 'Noch nicht unterschrieben.');
      }
      if (Array.isArray(record.caseJournal) && record.caseJournal.length) {
        section('Aktenverlauf', record.caseJournal.map(entry =>
          `${entry.created ? new Date(entry.created).toLocaleString('de-DE') : ''} · ${entry.author || 'Mitarbeitende'}\n${entry.text}`
        ).join('\n\n'));
      }

      for (const attachment of Array.isArray(record.attachments) ? record.attachments : []) {
        if (!attachment.path) continue;
        const { data, error } = await supabase.storage
          .from(attachment.bucket || 'review-pdfs')
          .createSignedUrl(attachment.path, 60);
        if (error) throw new Error(`Anlage "${attachment.name}" konnte nicht geladen werden: ${error.message}`);
        const response = await fetch(data.signedUrl);
        if (!response.ok) throw new Error(`Anlage "${attachment.name}" konnte nicht heruntergeladen werden (${response.status}).`);
        let source;
        try {
          source = await PDFDocument.load(await response.arrayBuffer());
        } catch (error) {
          throw new Error(`Anlage "${attachment.name}" ist kein lesbares PDF: ${error.message}`);
        }
        const labelPage = dossier.addPage([595.28, 841.89]);
        labelPage.drawText('AKTENANLAGE', { x: margin, y: height - margin, size: 18, font: bold, color: rgb(0.08, 0.22, 0.34) });
        labelPage.drawText(clean(attachment.name), { x: margin, y: height - margin - 32, size: 11, font, color: rgb(0.12, 0.18, 0.25) });
        const copied = await dossier.copyPages(source, source.getPageIndices());
        copied.forEach(originalPage => dossier.addPage(originalPage));
      }
      const bytes = await dossier.save();
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Akte-${record.id}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast(`Gesamtakte konnte nicht erstellt werden: ${error.message}`);
    }
  }

  function printProfessionalRecord(recordId) {
    const record = db.records.find(item => item.id === recordId);
    if (!record) return;
    const moduleLabel = ({ applications: 'Antrag', cases: 'Meldung / Verfahren', documents: 'Dokument zur Prüfung' })[record.module];
    if (!moduleLabel) return originalPrintRecord(recordId);
    const field = (label, value) => value ? `<div class="pdf-field"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>` : '';
    const section = (title, value) => value ? `<section class="pdf-section"><h2>${esc(title)}</h2><p>${esc(value)}</p></section>` : '';
    const attachments = record.attachments?.length
      ? `<section class="pdf-section"><h2>Anlagen</h2><ol class="pdf-attachments">${record.attachments.map(item => `<li><strong>${esc(item.name)}</strong><span>PDF · ${(item.size / 1024 / 1024).toFixed(2)} MB</span></li>`).join('')}</ol><p class="pdf-note">Die Originaldateien sind sicher im Vorgang hinterlegt und werden separat mitgeliefert.</p></section>`
      : '';
    let details = '';
    if (record.module === 'applications') {
      details = section('Antragsgegenstand', record.notes)
        + section('Entscheidung und Begründung', record.decision)
        + section('Ergänzende Angaben', record.content);
    } else if (record.module === 'cases') {
      details = section('Sachverhalt', record.notes)
        + section('Beteiligte', record.parties)
        + section('Stellungnahme', record.statement)
        + section('Nachweise und Beweismittel', record.evidence)
        + section('Prüfung und Analyse', record.analysis)
        + section('Entscheidung', record.decision);
    } else {
      details = section('Prüfauftrag', record.notes)
        + section('Dokumenteninhalt', record.content)
        + section('Entscheidung / Rückmeldung', record.decision)
        + attachments;
    }
    const profileName = profile?.display_name || profile?.email || db.profile;
    $('printsheet').innerHTML = `<style>.printsheet{font:10.5pt/1.55 Arial,sans-serif;color:#17263a;white-space:normal}.pdf-sheet{max-width:180mm;margin:0 auto;padding:8mm 4mm}.pdf-head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #163b53;padding-bottom:14px}.pdf-brand{font-size:17pt;font-weight:800;letter-spacing:1px;color:#163b53}.pdf-brand span{display:block;font-size:7.5pt;font-weight:500;letter-spacing:1.2px;color:#568589;margin-top:3px}.pdf-kicker{font-size:8pt;letter-spacing:1px;text-transform:uppercase;color:#4b6c75;text-align:right}.pdf-title{font-size:22pt;line-height:1.2;margin:25px 0 5px;color:#142f40}.pdf-subtitle{color:#5d7180;margin:0 0 18px}.pdf-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid #d5e0e4;background:#f4f8f8;margin:18px 0 24px}.pdf-field{padding:10px 12px;border-right:1px solid #d5e0e4;border-bottom:1px solid #d5e0e4;min-height:54px}.pdf-field dt{font-size:7.5pt;text-transform:uppercase;color:#607981;margin-bottom:4px}.pdf-field dd{margin:0;font-weight:700;overflow-wrap:anywhere}.pdf-section{margin:20px 0;break-inside:avoid}.pdf-section h2{font-size:11pt;text-transform:uppercase;letter-spacing:.5px;color:#24565d;border-bottom:1px solid #b8d4d1;padding-bottom:6px;margin:0 0 8px}.pdf-section p{white-space:pre-wrap;margin:0;min-height:14px}.pdf-attachments{padding-left:20px}.pdf-attachments li{padding:5px 0}.pdf-attachments li span{display:block;color:#637986;font-size:9pt}.pdf-note{font-size:8.5pt;color:#667b84;margin-top:10px!important}.pdf-footer{border-top:1px solid #d5e0e4;padding-top:10px;margin-top:35px;font-size:8pt;color:#657b84;display:flex;justify-content:space-between}.pdf-signatures{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:48px}.pdf-signatures div{border-top:1px solid #8299a0;padding-top:7px;font-size:8.5pt;color:#5a7078}@media print{@page{size:A4;margin:16mm}.printsheet{display:block!important}.pdf-section{break-inside:avoid}}@media(max-width:600px){.pdf-meta{grid-template-columns:1fr 1fr}.pdf-field{min-height:48px}}</style><article class="pdf-sheet"><header class="pdf-head"><div class="pdf-brand">ZFC | IMS<span>ZENITH FORMULA CHAMPIONSHIP</span></div><div class="pdf-kicker">${esc(moduleLabel)}<br>Offizielle Einreichung</div></header><h1 class="pdf-title">${esc(record.title)}</h1><p class="pdf-subtitle">${esc(record.type)} · ${esc(record.id)}</p><dl class="pdf-meta">${field('Status', record.status)}${field('Vertraulichkeit', record.confidentiality || 'Intern')}${field('Eingereicht von', record.submittedBy || record.owner || profileName)}${field('Zuständig', record.assigneeName || record.owner || 'Noch nicht zugewiesen')}${field('Eingangsdatum', record.created ? new Date(record.created).toLocaleDateString('de-DE') : '—')}${field('Frist', record.due || 'Keine Frist')}</dl>${section('Referenzen', record.reference || record.processName)}${details}<div class="pdf-signatures"><div>Prüfung / Entscheid</div><div>Datum / Freigabe</div></div><footer class="pdf-footer"><span>ZFC | IMS · ${esc(record.id)}</span><span>Erstellt am ${esc(new Date().toLocaleDateString('de-DE'))}</span></footer></article>`;
    window.print();
  }

  function attachmentsMarkup(record) {
    if (!record.attachments?.length) return '<span class="muted">Keine PDF-Anhänge</span>';
    return record.attachments.map((attachment, index) => `<button type="button" onclick="openSubmissionPdf('${record.id}',${index})">PDF öffnen · ${esc(attachment.name)}</button>`).join(' ');
  }

  async function managerAssignmentPage() {
    if (!isManager()) return heading('Kein Zugriff', 'Zuweisungen sind Tier-3-Managern vorbehalten.');
    const { data: workers, error } = await supabase.from('profiles').select('id,email,display_name,role').in('role', ['tier2', 'tier3']).order('display_name');
    if (error) return heading('Zuweisungen', 'Mitarbeiter konnten nicht geladen werden.') + `<div class="notice">${esc(error.message)}</div>`;
    const items = db.records.filter(record => ['applications', 'cases', 'documents'].includes(record.module) && record.status !== 'Archiviert');
    $('app').innerHTML = heading('Vorgänge zuweisen', 'Arbeitsaufträge an Tier-3-Mitarbeitende geben und Ergebnisse zurückholen.')
      + '<div class="notice">Nur Tier-3-Manager können zuweisen. Empfänger können Tier-2- oder Tier-3-Mitarbeitende sein; der Vorgang erscheint danach in deren „Meine Vorgänge“.</div>'
      + `<div class="panel"><div class="toolbar"><div><h2>Vorgänge und Dokumente</h2><p class="muted">${items.length} aktive Datensätze · ${workers.length} Tier-2-/Tier-3-Mitarbeitende</p></div></div><div class="tablewrap"><table><thead><tr><th>Vorgang</th><th>Status</th><th>Zuständig</th><th>Anhänge</th><th>Zuweisen / steuern</th></tr></thead><tbody>${items.map(record => `<tr><td><strong>${esc(record.title)}</strong><br><span class="muted">${esc(record.module)} · ${esc(record.id)}</span></td><td>${esc(record.status)}</td><td>${esc(record.assigneeName || record.owner || 'Nicht zugewiesen')}</td><td>${attachmentsMarkup(record)}</td><td><div class="assignment-actions"><select id="assign-${esc(record.id)}" aria-label="Mitarbeiter für ${esc(record.title)}"><option value="">Mitarbeiter auswählen</option>${workers.map(worker => `<option value="${worker.id}" ${record.assignedTo === worker.id ? 'selected' : ''}>${esc(worker.display_name || worker.email)} · ${worker.role === 'tier2' ? 'Tier 2' : 'Tier 3'}</option>`).join('')}</select><button class="primary" onclick="assignWorkRecord('${record.id}')">Zuweisen</button>${record.assignedTo ? `<button onclick="returnForCompletion('${record.id}')">Zur Abschlussbearbeitung zurückgeben</button><button class="danger" onclick="releaseWorkRecord('${record.id}')">Zuweisung lösen</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Keine aktiven Vorgänge vorhanden.</td></tr>'}</tbody></table></div></div>`;
  }

  async function assignedWorkPage() {
    if (!session || !['tier2', 'tier3'].includes(profile?.role)) return heading('Meine Vorgänge', 'Diese Arbeitsliste ist Tier-2- und Tier-3-Mitarbeitenden vorbehalten.');
    const items = db.records.filter(record => record.assignedTo === session.user.id && ['In Bearbeitung', 'Zurückgegeben'].includes(record.status));
    $('app').innerHTML = heading('Meine Vorgänge', 'Zugewiesene Dokumente und Arbeitsaufträge')
      + '<div class="notice">Hier findest du dir zugewiesene Dokumente und Vorgänge. Nach deiner Bearbeitung kannst du sie an den Tier-3-Manager zurückgeben. Eine zur Abschlussbearbeitung freigegebene Entscheidung kannst du selbst abschließen.</div>'
      + `<div class="panel"><div class="tablewrap"><table><thead><tr><th>Vorgang</th><th>Status</th><th>Frist</th><th>PDF-Anhänge</th><th>Aktionen</th></tr></thead><tbody>${items.map(record => `<tr><td><strong>${esc(record.title)}</strong><br><span class="muted">${esc(record.module)} · ${esc(record.id)}</span><p>${esc(record.decision || record.notes || '')}</p></td><td>${esc(record.status)}</td><td>${esc(record.due || '—')}</td><td>${attachmentsMarkup(record)}</td><td><div class="assignment-actions"><button onclick="edit('${record.id}')">Öffnen / bearbeiten</button>${record.status === 'Zurückgegeben' ? `<button class="primary" onclick="completeAssignedRecord('${record.id}')">Vorgang abschließen</button>` : `<button class="primary" onclick="returnAssignedRecord('${record.id}')">Zur Prüfung zurückgeben</button>`}</div></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Aktuell sind dir keine offenen Vorgänge zugewiesen.</td></tr>'}</tbody></table></div></div>`;
  }

  async function updateAssignment(recordId, changes, action) {
    if (!isManager()) return toast('Nur Tier-3-Manager dürfen Zuweisungen steuern.');
    const record = db.records.find(item => item.id === recordId);
    if (!record) return;
    if ((record.signature || record.caseSignature) && changes.assignedTo !== undefined && changes.assignedTo !== record.assignedTo) {
      delete record.signature;
      delete record.caseSignature;
      if (record.status === 'Genehmigt') record.status = 'In Prüfung';
    }
    Object.assign(record, changes, { updated: new Date().toISOString() });
    const { error } = await supabase.from('app_records').update({
      payload: record,
      assigned_to: record.assignedTo || null
    }).eq('id', record.id);
    if (error) {
      toast(`Änderung fehlgeschlagen: ${error.message}`);
      await loadRemoteRecords(false);
      if (current === 'case-file') await window.render();
      else await managerAssignmentPage();
      return;
    }
    lastSynced.set(record.id, serialized(record));
    ownedRecordIds.add(record.id);
    originalSave(action);
    if (current === 'case-file') await window.render();
    else await managerAssignmentPage();
    toast('Vorgang aktualisiert.');
  }

  async function getCaseFileWorkers() {
    if (!isManager()) throw new Error('Nur Tier-3-Manager dürfen Mitarbeitende für Akten auswählen.');
    const { data, error } = await supabase
      .from('profiles')
      .select('id,email,display_name,role')
      .in('role', ['tier2', 'tier3'])
      .order('display_name');
    if (error) throw error;
    return data || [];
  }

  async function assignCaseFileHandler(recordId) {
    if (!isManager()) return toast('Nur Tier-3-Manager dürfen Akten zuweisen.');
    const workerId = document.getElementById('caseFileAssignee')?.value;
    if (!workerId) return toast('Bitte einen Mitarbeitenden auswählen.');
    const { data: worker, error } = await supabase
      .from('profiles')
      .select('id,email,display_name,role')
      .eq('id', workerId)
      .in('role', ['tier2', 'tier3'])
      .single();
    if (error || !worker) return toast('Der ausgewählte Mitarbeitende ist nicht verfügbar.');
    await updateAssignment(recordId, {
      assignedTo: worker.id,
      assigneeName: worker.display_name || worker.email,
      owner: worker.display_name || worker.email,
      status: 'In Bearbeitung'
    }, `Akte zugewiesen an ${worker.display_name || worker.email}: ${recordId}`);
  }

  async function releaseCaseFileHandler(recordId) {
    if (!isManager()) return toast('Nur Tier-3-Manager dürfen Aktenzuweisungen lösen.');
    await updateAssignment(recordId, {
      assignedTo: null,
      assigneeName: '',
      status: 'In Prüfung'
    }, `Aktezuweisung gelöst: ${recordId}`);
  }

  async function assignWorkRecord(recordId) {
    const workerId = document.getElementById(`assign-${recordId}`)?.value;
    if (!workerId) return toast('Bitte zuerst einen Tier-3-Mitarbeiter auswählen.');
    const { data: worker, error } = await supabase.from('profiles').select('id,email,display_name,role').eq('id', workerId).in('role', ['tier2', 'tier3']).single();
    if (error || !worker) return toast('Der ausgewählte Mitarbeiter ist nicht verfügbar.');
    await updateAssignment(recordId, {
      assignedTo: worker.id,
      assigneeName: worker.display_name || worker.email,
      owner: worker.display_name || worker.email,
      status: 'In Bearbeitung'
    }, `Zugewiesen an ${worker.display_name || worker.email}: ${recordId}`);
  }

  async function returnForCompletion(recordId) {
    const record = db.records.find(item => item.id === recordId);
    if (!record?.assignedTo) return;
    await updateAssignment(recordId, { status: 'Zurückgegeben' }, `Zur Abschlussbearbeitung zurückgegeben: ${recordId}`);
  }

  async function releaseWorkRecord(recordId) {
    await updateAssignment(recordId, { assignedTo: null, assigneeName: '', status: 'In Prüfung' }, `Zuweisung gelöst: ${recordId}`);
  }

  async function returnQuickDocumentToSender(recordId) {
    if (!isManager()) {
      toast('Nur Tier-3-Manager dürfen Sofortdokumente zurücksenden.');
      return false;
    }
    const record = db.records.find(item => item.id === recordId && item.type === 'Sofortdokument');
    const creatorId = recordCreatorIds.get(recordId);
    if (!record || !creatorId) {
      toast('Der ursprüngliche Absender konnte nicht ermittelt werden.');
      return false;
    }
    record.assignedTo = creatorId;
    record.assigneeName = record.submittedBy || record.owner || '';
    const { error } = await supabase.from('app_records').update({
      payload: record,
      assigned_to: creatorId
    }).eq('id', recordId);
    if (error) {
      toast(`Dokument konnte nicht zurückgesendet werden: ${error.message}`);
      return false;
    }
    lastSynced.set(record.id, serialized(record));
    originalSave(`Sofortdokument an ${record.assigneeName} zurückgesendet: ${record.id}`);
    return true;
  }

  async function updateAssignedRecord(recordId, status) {
    if (!session || !['tier2', 'tier3'].includes(profile?.role)) return;
    const record = db.records.find(item => item.id === recordId && item.assignedTo === session.user.id);
    if (!record) return toast('Der Vorgang ist dir nicht zugewiesen.');
    record.status = status;
    record.updated = new Date().toISOString();
    const { error } = await supabase.from('app_records').update({ payload: record, assigned_to: session.user.id }).eq('id', record.id);
    if (error) return toast(`Status konnte nicht gespeichert werden: ${error.message}`);
    lastSynced.set(record.id, serialized(record));
    originalSave(`Status geändert: ${record.id} · ${status}`);
    await assignedWorkPage();
  }

  async function appendAssignmentControl(record) {
    if (!isManager() || !record || record.type === 'Vorlage' || !['applications', 'cases', 'documents'].includes(record.module)) return;
    const form = document.getElementById('recordForm');
    if (!form) return;
    const { data: workers, error } = await supabase.from('profiles').select('id,email,display_name,role').in('role', ['tier2', 'tier3']).order('display_name');
    const zone = document.createElement('section');
    zone.className = 'manager-return-zone panel';
    zone.innerHTML = `<div><h3>Zur weiteren Bearbeitung senden</h3><p class="muted">${record.assigneeName ? `Aktuell zugewiesen an ${esc(record.assigneeName)}.` : 'Wähle einen Mitarbeitenden aus Tier 2 oder Tier 3.'}</p></div>${error ? `<p class="notice">Mitarbeitende konnten nicht geladen werden: ${esc(error.message)}</p>` : `<div class="assignment-actions"><select id="caseReturnWorker" aria-label="Mitarbeiter auswählen"><option value="">Mitarbeiter auswählen</option>${(workers || []).map(worker => `<option value="${worker.id}" ${record.assignedTo === worker.id ? 'selected' : ''}>${esc(worker.display_name || worker.email)} · ${worker.role === 'tier2' ? 'Tier 2' : 'Tier 3'}</option>`).join('')}</select><button type="button" class="primary" onclick="sendCaseToWorker('${record.id}')">Zur Bearbeitung senden</button></div>`}`;
    form.appendChild(zone);
  }

  async function sendCaseToWorker(recordId) {
    if (!isManager()) return toast('Nur Tier-3-Manager können Vorgänge zurücksenden.');
    const workerId = document.getElementById('caseReturnWorker')?.value;
    if (!workerId) return toast('Bitte einen Tier-2- oder Tier-3-Mitarbeiter auswählen.');
    const { data: worker, error: workerError } = await supabase.from('profiles').select('id,email,display_name,role').eq('id', workerId).in('role', ['tier2', 'tier3']).single();
    if (workerError || !worker) return toast('Der ausgewählte Mitarbeiter ist nicht verfügbar.');
    const record = db.records.find(item => item.id === recordId);
    const form = document.getElementById('recordForm');
    if (!record || !form || !form.reportValidity()) return;
    const formValues = Object.fromEntries(new FormData(form));
    delete formValues.pdfAttachment;
    Object.assign(record, formValues);
    if ($('docEditor')) record.content = $('docEditor').innerText;
    record.assignedTo = worker.id;
    record.assigneeName = worker.display_name || worker.email;
    record.owner = record.assigneeName;
    record.status = 'In Bearbeitung';
    record.updated = new Date().toISOString();
    const { error } = await supabase.from('app_records').update({ payload: record, assigned_to: worker.id }).eq('id', record.id);
    if (error) return toast(`Vorgang konnte nicht gesendet werden: ${error.message}`);
    const attachmentInput = form.querySelector('[name="pdfAttachment"]');
    const file = attachmentInput?.files?.[0];
    lastSynced.set(record.id, serialized(record));
    originalSave(`Zur Bearbeitung an ${record.assigneeName} (${worker.role}): ${record.id}`);
    $('modal').close();
    window.render();
    if (file) {
      try {
        await uploadSubmissionPdf(record.id, file);
      } catch (uploadError) {
        return toast(`Vorgang gesendet; PDF-Upload fehlgeschlagen: ${uploadError.message}`);
      }
    }
    toast(`Vorgang an ${record.assigneeName} gesendet.`);
  }

  async function renderUsers() {
    if (!isManager()) {
      $('app').innerHTML = heading('Kein Zugriff', 'Die Benutzer- und Rollenverwaltung ist Tier-3-Managern vorbehalten.');
      return;
    }
    $('app').innerHTML = heading('Benutzer & Rollen', 'Konten werden in Supabase erstellt; hier werden ihre Rollen verwaltet.')
      + '<div class="notice">Tier-3-Manager verwalten Benutzer, alle Vorgänge und Freigaben. Tier 3 sieht zusätzlich interne, nicht vertrauliche Vorgänge. Tier 2 sieht veröffentlichte Inhalte und eigene Einreichungen.</div>'
      + `<div class="grid"><div class="panel"><h2>Tier 2 · Mitarbeitende</h2><p class="muted">Veröffentlichte Richtlinien und Prozesse sowie eigene Einreichungen.</p></div><div class="panel"><h2>Tier 3 · Fachbereich</h2><p class="muted">Zusätzlich interne, nicht vertrauliche Inhalte und eigene Vorgänge.</p></div><div class="panel"><h2>Tier 3 Manager · Leitung</h2><p class="muted">Vollzugriff, Prozess- und Richtlinienpflege, Veröffentlichung und Rollenvergabe.</p></div></div>`
      + '<div class="panel"><div class="toolbar"><div><h2>Benutzerkonten</h2><p class="muted">Neue Konten legst du im Supabase Dashboard unter Authentication an.</p></div><button onclick="renderUsers()" title="Liste aktualisieren">Aktualisieren</button></div><div id="userRows" class="muted">Benutzer werden geladen …</div></div>';
    const { data, error } = await supabase.from('profiles').select('id,email,display_name,role,created_at').order('created_at');
    if (error) {
      const container = $('userRows');
      if (container) container.textContent = `Benutzerliste konnte nicht geladen werden: ${error.message}`;
      return;
    }
    const users = data || [];
    const container = $('userRows');
    if (!container) return;
    container.innerHTML = `<div class="tablewrap"><table><thead><tr><th>Benutzer</th><th>Angelegt</th><th>Rolle</th><th>Ändern</th></tr></thead><tbody>${users.map(user => `<tr><td><strong>${esc(user.display_name || user.email || 'Unbenannt')}</strong><br><span class="muted">${esc(user.email || '')}</span></td><td>${esc(user.created_at ? new Date(user.created_at).toLocaleDateString('de-DE') : '—')}</td><td>${esc(roleTitle(user.role))}</td><td><select aria-label="Rolle für ${esc(user.email || user.id)}" ${user.id === session.user.id ? 'disabled title="Die eigene Rolle kann hier nicht geändert werden."' : ''} onchange="changeUserRole('${esc(user.id)}',this.value)"><option value="tier2" ${user.role === 'tier2' ? 'selected' : ''}>Tier 2 · Mitarbeitende</option><option value="tier3" ${user.role === 'tier3' ? 'selected' : ''}>Tier 3 · Fachbereich</option><option value="tier3_manager" ${user.role === 'tier3_manager' ? 'selected' : ''}>Tier 3 Manager · Leitung</option></select></td></tr>`).join('') || '<tr><td colspan="4" class="muted">Keine Benutzerkonten gefunden.</td></tr>'}</tbody></table></div>`;
  }

  async function changeUserRole(userId, role) {
    if (!isManager() || !['tier2', 'tier3', 'tier3_manager'].includes(role) || userId === session.user.id) return;
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) {
      toast(`Rolle konnte nicht geändert werden: ${error.message}`);
      await renderUsers();
      return;
    }
    toast('Rolle gespeichert.');
    await renderUsers();
  }

  async function activateSession(nextSession) {
    if (session?.user.id === nextSession?.user.id && profile) {
      session = nextSession;
      return;
    }
    session = nextSession;
    if (recordChannel) {
      await supabase.removeChannel(recordChannel);
      recordChannel = null;
    }
    if (!session) {
      profile = null;
      if (localMode) {
        setStatus('Lokaler Modus · nicht synchronisiert');
        return;
      }
      renderLogin();
      return;
    }
    localMode = false;
    document.getElementById('supabaseLoginButton')?.remove();
    showMotion('welcome', 1900);
    setStatus('Profil wird geladen …');
    const { data, error } = await supabase.from('profiles').select('id,email,display_name,role').eq('id', session.user.id).single();
    if (error || !data) {
      profile = null;
      renderAuthError('Für dieses Konto wurde kein Mitarbeiterprofil gefunden. Prüfe den Auth-Benutzer-Trigger im Supabase SQL-Editor.');
      return;
    }
    profile = data;
    db.viewRole = ({ tier2: 'Tier 2', tier3: 'Tier 3', tier3_manager: 'Tier 3 Manager' })[profile.role] || 'Tier 2';
    db.profile = profile.display_name || profile.email || session.user.email;
    ensureClientSequence();
    originalSave();
    try {
      await loadRemoteRecords();
      startRealtime();
      addLogoutButton();
      current = profile.role === 'tier2' ? 'portal' : 'dashboard';
      window.nav();
      window.render();
    } catch (loadError) {
      renderAuthError(`Daten konnten nicht geladen werden. Wende zuerst supabase-setup.sql im Supabase SQL-Editor an. ${loadError.message}`);
    }
  }

  window.save = action => {
    ensureClientSequence();
    originalSave(action);
    schedulePush();
  };

  window.edit = (id, module) => {
    const record = db.records.find(item => item.id === id);
    const targetModule = record?.module || module;
    if (!isManager() && ['processes', 'guidelines'].includes(targetModule)) {
      toast('Prozesse und Richtlinien können nur Tier-3-Manager bearbeiten.');
      return;
    }
    if (session && record && !isManager() && !ownedRecordIds.has(record.id) && record.assignedTo !== session.user.id) {
      toast('Du kannst nur eigene Vorgänge bearbeiten.');
      return;
    }
    originalEdit(id, module);
    if (record && isManager()) appendAssignmentControl(record);
  };

  window.isRemoteRecordOwner = id => ownedRecordIds.has(id);
  window.isRemoteAssignedRecord = id => db.records.find(record => record.id === id)?.assignedTo === session?.user.id;
  window.isSupabaseAuthenticated = () => Boolean(session);
  window.canSwitchViews = isManager;
  window.getCaseFileWorkers = getCaseFileWorkers;
  window.assignCaseFileHandler = assignCaseFileHandler;
  window.releaseCaseFileHandler = releaseCaseFileHandler;
  window.downloadCaseDossierPdfHandler = downloadCaseDossierPdfHandler;
  window.uploadSubmissionPdf = uploadSubmissionPdf;
  window.openSubmissionPdf = openSubmissionPdf;
  window.printRecord = printProfessionalRecord;
  window.assignWorkRecord = assignWorkRecord;
  window.sendCaseToWorker = sendCaseToWorker;
  window.returnForCompletion = returnForCompletion;
  window.releaseWorkRecord = releaseWorkRecord;
  window.returnQuickDocumentToSender = returnQuickDocumentToSender;
  window.returnAssignedRecord = recordId => updateAssignedRecord(recordId, 'In Prüfung');
  window.completeAssignedRecord = recordId => updateAssignedRecord(recordId, 'Abgeschlossen');

  window.print = () => {
    const printSheet = $('printsheet');
    if (printSheet) printSheet.innerHTML = printSheet.innerHTML.replace('ZENITH FORMULA CHAMPIONSHIP · Tier 3 Administration', 'ZENITH FORMULA CHAMPIONSHIP · Tier 3 Manager');
    originalPrint();
  };

  window.go = id => {
    if (id === 'user-management') {
      if (!isManager()) {
        toast('Die Benutzerverwaltung ist Tier-3-Managern vorbehalten.');
        return;
      }
      current = id;
      window.nav();
      window.render();
      return;
    }
    originalGo(id);
  };

  window.renderUsers = renderUsers;
  window.changeUserRole = changeUserRole;
  window.render = () => {
    if (!session) {
      if (!localMode) {
        renderLogin();
        return;
      }
      setStatus('Lokaler Modus · nicht synchronisiert');
      db.viewRole = 'Tier 2';
      ensureRolePicker();
      addLoginButton();
      originalRender();
      return;
    }
    if (!profile) return;
    ensureRolePicker();
    addLogoutButton();
    if (current === 'user-management') {
      renderUsers();
      return;
    }
    if (current === 'work-assignments') {
      managerAssignmentPage();
      return;
    }
    if (current === 'assigned-work') {
      assignedWorkPage();
      return;
    }
    if (current === 'case-file') {
      originalRender();
      return;
    }
    originalRender();
    if (current === 'system') {
      const profilePanel = $('app').querySelector('.panel');
      if (profilePanel) profilePanel.innerHTML = `<h2>Supabase-Konto</h2><p><strong>${esc(profile.display_name || profile.email || session.user.email)}</strong></p><p class="muted">${esc(profile.email || session.user.email)} · ${esc(roleTitle(profile.role))}</p><p class="muted">Die Anmeldung und Rolle werden von Supabase verwaltet. Rollen änderst du unter „Benutzer &amp; Rollen“.</p>`;
      const backupPanel = $('app').querySelectorAll('.panel')[1];
      backupPanel?.insertAdjacentHTML('afterbegin', '<p class="notice">Wichtig: Ein Wiederherstellen kann beim nächsten Sync Cloud-Einträge ersetzen oder entfernen. Exportiere vorher eine aktuelle Sicherung.</p>');
    }
  };

  function loadSupabaseSdk() {
    if (window.supabase?.createClient) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Supabase JavaScript SDK konnte nicht geladen werden.'));
      document.head.appendChild(script);
    });
  }

  const styles = document.createElement('style');
  styles.textContent = '#rolePicker{display:inline-flex;align-items:center;width:auto;min-height:38px;padding:8px 11px;border:1px solid var(--line);border-radius:7px;color:var(--text);font-size:12px;font-weight:700;white-space:nowrap}#supabaseStatus{font-size:12px;color:var(--muted);white-space:nowrap}#supabaseStatus[data-connected="true"]{color:#26734d}.auth-shell{min-height:calc(100vh - 80px);display:grid;place-items:center;padding:24px}.auth-panel{width:min(100%,460px);padding:30px}.auth-panel h1{margin-bottom:8px}.auth-panel label{display:block;margin:18px 0}.auth-panel button{width:100%}.auth-panel .auth-local-button{margin-top:10px}.auth-kicker{font-size:12px;font-weight:800;letter-spacing:1px;color:var(--accent)}.auth-error{color:#9a342f}#supabaseLogout,#supabaseLoginButton{white-space:nowrap}@media(max-width:700px){#supabaseStatus{display:none}.auth-shell{min-height:calc(100vh - 60px)}.auth-panel{padding:22px}}';
  styles.textContent += '.auth-shell{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 82% 18%,rgba(80,242,232,.16),transparent 32%),radial-gradient(ellipse at 12% 90%,rgba(84,169,255,.2),transparent 38%),linear-gradient(135deg,#0b172a 0%,#102b43 52%,#13243a 100%)}.auth-shell:before,.auth-shell:after{content:"";position:absolute;z-index:-1;pointer-events:none}.auth-shell:before{inset:-20%;background:linear-gradient(rgba(103,201,220,.065) 1px,transparent 1px),linear-gradient(90deg,rgba(103,201,220,.065) 1px,transparent 1px);background-size:42px 42px;mask-image:radial-gradient(ellipse at 72% 45%,#000,transparent 68%);transform:perspective(700px) rotateX(58deg) scale(1.35);transform-origin:center}.auth-shell:after{width:min(60vw,680px);aspect-ratio:1;right:-12%;top:50%;border:1px solid rgba(80,242,232,.23);border-radius:50%;transform:translateY(-50%);box-shadow:0 0 0 34px rgba(80,242,232,.035),0 0 0 90px rgba(84,169,255,.035),inset 0 0 100px rgba(80,242,232,.06)}.auth-panel{position:relative;z-index:1;background:color-mix(in srgb,var(--panel) 94%,transparent);backdrop-filter:blur(16px);border-color:rgba(80,242,232,.42)}.auth-panel h1{font-size:34px;letter-spacing:-.7px}.auth-panel .primary{min-height:46px}@media(max-width:700px){.auth-shell:after{width:100vw;right:-48%;opacity:.7}.auth-shell:before{transform:perspective(700px) rotateX(58deg) scale(1.7)}}';
  document.head.appendChild(styles);
  const neonStyles = document.createElement('style');
  neonStyles.textContent = `:root{--neon-cyan:#50f2e8;--neon-blue:#54a9ff;--neon-pink:#ff54c8}.panel{border-color:color-mix(in srgb,var(--line) 78%,var(--neon-cyan));box-shadow:0 0 0 1px color-mix(in srgb,var(--neon-cyan) 12%,transparent),0 8px 24px rgba(14,32,55,.035)}.panel:hover{border-color:color-mix(in srgb,var(--line) 42%,var(--neon-cyan));box-shadow:0 0 0 1px color-mix(in srgb,var(--neon-cyan) 28%,transparent),0 0 18px color-mix(in srgb,var(--neon-cyan) 12%,transparent),0 8px 24px rgba(14,32,55,.06)}header{box-shadow:0 1px 0 color-mix(in srgb,var(--neon-cyan) 28%,var(--line)),0 5px 22px rgba(14,32,55,.045)}.brand{text-shadow:0 0 14px color-mix(in srgb,var(--neon-cyan) 50%,transparent)}nav button.active{box-shadow:inset 3px 0 var(--neon-cyan),0 0 16px color-mix(in srgb,var(--neon-cyan) 12%,transparent)}button.primary{box-shadow:0 0 14px color-mix(in srgb,var(--accent) 23%,transparent)}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--neon-cyan);outline-offset:2px;box-shadow:0 0 0 4px color-mix(in srgb,var(--neon-cyan) 24%,transparent)}#rolePicker{border-color:color-mix(in srgb,var(--neon-cyan) 46%,var(--line));box-shadow:0 0 12px color-mix(in srgb,var(--neon-cyan) 17%,transparent)}.auth-panel{border-color:color-mix(in srgb,var(--neon-cyan) 55%,var(--line));box-shadow:0 0 0 1px color-mix(in srgb,var(--neon-cyan) 20%,transparent),0 0 32px color-mix(in srgb,var(--neon-blue) 15%,transparent),0 18px 50px rgba(14,32,55,.12)}.submission-intro{display:grid;gap:3px;padding:14px 16px;border-color:rgba(80,242,232,.45);box-shadow:inset 3px 0 var(--neon-cyan),0 0 18px rgba(80,242,232,.08)}.submission-intro span{color:var(--muted)}.assignment-actions{display:grid;grid-template-columns:minmax(150px,1fr) auto;gap:6px;min-width:220px}.assignment-actions button{white-space:nowrap}.attachment-list{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.zfc-motion{position:fixed;inset:0;z-index:20;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at center,rgba(18,39,62,.97),rgba(7,15,27,.99) 72%);color:#effcff;opacity:1;transition:opacity .22s ease}.zfc-motion::before{content:'';position:absolute;inset:0;background:linear-gradient(rgba(80,242,232,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(80,242,232,.035) 1px,transparent 1px);background-size:38px 38px;mask-image:linear-gradient(transparent,#000 22%,#000 78%,transparent);pointer-events:none}.zfc-motion::after{content:'';position:absolute;inset:18px;border:1px solid rgba(80,242,232,.22);box-shadow:inset 0 0 28px rgba(80,242,232,.04),0 0 24px rgba(80,242,232,.08);pointer-events:none}.zfc-motion.is-leaving{opacity:0}.motion-core{position:relative;z-index:1;display:grid;justify-items:center;gap:24px;animation:motion-arrive .55s cubic-bezier(.2,.8,.2,1) both}.motion-mark{position:relative;width:142px;aspect-ratio:1;display:grid;place-items:center}.motion-ring{position:absolute;inset:8px;border:1px solid transparent;border-radius:50%;background:conic-gradient(from 25deg,transparent 0 18%,var(--neon-cyan) 24%,transparent 34% 55%,var(--neon-blue) 62%,transparent 71% 100%) border-box;mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);mask-composite:exclude;filter:drop-shadow(0 0 7px rgba(80,242,232,.7));animation:ring-turn 2.8s linear infinite}.motion-ring-b{inset:19px;border-width:2px;background:conic-gradient(from 200deg,transparent 0 34%,var(--neon-pink) 43%,transparent 52% 81%,var(--neon-cyan) 91%,transparent 100%);animation-duration:3.6s;animation-direction:reverse;opacity:.82}.motion-ring-c{inset:31px;border-style:dashed;border-color:rgba(80,242,232,.34);animation:ring-turn 12s linear infinite;opacity:.72}.motion-wordmark{display:flex;align-items:baseline;gap:5px;text-shadow:0 0 17px rgba(80,242,232,.72)}.motion-wordmark strong{font-size:30px;letter-spacing:2px}.motion-wordmark small{font-size:10px;color:var(--neon-cyan);font-weight:800}.motion-copy{display:grid;gap:7px;text-align:center}.motion-copy strong{font-size:17px;letter-spacing:1px}.motion-copy span{color:rgba(217,243,250,.66);font-size:9px;letter-spacing:1.5px}.motion-progress{width:170px;height:2px;overflow:hidden;background:rgba(80,242,232,.16)}.motion-progress span{display:block;width:42%;height:100%;background:linear-gradient(90deg,var(--neon-blue),var(--neon-cyan),var(--neon-pink));box-shadow:0 0 12px var(--neon-cyan);animation:progress-sweep 1.1s ease-in-out infinite alternate}@keyframes ring-turn{to{transform:rotate(360deg)}}@keyframes progress-sweep{from{transform:translateX(-20%)}to{transform:translateX(160%)}}@keyframes motion-arrive{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}@media(prefers-reduced-motion:reduce){.motion-ring,.motion-progress span,.motion-core{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}@media(max-width:600px){.motion-mark{width:120px}.motion-copy span{max-width:250px;line-height:1.5}.zfc-motion::after{inset:10px}.assignment-actions{grid-template-columns:1fr}.assignment-actions button{white-space:normal}}`;
  neonStyles.textContent += '.manager-return-zone{display:grid;gap:12px;margin:18px 0 0;padding:16px 18px;border-left:4px solid var(--neon-cyan);background:color-mix(in srgb,var(--panel) 96%,var(--neon-cyan));box-shadow:inset 0 0 20px color-mix(in srgb,var(--neon-cyan) 6%,transparent),0 0 16px color-mix(in srgb,var(--neon-cyan) 9%,transparent)}.manager-return-zone h3{margin:0}.manager-return-zone .assignment-actions{max-width:700px}.manager-return-zone select{max-width:440px}';
  document.head.appendChild(neonStyles);
  document.querySelector('#side > p').textContent = 'SUPABASE REALTIME · V1.0';
  $('app').innerHTML = '<section class="auth-shell"><div class="panel auth-panel">Supabase wird verbunden …</div></section>';
  showMotion('opening', 2200);

  loadSupabaseSdk().then(() => {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    supabase.auth.onAuthStateChange((_event, nextSession) => {
      window.setTimeout(() => activateSession(nextSession), 0);
    });
  }).catch(error => renderAuthError(error.message));
})();