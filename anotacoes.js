/* ==========================================================================
   ANOTAÇÕES  (Menu > 🗒️ ANOTAÇÕES)
   Título + ícone (emoji) + texto. Tudo fica salvo no navegador (localStorage).
   ========================================================================== */
(function () {
  'use strict';
  var KEY = 'spot_anotacoes_v1';
  var EMOJIS = [
    '📝','🗒️','📌','📍','⭐','🔥','❗','❓','✅','❌','⚠️','🚨',
    '💡','🔑','🔒','📞','📱','💬','📧','📅','⏰','🕐','📆','🗓️',
    '🚚','🚛','🚐','🏍️','🚗','📦','📤','📥','🏭','🏢','🏪','🗺️',
    '💰','💵','🧾','📊','📈','📉','🧮','🏷️','🔧','🛠️','🔍','📎',
    '👤','👥','🙋','🤝','👍','👀','🎯','🏆','🎉','❤️','💚','🔔',
    '📋','📁','📂','🗂️','📄','🖊️','✏️','📚','🔗','🌐','🧠','☕'
  ];
  var notes = [], current = '📝', editingId = null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  function load() {
    try { var x = JSON.parse(localStorage.getItem(KEY)); notes = Array.isArray(x) ? x : []; } catch (e) { notes = []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(notes)); return true; }
    catch (e) { flash('Não foi possível salvar (armazenamento cheio).', 'err'); return false; }
  }
  var flashTimer;
  function flash(text, kind) {
    var el = $('notes-state'); if (!el) return;
    el.textContent = text; el.className = 'save-state ' + (kind || 'saved');
    clearTimeout(flashTimer); flashTimer = setTimeout(function () { el.textContent = ''; }, 3000);
  }
  function setEmoji(e) {
    current = (e || '').trim() || '📝';
    $('notes-emoji-btn').textContent = current;
    $('notes-emoji-grid').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.emoji === current); });
  }
  function togglePanel(show) {
    var panel = $('notes-emoji-panel');
    var open = show == null ? panel.classList.contains('hidden') : show;
    panel.classList.toggle('hidden', !open);
    $('notes-emoji-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function resetForm() {
    editingId = null;
    $('notes-title').value = ''; $('notes-text').value = ''; $('notes-emoji-custom').value = '';
    setEmoji('📝'); togglePanel(false);
    $('notes-form-title').textContent = 'Nova anotação';
    $('notes-save').textContent = '💾 Salvar anotação';
    $('notes-cancel').classList.add('hidden');
  }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function render() {
    var q = ($('notes-search').value || '').trim().toLowerCase();
    var list = notes.slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); })
      .filter(function (n) { return !q || (n.title + ' ' + n.text).toLowerCase().indexOf(q) > -1; });
    $('notes-count').textContent = notes.length;
    $('notes-list').innerHTML = list.length ? list.map(function (n) {
      return '<article class="note-item" data-note="' + esc(n.id) + '">' +
        '<div class="note-icon" aria-hidden="true">' + esc(n.emoji) + '</div>' +
        '<div class="note-body"><h4>' + esc(n.title || 'Sem título') + '</h4>' +
        '<p>' + esc(n.text).replace(/\n/g, '<br>') + '</p>' +
        '<small>' + esc(fmtDate(n.updatedAt)) + (n.updatedAt !== n.createdAt ? ' · editada' : '') + '</small></div>' +
        '<div class="note-actions"><button type="button" data-note-act="copy" title="Copiar texto">📋</button><button type="button" data-note-act="edit" title="Editar">✏️</button><button type="button" data-note-act="del" title="Excluir">🗑️</button></div>' +
        '</article>';
    }).join('') : '<p class="notes-empty">' + (notes.length ? 'Nenhuma anotação encontrada para essa busca.' : 'Nenhuma anotação ainda. Escolha um emoji, coloque um título e escreva acima.') + '</p>';
  }

  function init() {
    if (!$('notes-form')) return;
    load();
    $('notes-emoji-grid').innerHTML = EMOJIS.map(function (e) { return '<button type="button" data-emoji="' + e + '">' + e + '</button>'; }).join('');
    setEmoji('📝'); render();

    $('notes-emoji-btn').addEventListener('click', function () { togglePanel(); });
    $('notes-emoji-grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-emoji]'); if (!b) return;
      setEmoji(b.dataset.emoji); $('notes-emoji-custom').value = ''; togglePanel(false);
    });
    $('notes-emoji-custom').addEventListener('input', function () {
      var v = this.value.trim(); if (!v) return; var first = (window.Intl && Intl.Segmenter) ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(v))[0].segment : Array.from(v)[0]; setEmoji(first);
    });
    $('notes-search').addEventListener('input', render);

    $('notes-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('notes-title').value.trim(), text = $('notes-text').value.trim();
      if (!title && !text) { flash('Escreva um título ou uma anotação.', 'err'); return; }
      var now = new Date().toISOString();
      if (editingId) {
        var n = notes.find(function (x) { return x.id === editingId; });
        if (n) { n.title = title; n.text = text; n.emoji = current; n.updatedAt = now; }
      } else {
        notes.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: title, text: text, emoji: current, createdAt: now, updatedAt: now });
      }
      if (save()) { flash(editingId ? 'Anotação atualizada ✓' : 'Anotação salva ✓'); resetForm(); render(); }
    });
    $('notes-cancel').addEventListener('click', function () { resetForm(); });

    $('notes-list').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-note-act]'); if (!btn) return;
      var id = btn.closest('[data-note]').dataset.note, n = notes.find(function (x) { return x.id === id; });
      if (!n) return;
      var act = btn.dataset.noteAct;
      if (act === 'del') {
        if (confirm('Excluir a anotação "' + (n.title || 'Sem título') + '"?')) { notes = notes.filter(function (x) { return x.id !== id; }); save(); render(); if (editingId === id) resetForm(); }
      } else if (act === 'edit') {
        editingId = id; $('notes-title').value = n.title; $('notes-text').value = n.text; setEmoji(n.emoji);
        $('notes-form-title').textContent = 'Editando anotação'; $('notes-save').textContent = '💾 Salvar alterações';
        $('notes-cancel').classList.remove('hidden'); $('notes-title').focus();
        $('notes-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (act === 'copy') {
        var txt = (n.title ? n.title + '\n' : '') + n.text;
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { flash('Texto copiado ✓'); }).catch(function () { flash('Não foi possível copiar.', 'err'); });
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
