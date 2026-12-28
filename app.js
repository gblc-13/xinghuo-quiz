/* 星火刷题 · 前端逻辑
 * 纯原生 ES2020+，无构建、无外部依赖、无网络请求。
 * 数据来自 window.QUIZ_BANK（bank.js），进度保存在 localStorage。 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * 常量与基础工具
   * ------------------------------------------------------------------ */
  const STORAGE_KEY = 'xinghuo_quiz_v1';
  const TYPE_ORDER = ['single', 'multiple', 'judge', 'fill', 'essay'];
  const TYPE_FALLBACK = {
    single: '单选题',
    multiple: '多选题',
    judge: '判断题',
    fill: '填空题',
    essay: '思考题'
  };
  const ROUTES = ['home', 'setup', 'practice', 'wrong', 'stats', 'summary'];
  const SIZE_OPTIONS = [20, 50, 100, 0]; /* 0 表示全部 */

  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const toastEl = document.getElementById('toast');

  const ui = {
    wrongTab: 'unmastered',
    multiSel: new Set(),
    multiFor: null,
    toastTimer: 0
  };

  let timerSessionId = null;
  let timerTick = 0;
  let currentView = 'home';
  let deferredInstall = null;
  let storageOk = true;
  let storageWarned = false;
  let loadNotice = '';

  /* ------------------------------------------------------------------ *
   * 内联 SVG 图标（全部本地、静态）
   * ------------------------------------------------------------------ */
  const ICON_PATHS = {
    arrowLeft: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    check: '<path d="M4.5 12.5l5 5L20 6.5"/>',
    refresh: '<path d="M3.5 12a8.5 8.5 0 0 1 14.6-6L21 8.5"/><path d="M21 3.5v5h-5"/><path d="M20.5 12a8.5 8.5 0 0 1-14.6 6L3 15.5"/><path d="M3 20.5v-5h5"/>',
    chart: '<path d="M5 20V11"/><path d="M12 20V4"/><path d="M19 20v-6"/><path d="M3 20h18"/>',
    bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4L5.5 21V4.5a1 1 0 0 1 1-1Z"/>',
    home: '<path d="M3.5 10.8L12 3.5l8.5 7.3V20a.8.8 0 0 1-.8.8h-4.9v-6.1H9.2v6.1H4.3a.8.8 0 0 1-.8-.8v-9.2Z"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2v5l3.2 1.9"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.2"/><path d="M8 10V7.2a4 4 0 0 1 8 0V10"/>',
    download: '<path d="M12 3.5v11.5"/><path d="M7.2 10.5L12 15.3l4.8-4.8"/><path d="M4 20.3h16"/>',
    upload: '<path d="M12 16V4.5"/><path d="M7.2 9.3L12 4.5l4.8 4.8"/><path d="M4 20.3h16"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V4h5v3"/><path d="M6 7l.9 12.6h10.2L18 7"/><path d="M10 11v5"/><path d="M14 11v5"/>',
    alert: '<path d="M12 3.6l9.2 16.1H2.8L12 3.6Z"/><path d="M12 9.6v4.6"/><path d="M12 17.2v.2"/>',
    flag: '<path d="M5.5 21V4"/><path d="M5.5 5h12.8l-2.3 3.8 2.3 3.8H5.5"/>',
    play: '<path d="M8 5.2v13.6L19 12 8 5.2Z"/>',
    book: '<path d="M12 6.5C10.3 5 7.7 4.4 4 4.8v13.4c3.7-.4 6.3.2 8 1.7 1.7-1.5 4.3-2.1 8-1.7V4.8c-3.7-.4-6.3.2-8 1.7Z"/><path d="M12 6.5v13.4"/>',
    spark: '<path d="M12 2.5c.9 5 2.5 6.8 8.2 9.5-5.7 2.7-7.3 4.5-8.2 9.5-.9-5-2.5-6.8-8.2-9.5 5.7-2.7 7.3-4.5 8.2-9.5Z" fill="currentColor" stroke="none"/>'
  };

  function ico(name, size = 20) {
    const s = Number.isFinite(Number(size)) ? Number(size) : 20;
    return '<svg class="ico" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICON_PATHS[name] || '') + '</svg>';
  }

  function logoMark(size = 34) {
    const s = Number.isFinite(Number(size)) ? Number(size) : 34;
    return '<svg class="brand-mark" width="' + s + '" height="' + s + '" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<rect x="1" y="1" width="38" height="38" rx="11" fill="#C23A22"/>' +
      '<rect x="4.6" y="4.6" width="30.8" height="30.8" rx="7.6" fill="none" stroke="#FCF5E4" stroke-width="1" opacity=".55"/>' +
      '<path d="M20 6.4c1.25 6.6 3.25 9.1 11.7 13.6-8.45 4.5-10.45 7-11.7 13.6-1.25-6.6-3.25-9.1-11.7-13.6C16.75 15.5 18.75 13 20 6.4Z" fill="#FCF5E4"/>' +
      '<circle cx="30.6" cy="9.8" r="1.9" fill="#E8BE78"/></svg>';
  }

  /* ------------------------------------------------------------------ *
   * 通用工具
   * ------------------------------------------------------------------ */
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ESC_MAP[ch]; });
  }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function nonNegInt(v) {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  function tsOrNull(v) {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  function makeId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function letter(i) { return String.fromCharCode(65 + i); }
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pct(ratio) { return Math.round(clamp(ratio, 0, 1) * 100) + '%'; }

  /* ------------------------------------------------------------------ *
   * 题库模型
   * ------------------------------------------------------------------ */
  function buildModel() {
    const raw = window.QUIZ_BANK;
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.questions)) return null;
    const rm = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
    const seen = new Set();
    const questions = [];
    for (const item of raw.questions) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      if (!id || seen.has(id)) continue;
      const stem = typeof item.stem === 'string' ? item.stem : '';
      if (!stem.trim()) continue;
      seen.add(id);
      const type = typeof item.type === 'string' && item.type ? item.type : 'single';
      const options = Array.isArray(item.options) ? item.options.map(function (o) { return String(o == null ? '' : o); }) : [];
      const answer = Array.isArray(item.answer)
        ? item.answer.map(function (a) { return String(a == null ? '' : a).trim().toUpperCase(); }).filter(Boolean)
        : [];
      questions.push({
        id: id,
        type: type,
        stem: stem,
        chapter: typeof item.chapter === 'string' ? item.chapter : '',
        chapterName: typeof item.chapterName === 'string' ? item.chapterName : '',
        no: Number.isFinite(Number(item.no)) ? Number(item.no) : 0,
        options: options,
        answer: answer,
        answerText: typeof item.answerText === 'string' ? item.answerText : '',
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
        answerSource: typeof item.answerSource === 'string' ? item.answerSource : ''
      });
    }
    if (!questions.length) return null;
    const qById = new Map(questions.map(function (q) { return [q.id, q]; }));

    const chapterRecords = [];
    const chapterIds = new Set();
    function addChapter(id, name) {
      const key = String(id);
      if (chapterIds.has(key)) return;
      chapterIds.add(key);
      chapterRecords.push({ id: key, name: String(name || key) });
    }
    if (Array.isArray(rm.chapters)) {
      rm.chapters.forEach(function (c) { if (c && c.id != null) addChapter(c.id, c.name); });
    }
    questions.forEach(function (q) { if (q.chapter) addChapter(q.chapter, q.chapterName || q.chapter); });
    const chapters = chapterRecords.map(function (c) {
      return { id: c.id, name: c.name, count: questions.filter(function (q) { return q.chapter === c.id; }).length };
    });
    const chapterNameMap = new Map(chapters.map(function (c) { return [c.id, c.name]; }));
    questions.forEach(function (q) { if (!q.chapterName) q.chapterName = chapterNameMap.get(q.chapter) || '未分章'; });

    const typeNames = new Map();
    TYPE_ORDER.forEach(function (key) { typeNames.set(key, TYPE_FALLBACK[key]); });
    if (Array.isArray(rm.types)) {
      rm.types.forEach(function (t) {
        if (t && t.key) typeNames.set(String(t.key), String(t.name || TYPE_FALLBACK[t.key] || t.key));
      });
    }
    questions.forEach(function (q) { if (!typeNames.has(q.type)) typeNames.set(q.type, TYPE_FALLBACK[q.type] || q.type); });
    const typeKeys = [];
    TYPE_ORDER.forEach(function (key) {
      if (questions.some(function (q) { return q.type === key; })) typeKeys.push(key);
    });
    questions.forEach(function (q) {
      if (!TYPE_ORDER.includes(q.type) && !typeKeys.includes(q.type)) typeKeys.push(q.type);
    });
    const typeCounts = new Map();
    questions.forEach(function (q) { typeCounts.set(q.type, (typeCounts.get(q.type) || 0) + 1); });
    const types = typeKeys.map(function (key) {
      return { key: key, name: typeNames.get(key) || key, count: typeCounts.get(key) || 0 };
    });

    const meta = {
      title: typeof rm.title === 'string' && rm.title.trim() ? rm.title.trim() : '毛泽东思想和中国特色社会主义理论体系概论',
      shortTitle: typeof rm.shortTitle === 'string' && rm.shortTitle.trim() ? rm.shortTitle.trim() : '毛概',
      generatedAt: typeof rm.generatedAt === 'string' ? rm.generatedAt : '',
      essayNote: typeof rm.essayNote === 'string' ? rm.essayNote : '',
      total: questions.length,
      objectiveTotal: questions.filter(function (q) { return q.type !== 'essay'; }).length
    };
    return { meta: meta, questions: questions, qById: qById, chapters: chapters, types: types, typeNames: typeNames, chapterNameMap: chapterNameMap };
  }

  const qb = buildModel();

  function typeName(key) {
    if (qb && qb.typeNames.has(key)) return qb.typeNames.get(key);
    return TYPE_FALLBACK[key] || key;
  }
  function chapterName(id) {
    if (qb && qb.chapterNameMap.has(id)) return qb.chapterNameMap.get(id);
    return id || '未分章';
  }
  function courseTitle() {
    const t = qb.meta.title;
    return t.charAt(0) === '《' ? t : '《' + t + '》';
  }

  /* ------------------------------------------------------------------ *
   * 日期（Asia/Shanghai）
   * ------------------------------------------------------------------ */
  let dtf = null;
  try {
    dtf = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    });
  } catch (error) {
    dtf = null;
  }

  function shanghaiParts(date) {
    const d = date instanceof Date ? date : new Date();
    if (dtf) {
      try {
        const parts = {};
        const list = dtf.formatToParts(d);
        for (let i = 0; i < list.length; i++) parts[list[i].type] = list[i].value;
        if (parts.year && parts.month && parts.day) {
          return {
            y: Number(parts.year), m: Number(parts.month), d: Number(parts.day),
            hh: Number(parts.hour || 0) % 24, mm: Number(parts.minute || 0)
          };
        }
      } catch (error) { /* fall through */ }
    }
    const shifted = new Date(d.getTime() + 8 * 3600000);
    return {
      y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate(),
      hh: shifted.getUTCHours(), mm: shifted.getUTCMinutes()
    };
  }
  function todayKey(date) {
    const p = shanghaiParts(date || new Date());
    return p.y + '-' + pad2(p.m) + '-' + pad2(p.d);
  }
  function dateKeyOffset(key, delta) {
    const parts = key.split('-').map(Number);
    const t = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + delta));
    return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
  }
  function weekdayOf(key) {
    const parts = key.split('-').map(Number);
    const t = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return '日一二三四五六'.charAt(t.getUTCDay());
  }
  function fmtWrongDate(ts) {
    if (!ts) return '';
    const p = shanghaiParts(new Date(ts));
    const now = shanghaiParts(new Date());
    return (p.y === now.y ? '' : p.y + '年') + p.m + '月' + p.d + '日';
  }
  function fmtSessionWhen(ts) {
    if (!ts) return '';
    const p = shanghaiParts(new Date(ts));
    const key = p.y + '-' + pad2(p.m) + '-' + pad2(p.d);
    const nowKey = todayKey();
    let day;
    if (key === nowKey) day = '今天';
    else if (key === dateKeyOffset(nowKey, -1)) day = '昨天';
    else day = p.m + '月' + p.d + '日';
    return day + ' ' + pad2(p.hh) + ':' + pad2(p.mm);
  }
  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (totalSec < 1) return '不足 1 秒';
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return h + ' 小时 ' + m + ' 分';
    if (m > 0) return m + ' 分 ' + s + ' 秒';
    return s + ' 秒';
  }

  /* ------------------------------------------------------------------ *
   * 状态：默认值、读取、清洗、保存
   * ------------------------------------------------------------------ */
  function defaultSetup() {
    return {
      chapters: qb.chapters.map(function (c) { return c.id; }),
      types: qb.types.filter(function (t) { return t.count > 0 && t.key !== 'essay'; }).map(function (t) { return t.key; }),
      order: 'random',
      size: 20
    };
  }
  function emptyState() {
    return {
      version: 1,
      qstats: {},
      daily: {},
      sessions: [],
      lastSummary: null,
      activeSession: null,
      setup: defaultSetup()
    };
  }
  function rawEmptyState() {
    return { version: 1, qstats: {}, daily: {}, sessions: [], lastSummary: null, activeSession: null, setup: null };
  }
  function normalizeQstats(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    const keys = Object.keys(raw);
    for (let i = 0; i < keys.length; i++) {
      const id = keys[i];
      const v = raw[id];
      if (!isObj(v)) continue;
      const attempts = nonNegInt(v.attempts);
      const correct = Math.min(nonNegInt(v.correct), attempts);
      const wrong = Math.min(nonNegInt(v.wrong), attempts);
      if (!attempts && !correct && !wrong) continue;
      out[id] = {
        attempts: attempts,
        correct: correct,
        wrong: wrong,
        mastered: v.mastered === true,
        lastAt: tsOrNull(v.lastAt),
        lastWrongAt: tsOrNull(v.lastWrongAt)
      };
    }
    return out;
  }
  function normalizeDaily(raw) {
    const out = {};
    if (!isObj(raw)) return out;
    const keys = Object.keys(raw);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isObj(raw[key])) continue;
      const attempts = nonNegInt(raw[key].attempts);
      const correct = Math.min(nonNegInt(raw[key].correct), attempts);
      if (!attempts && !correct) continue;
      out[key] = { attempts: attempts, correct: correct };
    }
    return out;
  }
  function sanitizeConfig(c) {
    if (!isObj(c)) return null;
    const out = {};
    if (Array.isArray(c.chapters)) out.chapters = c.chapters.filter(function (x) { return typeof x === 'string'; });
    if (Array.isArray(c.types)) out.types = c.types.filter(function (x) { return typeof x === 'string'; });
    if (c.order === 'random' || c.order === 'seq') out.order = c.order;
    if (SIZE_OPTIONS.includes(Number(c.size))) out.size = Number(c.size);
    if (typeof c.source === 'string') out.source = c.source;
    return out;
  }
  function sanitizeSummary(s) {
    if (!isObj(s)) return null;
    const total = nonNegInt(s.total);
    if (!total) return null;
    const correct = Math.min(nonNegInt(s.correct), total);
    const wrongIds = Array.isArray(s.wrongIds)
      ? s.wrongIds.filter(function (id) { return typeof id === 'string' && qb && qb.qById.has(id); })
      : [];
    return {
      id: typeof s.id === 'string' && s.id ? s.id : makeId(),
      mode: s.mode === 'wrong' ? 'wrong' : 'normal',
      label: typeof s.label === 'string' && s.label ? s.label : '练习',
      total: total,
      answered: Math.min(total, nonNegInt(s.answered) || total),
      correct: correct,
      wrong: total - correct,
      wrongIds: wrongIds,
      elapsedMs: Math.max(0, Math.round(Number(s.elapsedMs) || 0)),
      startedAt: tsOrNull(s.startedAt),
      finishedAt: tsOrNull(s.finishedAt) || Date.now(),
      config: sanitizeConfig(s.config)
    };
  }
  function sanitizeSession(s) {
    if (!isObj(s) || !qb) return null;
    const queue = Array.isArray(s.queue)
      ? s.queue.filter(function (id, i, arr) { return typeof id === 'string' && qb.qById.has(id) && arr.indexOf(id) === i; })
      : [];
    if (!queue.length) return null;
    const rawResults = Array.isArray(s.results) ? s.results : [];
    const results = [];
    for (let i = 0; i < rawResults.length && i < queue.length; i++) {
      const r = rawResults[i];
      if (!isObj(r) || r.id !== queue[i] || typeof r.correct !== 'boolean') break;
      const selected = Array.isArray(r.selected) ? r.selected.map(String).slice(0, 16) : [];
      results.push({ id: r.id, selected: selected, correct: r.correct, at: tsOrNull(r.at) });
    }
    let idx = Number.isFinite(Number(s.idx)) ? Math.floor(Number(s.idx)) : 0;
    idx = clamp(idx, 0, Math.min(results.length, queue.length - 1));
    if (results.length > idx + 1) results.length = idx + 1;
    const mode = s.mode === 'wrong' ? 'wrong' : 'normal';
    return {
      id: typeof s.id === 'string' && s.id ? s.id : makeId(),
      mode: mode,
      label: typeof s.label === 'string' && s.label ? s.label : (mode === 'wrong' ? '错题重练' : '练习'),
      queue: queue,
      idx: idx,
      results: results,
      startedAt: tsOrNull(s.startedAt) || Date.now(),
      elapsedMs: Math.max(0, Math.round(Number(s.elapsedMs) || 0)),
      config: sanitizeConfig(s.config)
    };
  }
  function normalizeSetup(raw) {
    const def = defaultSetup();
    if (!isObj(raw)) return def;
    const chapterIds = new Set(qb.chapters.map(function (c) { return c.id; }));
    const typeKeys = new Set(qb.types.map(function (t) { return t.key; }));
    /* 合法空数组（用户主动清空）保留；非空但全部无效（数据损坏）回退默认值。 */
    function pickList(list, valid, fallback) {
      if (!Array.isArray(list)) return fallback;
      const picked = Array.from(new Set(list.filter(function (x) { return typeof x === 'string' && valid.has(x); })));
      return picked.length === 0 && list.length > 0 ? fallback : picked;
    }
    const chapters = pickList(raw.chapters, chapterIds, def.chapters);
    const types = pickList(raw.types, typeKeys, def.types);
    return {
      chapters: chapters,
      types: types,
      order: raw.order === 'seq' ? 'seq' : 'random',
      size: SIZE_OPTIONS.includes(Number(raw.size)) ? Number(raw.size) : 20
    };
  }
  function normalizeState(raw) {
    const out = emptyState();
    out.qstats = normalizeQstats(raw.qstats);
    out.daily = normalizeDaily(raw.daily);
    out.sessions = Array.isArray(raw.sessions)
      ? raw.sessions.map(sanitizeSummary).filter(Boolean).slice(-20)
      : [];
    out.lastSummary = sanitizeSummary(raw.lastSummary);
    out.activeSession = sanitizeSession(raw.activeSession);
    out.setup = normalizeSetup(raw.setup);
    return out;
  }
  function loadState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      storageOk = false;
    }
    if (!raw) return emptyState();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      loadNotice = '本机保存的进度已损坏，已重新开始';
      return emptyState();
    }
    if (!isObj(parsed)) {
      loadNotice = '本机保存的进度无法识别，已重新开始';
      return emptyState();
    }
    return normalizeState(parsed);
  }
  function save() {
    if (!qb) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      if (!storageWarned) {
        storageWarned = true;
        showToast('本机存储不可用，进度可能无法保存');
      }
    }
  }

  let state = qb ? loadState() : rawEmptyState();

  /* ------------------------------------------------------------------ *
   * 派生统计
   * ------------------------------------------------------------------ */
  function computeStats() {
    const chStats = new Map();
    qb.chapters.forEach(function (c) { chStats.set(c.id, { done: 0, attempts: 0, correct: 0 }); });
    const tyStats = new Map();
    qb.types.forEach(function (t) { tyStats.set(t.key, { done: 0, attempts: 0, correct: 0 }); });
    let tracked = 0, attempts = 0, correct = 0, unmastered = 0, mastered = 0;
    for (let i = 0; i < qb.questions.length; i++) {
      const q = qb.questions[i];
      const s = state.qstats[q.id];
      if (!s || s.attempts <= 0) continue;
      const c = Math.min(s.correct, s.attempts);
      tracked += 1;
      attempts += s.attempts;
      correct += c;
      if (s.wrong > 0) {
        if (s.mastered) mastered += 1;
        else unmastered += 1;
      }
      const ch = chStats.get(q.chapter);
      if (ch) { ch.done += 1; ch.attempts += s.attempts; ch.correct += c; }
      const ty = tyStats.get(q.type);
      if (ty) { ty.done += 1; ty.attempts += s.attempts; ty.correct += c; }
    }
    const today = state.daily[todayKey()] || { attempts: 0, correct: 0 };
    return {
      total: qb.questions.length,
      tracked: tracked,
      attempts: attempts,
      correct: correct,
      unmastered: unmastered,
      mastered: mastered,
      accuracy: attempts ? correct / attempts : null,
      coverage: qb.questions.length ? tracked / qb.questions.length : 0,
      todayAttempts: today.attempts || 0,
      chapters: qb.chapters.map(function (c) {
        const st = chStats.get(c.id) || { done: 0, attempts: 0, correct: 0 };
        return {
          id: c.id, name: c.name, total: c.count, done: st.done, attempts: st.attempts, correct: st.correct,
          accuracy: st.attempts ? st.correct / st.attempts : null,
          coverage: c.count ? st.done / c.count : 0
        };
      }),
      types: qb.types.map(function (t) {
        const st = tyStats.get(t.key) || { done: 0, attempts: 0, correct: 0 };
        return {
          key: t.key, name: t.name, total: t.count, done: st.done, attempts: st.attempts, correct: st.correct,
          accuracy: st.attempts ? st.correct / st.attempts : null
        };
      })
    };
  }

  function wrongItems(which) {
    const wantMastered = which === 'mastered';
    const items = qb.questions.filter(function (q) {
      const s = state.qstats[q.id];
      return !!s && s.wrong > 0 && (wantMastered ? s.mastered === true : s.mastered !== true);
    });
    items.sort(function (a, b) {
      const sa = state.qstats[a.id] || {};
      const sb = state.qstats[b.id] || {};
      if (wantMastered) {
        const ta = sa.lastAt || 0, tb = sb.lastAt || 0;
        if (tb !== ta) return tb - ta;
      }
      const wa = sa.lastWrongAt || 0, wb = sb.lastWrongAt || 0;
      if (wb !== wa) return wb - wa;
      if ((sb.wrong || 0) !== (sa.wrong || 0)) return (sb.wrong || 0) - (sa.wrong || 0);
      return (a.no || 0) - (b.no || 0);
    });
    return items;
  }
  function unmasteredIds() {
    return wrongItems('unmastered').map(function (q) { return q.id; });
  }
  function resumable() {
    const s = state.activeSession;
    return !!s && Array.isArray(s.queue) && s.queue.length > 0 && s.idx < s.queue.length ? s : null;
  }

  /* ------------------------------------------------------------------ *
   * 计时：只累计在练习页停留的时间
   * ------------------------------------------------------------------ */
  function accumulateTimer() {
    if (!timerSessionId) return;
    const s = state.activeSession;
    if (s && s.id === timerSessionId) {
      const now = performance.now();
      s.elapsedMs = Math.max(0, Math.round((Number(s.elapsedMs) || 0) + Math.max(0, now - timerTick)));
    }
    timerSessionId = null;
    timerTick = 0;
  }
  function startTimer(session) {
    if (!session) return;
    timerSessionId = session.id;
    timerTick = performance.now();
  }

  /* ------------------------------------------------------------------ *
   * 出题与作答
   * ------------------------------------------------------------------ */
  function setupPool(setup) {
    const chapters = new Set(setup.chapters);
    const types = new Set(setup.types);
    return qb.questions.filter(function (q) { return chapters.has(q.chapter) && types.has(q.type); });
  }
  function typeRank(key) {
    const i = TYPE_ORDER.indexOf(key);
    return i === -1 ? TYPE_ORDER.length : i;
  }
  function buildPool(setup) {
    let pool = setupPool(setup);
    if (setup.order === 'seq') {
      const chRank = new Map(qb.chapters.map(function (c, i) { return [c.id, i]; }));
      pool = pool.slice().sort(function (a, b) {
        const ca = chRank.has(a.chapter) ? chRank.get(a.chapter) : 999;
        const cb = chRank.has(b.chapter) ? chRank.get(b.chapter) : 999;
        if (ca !== cb) return ca - cb;
        const ta = typeRank(a.type), tb = typeRank(b.type);
        if (ta !== tb) return ta - tb;
        if ((a.no || 0) !== (b.no || 0)) return (a.no || 0) - (b.no || 0);
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      });
    } else {
      pool = shuffle(pool);
    }
    if (setup.size && setup.size > 0) pool = pool.slice(0, setup.size);
    return pool;
  }
  function createSession(opts) {
    if (!opts || !Array.isArray(opts.queue) || !opts.queue.length) return;
    accumulateTimer();
    state.activeSession = {
      id: makeId(),
      mode: opts.mode === 'wrong' ? 'wrong' : 'normal',
      label: opts.label || '练习',
      queue: opts.queue.slice(),
      idx: 0,
      results: [],
      startedAt: Date.now(),
      elapsedMs: 0,
      config: opts.config || null
    };
    ui.multiSel = new Set();
    ui.multiFor = null;
    save();
    go('#/practice');
  }
  function startNormalSession() {
    const setup = state.setup;
    const pool = buildPool(setup);
    if (!pool.length) { showToast('当前范围没有题目，请调整设置'); return; }
    let scope;
    if (setup.chapters.length === qb.chapters.length) scope = '全部章节';
    else if (setup.chapters.length === 1) scope = chapterName(setup.chapters[0]);
    else scope = setup.chapters.length + ' 个章节';
    const label = scope + ' · ' + (setup.order === 'seq' ? '顺序' : '随机') + ' ' + pool.length + ' 题';
    createSession({
      mode: 'normal',
      label: label,
      queue: pool.map(function (q) { return q.id; }),
      config: { chapters: setup.chapters.slice(), types: setup.types.slice(), order: setup.order, size: setup.size }
    });
  }
  function startWrongSession(ids, label) {
    const unique = Array.from(new Set((ids || []).filter(function (id) { return qb.qById.has(id); })));
    const queue = shuffle(unique);
    if (!queue.length) { showToast('暂时没有可重练的错题'); return; }
    createSession({
      mode: 'wrong',
      label: label || ('错题重练 · ' + queue.length + ' 题'),
      queue: queue,
      config: { source: 'wrong' }
    });
  }

  function answerKeys(q) {
    return (q.answer || []).map(function (a) { return String(a).trim().toUpperCase(); }).filter(Boolean);
  }
  const FILL_PUNCT_RE = /[\s\u3000.,;:!?'"`~\-—_()[\]{}<>\/\\|、。，；：！？·…“”‘’《》〈〉「」『』【】（）]/g;
  function normFill(value) {
    return String(value == null ? '' : value).normalize('NFKC').toLowerCase().replace(FILL_PUNCT_RE, '');
  }
  function fillCandidates(q) {
    const out = [];
    if (q.answerText && q.answerText.trim()) out.push(q.answerText.trim());
    (q.answer || []).forEach(function (a) {
      const v = String(a == null ? '' : a).trim();
      if (v && !out.includes(v)) out.push(v);
    });
    return out;
  }
  function checkFill(q, text) {
    const user = normFill(text);
    if (!user) return false;
    const candidates = fillCandidates(q);
    if (!candidates.length) return false;
    return candidates.some(function (c) { return normFill(c) === user; });
  }
  function checkObjective(q, selected) {
    const ans = answerKeys(q);
    if (q.type === 'single' || q.type === 'judge') {
      return selected.length === 1 && ans.includes(selected[0]);
    }
    const a = new Set(ans);
    const b = new Set(selected);
    if (a.size !== b.size) return false;
    let ok = true;
    a.forEach(function (k) { if (!b.has(k)) ok = false; });
    return ok;
  }
  function answerDisplay(q) {
    if (q.type === 'fill') {
      const candidates = fillCandidates(q);
      return candidates.length ? candidates.join(' / ') : '暂无标准答案';
    }
    if (q.type === 'judge') {
      return q.answerText || (answerKeys(q).includes('A') ? '正确' : '错误');
    }
    return q.answerText || answerKeys(q).join('') || '—';
  }

  /* 记录一次作答（记录后立即冻结当前题，等待手动“下一题”） */
  function submitAnswer(selectedRaw) {
    const s = resumable();
    if (!s) return;
    const idx = s.idx;
    if (s.results.length !== idx) return; /* 防止重复记录 */
    const q = qb.qById.get(s.queue[idx]);
    if (!q) return;

    let selected = [];
    let correct = false;
    if (q.type === 'fill') {
      const text = String(selectedRaw == null ? '' : selectedRaw);
      if (!text.trim()) return;
      selected = [text];
      correct = checkFill(q, text);
    } else if (q.type === 'essay') {
      const yes = selectedRaw === 'yes';
      selected = [yes ? 'A' : 'B'];
      correct = yes;
    } else if (q.type === 'multiple') {
      const valid = q.options.map(function (_, i) { return letter(i); });
      selected = Array.from(new Set((Array.isArray(selectedRaw) ? selectedRaw : []).map(String).filter(function (k) { return valid.includes(k); }))).sort();
      if (!selected.length) return;
      correct = checkObjective(q, selected);
    } else {
      const valid = q.options.map(function (_, i) { return letter(i); });
      const key = Array.isArray(selectedRaw) ? String(selectedRaw[0]) : String(selectedRaw);
      if (!valid.includes(key)) return;
      selected = [key];
      correct = checkObjective(q, selected);
    }

    const now = Date.now();
    const prev = state.qstats[q.id] || { attempts: 0, correct: 0, wrong: 0, mastered: false, lastAt: null, lastWrongAt: null };
    const hadWrong = prev.wrong > 0;
    const wasMastered = prev.mastered === true;
    prev.attempts += 1;
    prev.lastAt = now;
    if (correct) {
      prev.correct += 1;
      if (prev.wrong > 0) prev.mastered = true;
    } else {
      prev.wrong += 1;
      prev.mastered = false;
      prev.lastWrongAt = now;
    }
    state.qstats[q.id] = prev;

    const dayKey = todayKey();
    const day = state.daily[dayKey] || { attempts: 0, correct: 0 };
    day.attempts += 1;
    if (correct) day.correct += 1;
    state.daily[dayKey] = day;

    s.results.push({ id: q.id, selected: selected, correct: correct, at: now });
    ui.multiSel = new Set();
    render({ keepScroll: true, afterSubmit: true });

    if (correct && hadWrong && !wasMastered) showToast('已移入「已掌握」错题');
    else if (!correct && wasMastered) showToast('已移回「未掌握」错题');
  }

  function goNext() {
    const s = resumable();
    if (!s) return;
    if (s.results.length !== s.idx + 1) return;
    if (s.idx + 1 >= s.queue.length) {
      accumulateTimer();
      finishSession();
    } else {
      s.idx += 1;
      ui.multiSel = new Set();
      ui.multiFor = null;
      render({ focusStem: true });
    }
  }

  function finishSession() {
    const s = state.activeSession;
    if (!s) return;
    const total = s.results.length;
    if (!total) {
      state.activeSession = null;
      save();
      go('#/home');
      return;
    }
    const correct = s.results.filter(function (r) { return r.correct; }).length;
    const summary = {
      id: s.id,
      mode: s.mode,
      label: s.label,
      total: total,
      answered: total,
      correct: correct,
      wrong: total - correct,
      wrongIds: s.results.filter(function (r) { return !r.correct; }).map(function (r) { return r.id; }),
      elapsedMs: Math.max(0, Math.round(Number(s.elapsedMs) || 0)),
      startedAt: s.startedAt || null,
      finishedAt: Date.now(),
      config: s.config || null
    };
    state.sessions = (Array.isArray(state.sessions) ? state.sessions : []).concat([summary]).slice(-20);
    state.lastSummary = summary;
    state.activeSession = null;
    timerSessionId = null;
    timerTick = 0;
    save();
    go('#/summary', { replace: true });
  }

  /* ------------------------------------------------------------------ *
   * 小组件
   * ------------------------------------------------------------------ */
  function topbarMain(note) {
    return '<header class="topbar">'
      + '<a class="brand" href="#/home" aria-label="星火刷题，返回首页">' + logoMark(34) + '<span class="brand-name">星火刷题</span></a>'
      + (note ? '<span class="topbar-note">' + esc(note) + '</span>' : '')
      + '</header>';
  }

  function topbarSub(title) {
    return '<header class="topbar topbar-sub">'
      + '<a class="icon-btn" href="#/home" aria-label="返回首页">' + ico('arrowLeft', 20) + '</a>'
      + '<span class="subpage-title">' + esc(title) + '</span>'
      + '<span class="topbar-spacer" aria-hidden="true"></span>'
      + '</header>';
  }

  function tabbar(active, unmastered) {
    const badge = unmastered > 0 ? '<span class="tab-badge" aria-hidden="true">' + (unmastered > 99 ? '99+' : unmastered) + '</span>' : '';
    return '<nav class="tabbar" aria-label="主导航"><div class="tabbar-inner">'
      + '<a class="tab' + (active === 'home' ? ' is-active' : '') + '" href="#/home"' + (active === 'home' ? ' aria-current="page"' : '') + '>' + ico('home', 21) + '<span class="tab-label">首页</span></a>'
      + '<a class="tab' + (active === 'wrong' ? ' is-active' : '') + '" href="#/wrong" aria-label="错题本' + (unmastered > 0 ? '，' + unmastered + ' 道未掌握' : '') + '"' + (active === 'wrong' ? ' aria-current="page"' : '') + '>' + ico('bookmark', 21) + badge + '<span class="tab-label">错题本</span></a>'
      + '<a class="tab' + (active === 'stats' ? ' is-active' : '') + '" href="#/stats"' + (active === 'stats' ? ' aria-current="page"' : '') + '>' + ico('chart', 21) + '<span class="tab-label">统计</span></a>'
      + '</div></nav>';
  }

  function ringSvg(coverage) {
    const clamped = clamp(Number(coverage) || 0, 0, 1);
    const r = 46;
    const c = 2 * Math.PI * r;
    const dash = clamped * c;
    const pctVal = Math.round(clamped * 100);
    const arc = clamped > 0
      ? '<circle class="ring-arc" cx="60" cy="60" r="46" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + dash.toFixed(2) + ' ' + Math.max(0, c - dash).toFixed(2) + '" transform="rotate(-90 60 60)" style="--dash:' + dash.toFixed(2) + 'px"/>'
      : '';
    return '<div class="ring-wrap" role="img" aria-label="题库覆盖率 ' + pctVal + '%">'
      + '<svg class="ring" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle class="ring-track" cx="60" cy="60" r="46" fill="none" stroke-width="7"/>' + arc + '</svg>'
      + '<div class="ring-center" aria-hidden="true"><span class="ring-num">' + pctVal + '<span class="ring-unit">%</span></span><span class="ring-label">覆盖率</span></div>'
      + '</div>';
  }

  function emptyArt() {
    return '<svg class="empty-art" viewBox="0 0 150 112" aria-hidden="true" focusable="false">'
      + '<rect x="30" y="14" width="88" height="84" rx="10" fill="#FCF7EC" stroke="#231A14" stroke-width="1.5" transform="rotate(-4 74 56)"/>'
      + '<path d="M47 38h42M47 51h50M47 64h28" stroke="#231A14" stroke-width="1.6" stroke-linecap="round" opacity=".22"/>'
      + '<circle cx="106" cy="76" r="25" fill="#FCF7EC" stroke="#C23A22" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="142 18" transform="rotate(-35 106 76)"/>'
      + '<path d="M94 77l8 8 16-18" fill="none" stroke="#2F6B54" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
      + '</svg>';
  }

  function typeTag(q) {
    return '<span class="tag tag-type" data-type="' + esc(q.type) + '">' + esc(typeName(q.type)) + '</span>';
  }

  /* ------------------------------------------------------------------ *
   * 视图：首页
   * ------------------------------------------------------------------ */
  function viewHome() {
    const m = computeStats();
    const s = resumable();
    const nowParts = shanghaiParts(new Date());
    const dateText = nowParts.m + '月' + nowParts.d + '日 · 周' + weekdayOf(todayKey());
    const remaining = Math.max(0, m.total - m.tracked);
    const coverLine = m.tracked === 0
      ? '从第一题开始，慢慢来。'
      : remaining === 0
        ? '整套题库都刷过了。'
        : '还差 ' + remaining + ' 题覆盖全部';
    const accText = m.attempts ? pct(m.accuracy) : '—';
    const banner = !storageOk
      ? '<div class="notice-banner" role="alert">' + ico('alert', 17) + '<span>浏览器禁用了本机存储，本次进度不会被保存。</span></div>'
      : '';
    const continueBtn = s
      ? '<button type="button" class="continue-btn" data-act="resume" aria-label="继续上次：' + esc(s.label) + '，第 ' + (s.idx + 1) + ' 题，共 ' + s.queue.length + ' 题">'
        + '<span class="continue-icon" aria-hidden="true">' + ico('play', 18) + '</span>'
        + '<span class="continue-text"><span class="continue-title">继续上次</span><span class="continue-sub">' + esc(s.label) + '</span></span>'
        + '<span class="continue-meta"><span class="num">' + (s.idx + 1) + ' / ' + s.queue.length + '</span>' + ico('chevronRight', 18) + '</span>'
        + '</button>'
      : '';
    return '<div class="view view-home has-tabbar" data-route="home">'
      + topbarMain(dateText)
      + '<main>'
      + banner
      + '<section class="hero sheet" aria-labelledby="view-title">'
      + '<div class="hero-top"><p class="kicker">' + ico('spark', 14) + '<span>期末冲刺</span></p><span class="seal" aria-hidden="true"><span>期末</span><span>冲刺</span></span></div>'
      + '<h1 class="hero-title" id="view-title" tabindex="-1">' + esc(courseTitle()) + '</h1>'
      + '<p class="hero-meta">' + esc(qb.meta.shortTitle) + ' · ' + qb.chapters.length + ' 章 · 共 ' + m.total + ' 题</p>'
      + '<div class="hero-score">'
      + '<div class="hero-cover"><p class="small-label">已覆盖</p><p class="cover-num"><span class="num">' + m.tracked + '</span><span class="cover-den"> / ' + m.total + ' 题</span></p><p class="cover-left">' + esc(coverLine) + '</p></div>'
      + ringSvg(m.coverage)
      + '</div>'
      + '</section>'
      + '<div class="ledger" role="group" aria-label="学习概览">'
      + '<div class="ledger-cell"><span class="ledger-num">' + accText + '</span><span class="ledger-label">综合正确率</span></div>'
      + '<div class="ledger-cell"><span class="ledger-num' + (m.unmastered > 0 ? ' is-accent' : '') + '">' + m.unmastered + '</span><span class="ledger-label">未掌握错题</span></div>'
      + '<div class="ledger-cell"><span class="ledger-num">' + m.todayAttempts + '</span><span class="ledger-label">今日已刷</span></div>'
      + '</div>'
      + '<div class="cta-stack">'
      + '<button type="button" class="btn btn-primary btn-lg" data-act="go-setup"><span>开始刷题</span>' + ico('arrowRight', 20) + '</button>'
      + continueBtn
      + '</div>'
      + '<div class="tile-row">'
      + '<button type="button" class="tile" data-act="home-wrong"><span class="tile-icon" aria-hidden="true">' + ico('bookmark', 19) + '</span><span class="tile-text"><span class="tile-title">错题重练</span><span class="tile-sub">' + (m.unmastered > 0 ? m.unmastered + ' 道未掌握' : '暂无未掌握错题') + '</span></span></button>'
      + '<a class="tile" href="#/stats"><span class="tile-icon tile-icon-ink" aria-hidden="true">' + ico('chart', 19) + '</span><span class="tile-text"><span class="tile-title">学习统计</span><span class="tile-sub">' + (m.attempts > 0 ? '已练 ' + m.tracked + ' 题' : '查看成绩单') + '</span></span></a>'
      + '</div>'
      + '<div id="install-slot" hidden><button type="button" class="install-btn" data-act="install">' + ico('download', 18) + '<span>添加到主屏幕，离线也能刷</span></button></div>'
      + '<p class="footnote">' + ico('lock', 13) + '<span>进度仅保存在本机，不会上传</span></p>'
      + '</main>'
      + tabbar('home', m.unmastered)
      + '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 视图：练习设置
   * ------------------------------------------------------------------ */
  function optionClass(on) { return 'seg-btn' + (on ? ' is-on' : ''); }

  function viewSetup() {
    const setup = state.setup;
    const selectedChapters = new Set(setup.chapters);
    const selectedTypes = new Set(setup.types);
    const pool = setupPool(setup);
    const poolCount = pool.length;
    const take = setup.size === 0 ? poolCount : Math.min(setup.size, poolCount);
    const chapterChips = qb.chapters.map(function (c) {
      const on = selectedChapters.has(c.id);
      return '<button type="button" class="chip chip-chapter' + (on ? ' is-on' : '') + '" data-act="chip-chapter" data-id="' + esc(c.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="chip-name">' + esc(c.name) + '</span><span class="chip-count">' + c.count + '</span></button>';
    }).join('');
    const typeChips = qb.types.map(function (t) {
      const on = selectedTypes.has(t.key);
      return '<button type="button" class="chip chip-type' + (on ? ' is-on' : '') + '" data-act="chip-type" data-key="' + esc(t.key) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="chip-name">' + esc(t.name) + '</span><span class="chip-count">' + t.count + '</span></button>';
    }).join('');
    const order = setup.order;
    const size = setup.size;
    const sizes = SIZE_OPTIONS.map(function (v) {
      const label = v === 0 ? '全部' : String(v);
      const on = size === v;
      return '<button type="button" class="' + optionClass(on) + '" data-act="set-size" data-val="' + v + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
    }).join('');
    const poolLine = poolCount === 0
      ? '当前范围没有题目，请至少选择一个章节和一种题型'
      : '符合范围 <strong>' + poolCount + '</strong> 题 · 本轮 <strong>' + take + '</strong> 题';
    return '<div class="view view-setup" data-route="setup">'
      + topbarSub('练习设置')
      + '<main>'
      + '<div class="page-head"><h1 class="page-title" id="view-title" tabindex="-1">这一轮，练什么？</h1><p class="page-desc">选好范围和题量，剩下的交给随机。</p></div>'
      + '<section class="form-section" aria-labelledby="sec-range">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-range">练习范围</h2><div class="sec-tools"><button type="button" class="text-btn" data-act="chap-all">全部</button><button type="button" class="text-btn" data-act="chap-none">清空</button></div></div>'
      + '<div class="chip-grid chip-grid-chapters" role="group" aria-label="章节">' + chapterChips + '</div>'
      + '</section>'
      + '<section class="form-section" aria-labelledby="sec-types">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-types">题型</h2><span class="sec-aside">可多选</span></div>'
      + '<div class="chip-grid chip-grid-types" role="group" aria-label="题型">' + typeChips + '</div>'
      + '</section>'
      + '<section class="form-section" aria-labelledby="sec-order">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-order">出题顺序</h2></div>'
      + '<div class="seg seg-order" role="group" aria-label="出题顺序">'
      + '<button type="button" class="' + optionClass(order === 'random') + '" data-act="set-order" data-val="random" aria-pressed="' + (order === 'random' ? 'true' : 'false') + '"><span class="seg-title">随机</span><span class="seg-sub">打乱顺序，模拟抽题</span></button>'
      + '<button type="button" class="' + optionClass(order === 'seq') + '" data-act="set-order" data-val="seq" aria-pressed="' + (order === 'seq' ? 'true' : 'false') + '"><span class="seg-title">顺序</span><span class="seg-sub">按章节、题型依次出题</span></button>'
      + '</div>'
      + '</section>'
      + '<section class="form-section" aria-labelledby="sec-size">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-size">题量</h2><span class="sec-aside">筛选后再取题量</span></div>'
      + '<div class="seg seg-size" role="group" aria-label="题量">' + sizes + '</div>'
      + '</section>'
      + '</main>'
      + '<div class="setup-footer">'
      + '<p class="pool-line" id="pool-line" aria-live="polite">' + poolLine + '</p>'
      + '<button type="button" class="btn btn-primary btn-lg" id="setup-start" data-act="setup-start"' + (poolCount === 0 ? ' disabled' : '') + '><span>开始刷题</span>' + ico('arrowRight', 20) + '</button>'
      + '</div>'
      + '</div>';
  }

  function syncSetupUI() {
    const setup = state.setup;
    app.querySelectorAll('[data-act="chip-chapter"]').forEach(function (el) {
      const on = setup.chapters.includes(el.getAttribute('data-id'));
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    app.querySelectorAll('[data-act="chip-type"]').forEach(function (el) {
      const on = setup.types.includes(el.getAttribute('data-key'));
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    app.querySelectorAll('[data-act="set-order"]').forEach(function (el) {
      const on = el.getAttribute('data-val') === setup.order;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    app.querySelectorAll('[data-act="set-size"]').forEach(function (el) {
      const on = Number(el.getAttribute('data-val')) === setup.size;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    updateSetupLive();
  }

  function updateSetupLive() {
    const setup = state.setup;
    const pool = setupPool(setup);
    const n = pool.length;
    const take = setup.size === 0 ? n : Math.min(setup.size, n);
    const line = document.getElementById('pool-line');
    if (line) {
      line.innerHTML = n === 0
        ? '当前范围没有题目，请至少选择一个章节和一种题型'
        : '符合范围 <strong>' + n + '</strong> 题 · 本轮 <strong>' + take + '</strong> 题';
    }
    const btn = document.getElementById('setup-start');
    if (btn) btn.disabled = n === 0;
  }

  /* ------------------------------------------------------------------ *
   * 视图：练习
   * ------------------------------------------------------------------ */
  function essayBlock(q) {
    const text = typeof q.answerText === 'string' ? q.answerText : '';
    if (!text.trim()) {
      return '<div class="ref-empty">' + ico('book', 20) + '<p>原题未附参考答案，可对照教材自评</p></div>';
    }
    const isAi = q.answerSource === 'ai';
    return '<div class="ref-block">'
      + '<div class="ref-head"><span class="ref-label">' + ico('book', 15) + '<span>参考答案</span></span>' + (isAi ? '<span class="ref-badge">AI 整理 · 仅供参考</span>' : '') + '</div>'
      + '<p class="ref-text">' + esc(text) + '</p>'
      + (isAi && qb.meta.essayNote ? '<p class="ref-footnote">' + esc(qb.meta.essayNote) + '</p>' : '')
      + '</div>';
  }

  function optionsHtml(q, selected, answered) {
    const keys = q.options.map(function (_, i) { return letter(i); });
    const correctKeys = answerKeys(q);
    let html = '<div class="opts' + (q.type === 'judge' ? ' opts-judge' : '') + '" id="opt-list" role="group" aria-label="' + (q.type === 'multiple' ? '选项，可多选' : '选项') + '">';
    for (let i = 0; i < q.options.length; i++) {
      const key = keys[i];
      const isSel = answered ? selected.includes(key) : (q.type === 'multiple' && ui.multiSel.has(key));
      const isCorrect = correctKeys.includes(key);
      let cls = 'opt';
      let mark = '';
      const badge = key;
      let stateAttr = '';
      if (!answered) {
        if (q.type === 'multiple') stateAttr = ' aria-pressed="' + (isSel ? 'true' : 'false') + '"';
        if (isSel) cls += ' is-selected';
      } else {
        if (isCorrect && isSel) {
          cls += ' is-correct';
          mark = '<span class="opt-mark" aria-hidden="true">' + ico('check', 16) + '</span>';
        } else if (isCorrect) {
          cls += ' is-correct is-missed';
          mark = '<span class="opt-mark" aria-hidden="true">' + ico('check', 16) + '</span>';
        } else if (isSel) {
          cls += ' is-wrong';
          mark = '<span class="opt-mark" aria-hidden="true">' + ico('close', 16) + '</span>';
        }
      }
      html += '<button type="button" class="' + cls + '" data-act="' + (q.type === 'multiple' ? 'toggle' : 'pick') + '" data-key="' + key + '"' + stateAttr + (answered ? ' disabled' : '') + '>'
        + (q.type === 'judge' ? '' : '<span class="opt-key" aria-hidden="true">' + badge + '</span>')
        + '<span class="opt-text">' + esc(q.options[i]) + '</span>'
        + mark + '</button>';
    }
    html += '</div>';
    if (q.type === 'multiple' && !answered) {
      const n = ui.multiSel.size;
      html += '<div class="multi-actions"><p class="multi-hint" id="multi-hint" aria-live="polite">' + (n ? '已选 ' + n + ' 项' : '可多选，选好后提交') + '</p>'
        + '<button type="button" class="btn btn-submit" id="multi-submit" data-act="submit-multi"' + (n ? '' : ' disabled') + '>提交</button></div>';
    }
    return html;
  }

  function questionBody(q, selected, answered) {
    if (q.type === 'single' || q.type === 'multiple' || q.type === 'judge') {
      return optionsHtml(q, selected, answered);
    }
    if (q.type === 'fill') {
      const val = answered ? String(selected[0] == null ? '' : selected[0]) : '';
      return '<form class="fill-form" data-form="fill" novalidate>'
        + '<label class="sr-only" for="fill-input">填写答案</label>'
        + '<div class="fill-row"><input id="fill-input" class="fill-input" type="text" name="answer" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="在这里填写答案" value="' + esc(val) + '"' + (answered ? ' disabled' : '') + '>'
        + (answered ? '' : '<button type="submit" class="btn btn-submit" id="fill-submit" disabled>提交</button>')
        + '</div>'
        + '<p class="fill-hint">' + (answered ? '已提交，对照正确答案看看。' : '忽略空格和标点，填出要点即可。') + '</p>'
        + '</form>';
    }
    if (q.type === 'essay') {
      let html = essayBlock(q);
      if (!answered) {
        html += '<div class="assess" role="group" aria-label="自评掌握情况">'
          + '<button type="button" class="assess-btn assess-yes" data-act="essay-self" data-val="yes"><span class="assess-ico" aria-hidden="true">' + ico('check', 18) + '</span><span class="assess-text"><strong>会了</strong><small>能复述要点</small></span></button>'
          + '<button type="button" class="assess-btn assess-no" data-act="essay-self" data-val="no"><span class="assess-ico" aria-hidden="true">' + ico('refresh', 18) + '</span><span class="assess-text"><strong>再背背</strong><small>收进错题本</small></span></button>'
          + '</div>';
      }
      return html;
    }
    return '';
  }

  function feedbackHtml(q, result, isLast) {
    const correct = result.correct;
    const qs = state.qstats[q.id] || {};
    const title = correct ? '回答正确' : '回答错误';
    let note = '';
    if (!correct) note = '已加入错题本';
    else if (q.type === 'essay') note = '已标记为「会了」';
    else if ((qs.wrong || 0) > 0 && qs.mastered) note = '已移入「已掌握」错题';
    let extra = '';
    if (q.type === 'essay' && !correct) {
      extra = q.answerText && q.answerText.trim()
        ? '<p class="fb-extra">对照参考答案再背一遍；下一轮答对，就会移入「已掌握」。</p>'
        : '<p class="fb-extra">可对照教材自评，回头再背一遍；下一轮答对，就会移入「已掌握」。</p>';
    }
    const label = isLast ? '完成本轮并查看结果' : '下一题';
    return '<section class="feedback ' + (correct ? 'ok' : 'bad') + '" id="feedback" tabindex="-1" aria-label="作答反馈">'
      + '<div class="fb-head">'
      + '<span class="fb-stamp" aria-hidden="true">' + ico(correct ? 'check' : 'close', 18) + '</span>'
      + '<h2 class="fb-title">' + title + '</h2>'
      + (note ? '<span class="fb-note">' + esc(note) + '</span>' : '')
      + '</div>'
      + (q.type !== 'essay' ? '<p class="fb-answer"><span class="fb-answer-label">正确答案</span><span class="fb-answer-value">' + esc(answerDisplay(q)) + '</span></p>' : '')
      + (q.explanation ? '<p class="fb-exp"><span class="fb-exp-label">解析</span>' + esc(q.explanation) + '</p>' : '')
      + extra
      + '<button type="button" class="btn btn-primary btn-next" data-act="next">' + label + ico(isLast ? 'flag' : 'arrowRight', 18) + '</button>'
      + '</section>';
  }

  function viewPractice() {
    const s = resumable();
    const q = qb.qById.get(s.queue[s.idx]);
    const answered = !!s.results[s.idx];
    const result = s.results[s.idx] || null;
    const selected = result ? (result.selected || []) : [];
    if (q.type === 'multiple' && !answered && ui.multiFor !== q.id) {
      ui.multiSel = new Set();
      ui.multiFor = q.id;
    }
    if (q.type !== 'multiple') {
      ui.multiSel = new Set();
      ui.multiFor = q.id;
    }
    const idx = s.idx;
    const total = s.queue.length;
    const progressPct = total ? Math.round(((idx + 1) / total) * 100) : 0;
    const isLast = idx + 1 >= total;
    return '<div class="view view-practice" data-route="practice" data-mode="' + esc(s.mode) + '">'
      + '<header class="practice-top">'
      + '<button type="button" class="exit-btn" data-act="exit" aria-label="退出练习，返回首页">' + ico('arrowLeft', 18) + '<span>退出</span></button>'
      + '<p class="practice-scope" title="' + esc(s.label) + '">' + esc(s.label) + '</p>'
      + '<span class="practice-count" aria-label="第 ' + (idx + 1) + ' 题，共 ' + total + ' 题"><span class="num">' + (idx + 1) + '</span><span class="p-of"> / ' + total + '</span></span>'
      + '</header>'
      + '<div class="progress" role="progressbar" aria-label="本轮进度" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + (idx + 1) + '"><span class="progress-fill" style="width:' + progressPct + '%"></span></div>'
      + '<main class="practice-main">'
      + '<article class="q-sheet sheet" aria-labelledby="q-stem">'
      + '<div class="q-tags">' + typeTag(q) + '<span class="tag tag-chapter">' + esc(q.chapterName) + '</span></div>'
      + '<h1 class="q-stem" id="q-stem" tabindex="-1">' + esc(q.stem) + '</h1>'
      + questionBody(q, selected, answered)
      + '</article>'
      + (answered ? feedbackHtml(q, result, isLast) : '')
      + '</main>'
      + '</div>';
  }

  function syncMultiUI() {
    app.querySelectorAll('#opt-list .opt[data-key]').forEach(function (btn) {
      const on = ui.multiSel.has(btn.getAttribute('data-key'));
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const submit = document.getElementById('multi-submit');
    if (submit) submit.disabled = ui.multiSel.size === 0;
    const hint = document.getElementById('multi-hint');
    if (hint) hint.textContent = ui.multiSel.size ? '已选 ' + ui.multiSel.size + ' 项' : '可多选，选好后提交';
  }

  /* ------------------------------------------------------------------ *
   * 视图：错题本
   * ------------------------------------------------------------------ */
  function wrongCard(q, mastered) {
    const s = state.qstats[q.id] || {};
    const date = s.lastWrongAt ? fmtWrongDate(s.lastWrongAt) : '';
    return '<li class="w-card">'
      + '<button type="button" class="w-main" data-act="retry-one" data-id="' + esc(q.id) + '">'
      + '<span class="w-tags">' + typeTag(q) + '<span class="tag tag-chapter">' + esc(q.chapterName) + '</span>' + (s.wrong ? '<span class="w-count">错 ' + s.wrong + ' 次</span>' : '') + '</span>'
      + '<span class="w-stem">' + esc(q.stem) + '</span>'
      + '<span class="sr-only">点击重练这道题</span>'
      + '</button>'
      + '<div class="w-foot"><span class="w-date">' + (date ? '上次答错 ' + esc(date) : '还没有答错记录') + '</span>'
      + '<button type="button" class="w-action" data-act="toggle-mastered" data-id="' + esc(q.id) + '" data-val="' + (mastered ? '0' : '1') + '">' + (mastered ? '移回未掌握' : '标为已掌握') + '</button></div>'
      + '</li>';
  }

  function emptyWrong(tab, unmasteredCount) {
    if (tab === 'mastered') {
      return '<div class="empty">' + emptyArt()
        + '<h2 class="empty-title">还没有已掌握的错题</h2>'
        + '<p class="empty-desc">把未掌握的错题重练一遍，答对后会自动移到这里。</p>'
        + '<div class="empty-actions">' + (unmasteredCount > 0 ? '<button type="button" class="btn btn-outline" data-act="wrong-tab" data-val="unmastered">回到未掌握</button>' : '') + '<button type="button" class="btn btn-primary" data-act="go-setup">去刷题</button></div>'
        + '</div>';
    }
    return '<div class="empty">' + emptyArt()
      + '<h2 class="empty-title">还没有待攻克的错题</h2>'
      + '<p class="empty-desc">刷题时答错的题会自动收进这里；再答对一次，就移入「已掌握」。</p>'
      + '<div class="empty-actions"><button type="button" class="btn btn-primary" data-act="go-setup">去刷题</button></div>'
      + '</div>';
  }

  function viewWrong() {
    const tab = ui.wrongTab === 'mastered' ? 'mastered' : 'unmastered';
    const unmastered = wrongItems('unmastered');
    const mastered = wrongItems('mastered');
    const list = tab === 'mastered' ? mastered : unmastered;
    const cards = list.map(function (q) { return wrongCard(q, tab === 'mastered'); }).join('');
    const toolbar = tab === 'unmastered' && unmastered.length > 0
      ? '<div class="wrong-toolbar"><p class="wrong-toolbar-text">共 <strong class="num">' + unmastered.length + '</strong> 道待攻克，随机打乱顺序</p><button type="button" class="btn btn-primary btn-sm" data-act="retry-all" aria-label="全部重练，' + unmastered.length + ' 道未掌握错题">' + ico('refresh', 17) + '<span>全部重练</span></button></div>'
      : '';
    const note = tab === 'mastered' && mastered.length > 0
      ? '<p class="list-note">这些题答对过一次。再答错会重新回到「未掌握」。</p>'
      : '';
    const body = list.length
      ? '<ul class="wrong-list">' + cards + '</ul>'
      : emptyWrong(tab, unmastered.length);
    return '<div class="view view-wrong has-tabbar" data-route="wrong">'
      + topbarMain(unmastered.length + ' 道未掌握')
      + '<main>'
      + '<div class="page-head"><h1 class="page-title" id="view-title" tabindex="-1">错题本</h1><p class="page-desc">错过的题，再认一遍就是你的。</p></div>'
      + '<div class="tabs" role="group" aria-label="错题筛选">'
      + '<button type="button" class="tab-btn' + (tab === 'unmastered' ? ' is-on' : '') + '" data-act="wrong-tab" data-val="unmastered" aria-pressed="' + (tab === 'unmastered' ? 'true' : 'false') + '">未掌握<span class="tab-count">' + unmastered.length + '</span></button>'
      + '<button type="button" class="tab-btn' + (tab === 'mastered' ? ' is-on' : '') + '" data-act="wrong-tab" data-val="mastered" aria-pressed="' + (tab === 'mastered' ? 'true' : 'false') + '">已掌握<span class="tab-count">' + mastered.length + '</span></button>'
      + '</div>'
      + toolbar
      + note
      + body
      + '</main>'
      + tabbar('wrong', unmastered.length)
      + '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 视图：学习统计
   * ------------------------------------------------------------------ */
  function viewStats() {
    const m = computeStats();
    const nowParts = shanghaiParts(new Date());
    const dateText = nowParts.m + '月' + nowParts.d + '日 · 周' + weekdayOf(todayKey());
    const dayKeys = [];
    for (let i = 6; i >= 0; i--) dayKeys.push(dateKeyOffset(todayKey(), -i));
    const daily = dayKeys.map(function (key) {
      const d = state.daily[key] || { attempts: 0, correct: 0 };
      return { key: key, attempts: d.attempts || 0 };
    });
    const maxDay = Math.max(1, Math.max.apply(null, daily.map(function (d) { return d.attempts; })));
    const total7 = daily.reduce(function (a, d) { return a + d.attempts; }, 0);
    const chartBars = daily.map(function (d, i) {
      const isToday = i === 6;
      const h = d.attempts ? Math.max(6, Math.round((d.attempts / maxDay) * 54)) : 3;
      const label = isToday ? '今天' : Number(d.key.slice(5, 7)) + '/' + Number(d.key.slice(8, 10));
      return '<div class="day' + (isToday ? ' is-today' : '') + '">'
        + '<span class="day-val">' + (d.attempts || '') + '</span>'
        + '<span class="day-track"><span class="day-bar" style="height:' + h + 'px"></span></span>'
        + '<span class="day-label">' + label + '</span>'
        + '</div>';
    }).join('');
    const chartAlt = '近 7 天刷题：' + daily.map(function (d) {
      return (d.key === todayKey() ? '今天' : Number(d.key.slice(5, 7)) + '月' + Number(d.key.slice(8, 10)) + '日') + ' ' + d.attempts + ' 题';
    }).join('，');
    const chapterRows = m.chapters.map(function (c) {
      const cov = Math.round(c.coverage * 100);
      return '<div class="c-row">'
        + '<div class="c-head"><span class="c-name">' + esc(c.name) + '</span><span class="c-nums">已做 <strong class="num">' + c.done + '</strong> / ' + c.total + ' 题</span></div>'
        + '<div class="c-bar-row"><span class="c-bar" role="img" aria-label="' + esc(c.name) + '覆盖 ' + cov + '%"><span style="width:' + cov + '%"></span></span>'
        + '<span class="c-acc">' + (c.attempts > 0 ? '正确率 <strong class="num">' + pct(c.accuracy) + '</strong>' : '尚未练习') + '</span></div>'
        + '</div>';
    }).join('');
    /* 只展示真实存在的题型：题量或作答次数为 0 的类型（如当前题库的填空题）不出现。 */
    const typeRows = m.types.filter(function (t) { return t.total > 0 || t.attempts > 0; }).map(function (t) {
      const acc = t.attempts > 0 ? Math.round(t.accuracy * 100) : 0;
      return '<div class="t-row">'
        + '<div class="t-head"><span class="t-name">' + esc(t.name) + '</span><span class="t-meta">作答 <strong class="num">' + t.attempts + '</strong> 次 · 正确率 <strong class="num">' + (t.attempts > 0 ? acc + '%' : '—') + '</strong></span></div>'
        + '<span class="t-bar" role="img" aria-label="' + esc(t.name) + '正确率 ' + (t.attempts > 0 ? acc + '%' : '暂无数据') + '"><span style="width:' + acc + '%"></span></span>'
        + '</div>';
    }).join('');
    const recents = (state.sessions || []).slice(-8).reverse();
    const recentRows = recents.map(function (s) {
      const acc = s.total ? Math.round((s.correct / s.total) * 100) : 0;
      return '<li class="s-row">'
        + '<div class="s-main"><span class="s-label">' + esc(s.label) + '</span><span class="s-when">' + ico('clock', 13) + '<span>' + esc(fmtSessionWhen(s.finishedAt)) + '</span></span></div>'
        + '<div class="s-side"><span class="s-pct' + (s.wrong === 0 ? ' is-full' : '') + '">' + acc + '%</span><span class="s-frac">' + (s.answered || s.total) + ' / ' + s.total + ' 题</span></div>'
        + '</li>';
    }).join('');
    const reportScore = m.attempts ? Math.round(m.accuracy * 100) : null;
    return '<div class="view view-stats has-tabbar" data-route="stats">'
      + topbarMain(dateText)
      + '<main>'
      + '<div class="page-head"><h1 class="page-title" id="view-title" tabindex="-1">学习统计</h1><p class="page-desc">把每一次作答，记成看得见的进步。</p></div>'
      + '<section class="report sheet" aria-label="学习概览">'
      + '<div class="report-top"><div><p class="report-label">综合正确率</p><p class="report-score"><span class="num">' + (reportScore === null ? '—' : reportScore) + '</span>' + (reportScore === null ? '' : '<span class="unit">%</span>') + '</p><p class="report-line">已练 <strong class="num">' + m.tracked + '</strong> / ' + m.total + ' 题 · 总作答 <strong class="num">' + m.attempts + '</strong> 次</p></div><span class="stamp-round" aria-hidden="true">阅</span></div>'
      + '<div class="report-grid">'
      + '<div><span class="report-k">今日刷题</span><span class="report-v num">' + m.todayAttempts + '</span></div>'
      + '<div><span class="report-k">未掌握错题</span><span class="report-v num' + (m.unmastered > 0 ? ' is-accent' : '') + '">' + m.unmastered + '</span></div>'
      + '<div><span class="report-k">已掌握错题</span><span class="report-v num">' + m.mastered + '</span></div>'
      + '</div>'
      + '</section>'
      + '<section class="stat-sec" aria-labelledby="sec-week">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-week">近 7 天</h2><span class="sec-aside">共 ' + total7 + ' 次作答</span></div>'
      + '<div class="panel chart-panel">' + (total7 > 0
        ? '<div class="chart" role="img" aria-label="' + esc(chartAlt) + '">' + chartBars + '</div>'
        : '<p class="panel-empty">最近七天还没有刷题记录，今天开个头吧。</p>') + '</div>'
      + '</section>'
      + '<section class="stat-sec" aria-labelledby="sec-chapters">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-chapters">章节掌握</h2><span class="sec-aside">覆盖率与正确率</span></div>'
      + '<div class="panel chapter-panel">' + chapterRows + '</div>'
      + '</section>'
      + '<section class="stat-sec" aria-labelledby="sec-types">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-types">题型表现</h2><span class="sec-aside">正确率与作答次数</span></div>'
      + '<div class="panel type-panel">' + typeRows + '</div>'
      + '</section>'
      + '<section class="stat-sec" aria-labelledby="sec-recent">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-recent">最近练习</h2><span class="sec-aside">保留最近 20 次</span></div>'
      + '<div class="panel recent-panel">' + (recentRows ? '<ul class="s-list">' + recentRows + '</ul>' : '<p class="panel-empty">还没有完成的练习。做完一组，这里会留下记录。</p>') + '</div>'
      + '</section>'
      + '<section class="stat-sec" aria-labelledby="sec-backup">'
      + '<div class="sec-head"><h2 class="sec-title" id="sec-backup">数据备份</h2></div>'
      + '<div class="panel backup-panel"><p class="backup-desc">进度只保存在这台设备的浏览器里。换网址或换手机前，先导出这份进度；在新设备上导入就能接着刷。</p>'
      + '<div class="backup-actions">'
      + '<button type="button" class="backup-btn" data-act="export-progress">' + ico('download', 18) + '<span>导出进度</span></button>'
      + '<button type="button" class="backup-btn" data-act="import-open">' + ico('upload', 18) + '<span>导入进度</span></button>'
      + '</div>'
      + '<input type="file" id="import-file" class="sr-only" accept="application/json,.json" tabindex="-1" aria-hidden="true">'
      + '</div>'
      + '</section>'
      + '<div class="danger-zone">'
      + '<button type="button" class="danger-link" data-act="reset-open">' + ico('trash', 16) + '<span>重置全部数据</span></button>'
      + '<p class="danger-note">会清空进度、错题本与练习记录。重置前可以先导出备份。</p>'
      + '</div>'
      + '</main>'
      + tabbar('stats', m.unmastered)
      + '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 视图：本轮成绩
   * ------------------------------------------------------------------ */
  function viewSummary() {
    const sum = state.lastSummary;
    const accuracy = sum.total ? sum.correct / sum.total : 0;
    const allCorrect = sum.wrong === 0;
    const retryable = sum.wrongIds && sum.wrongIds.length > 0;
    const when = fmtSessionWhen(sum.finishedAt);
    const headline = allCorrect ? '全对，红笔无题可批。' : '批改完成，错题已收好。';
    const wrongNote = allCorrect
      ? '<p class="result-note is-ok">' + ico('check', 16) + '<span>这一轮没有错题。趁热再来一组，把手感留住。</span></p>'
      : '<p class="result-note">' + ico('bookmark', 16) + '<span>本轮错题 <strong class="num">' + sum.wrong + '</strong> 道，已收入错题本；答对一次就会移到「已掌握」。</span></p>';
    return '<div class="view view-summary" data-route="summary">'
      + topbarMain('成绩单')
      + '<main>'
      + '<div class="page-head"><p class="kicker">' + ico('spark', 13) + '<span>本轮成绩</span></p><h1 class="page-title summary-heading" id="view-title" tabindex="-1">' + esc(headline) + '</h1><p class="page-desc">' + esc(sum.label) + ' · ' + esc(when) + '</p></div>'
      + '<section class="result-sheet sheet" aria-label="本轮成绩单">'
      + '<div class="result-top"><div><p class="result-label">正确率</p><p class="result-score"><span class="num">' + Math.round(accuracy * 100) + '</span><span class="unit">%</span></p><p class="result-sub">共 ' + sum.total + ' 题 · 答对 ' + sum.correct + ' 题 · 答错 ' + sum.wrong + ' 题</p></div><span class="stamp-round" aria-hidden="true">阅</span></div>'
      + '<div class="result-grid">'
      + '<div><span class="result-k">答对</span><span class="result-v num">' + sum.correct + '</span></div>'
      + '<div><span class="result-k">答错</span><span class="result-v num">' + sum.wrong + '</span></div>'
      + '<div><span class="result-k">用时</span><span class="result-v result-time">' + esc(formatDuration(sum.elapsedMs)) + '</span></div>'
      + '</div>'
      + wrongNote
      + '</section>'
      + '<div class="summary-actions">'
      + (retryable ? '<button type="button" class="btn btn-primary btn-lg" data-act="retry-round"><span>重做本轮错题</span><span class="btn-count">' + sum.wrong + ' 道</span></button>' : '')
      + '<button type="button" class="btn ' + (retryable ? 'btn-outline' : 'btn-primary btn-lg') + '" data-act="again"><span>再来一组</span>' + (retryable ? '' : ico('arrowRight', 18)) + '</button>'
      + '<button type="button" class="btn btn-ghost" data-act="go-home">回首页</button>'
      + '</div>'
      + '</main>'
      + '</div>';
  }

  /* ------------------------------------------------------------------ *
   * 备份、导入、重置、安装
   * ------------------------------------------------------------------ */
  function exportProgress() {
    try {
      accumulateTimer();
      save();
      const data = JSON.stringify(state, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const d = shanghaiParts(new Date());
      const name = '星火刷题-进度-' + d.y + pad2(d.m) + pad2(d.d) + '.json';
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { a.remove(); } catch (error) { /* ignore */ }
        try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      }, 1200);
      showToast('进度文件已导出');
    } catch (error) {
      showToast('导出失败，请稍后再试');
    }
  }

  function parseBackup(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      return null;
    }
    if (!isObj(data) || !isObj(data.qstats) || !isObj(data.daily)) return null;
    if (data.sessions !== undefined && !Array.isArray(data.sessions)) return null;
    if (data.lastSummary !== undefined && data.lastSummary !== null && !isObj(data.lastSummary)) return null;
    if (data.activeSession !== undefined && data.activeSession !== null && !isObj(data.activeSession)) return null;
    if (data.setup !== undefined && data.setup !== null && !isObj(data.setup)) return null;
    const entries = Object.entries(data.qstats);
    if (entries.length > 20000) return null;
    for (let i = 0; i < entries.length; i++) {
      const id = entries[i][0];
      const v = entries[i][1];
      if (typeof id !== 'string' || !isObj(v)) return null;
      if (v.attempts !== undefined && !Number.isFinite(Number(v.attempts))) return null;
      if (v.correct !== undefined && !Number.isFinite(Number(v.correct))) return null;
      if (v.wrong !== undefined && !Number.isFinite(Number(v.wrong))) return null;
    }
    const hasDaily = Object.keys(data.daily).length > 0;
    if (data.version !== 1 && entries.length === 0 && !hasDaily && !(Array.isArray(data.sessions) && data.sessions.length)) return null;
    return data;
  }

  function previewBackup(data) {
    const entries = Object.entries(data.qstats);
    let attempted = 0, attempts = 0;
    entries.forEach(function (entry) {
      const v = entry[1];
      const a = nonNegInt(v && v.attempts);
      if (a > 0) attempted += 1;
      attempts += a;
    });
    const sessionsCount = Array.isArray(data.sessions) ? data.sessions.length : 0;
    if (attempted === 0 && attempts === 0 && sessionsCount === 0) return '文件里还没有刷题记录，导入后会得到一份空进度。';
    return '文件里记录了已练 ' + attempted + ' 题、总作答 ' + attempts + ' 次、' + sessionsCount + ' 条练习记录。';
  }

  function applyImport(data) {
    accumulateTimer();
    timerSessionId = null;
    timerTick = 0;
    state = normalizeState(data);
    ui.wrongTab = 'unmastered';
    ui.multiSel = new Set();
    ui.multiFor = null;
    save();
    go('#/home');
    showToast('进度已导入');
  }

  async function handleImportFile(file) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('文件太大，不像是进度备份');
      return;
    }
    let text = '';
    try {
      text = await file.text();
    } catch (error) {
      showToast('读取文件失败，请重试');
      return;
    }
    const parsed = parseBackup(text);
    if (!parsed) {
      showToast('文件格式不正确，没有导入任何内容');
      return;
    }
    const preview = previewBackup(parsed);
    openModal({
      title: '导入这份进度？',
      body: '<p>' + esc(preview) + '</p><p class="modal-warn">导入后会覆盖这台设备上的当前进度，替换后无法撤销。</p>',
      text: preview + '\n导入后会覆盖这台设备上的当前进度，替换后无法撤销。',
      confirmLabel: '覆盖并导入',
      cancelLabel: '取消',
      danger: false,
      onConfirm: function () { applyImport(parsed); }
    });
  }

  function resetAll() {
    accumulateTimer();
    timerSessionId = null;
    timerTick = 0;
    state = emptyState();
    ui.wrongTab = 'unmastered';
    ui.multiSel = new Set();
    ui.multiFor = null;
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* ignore */ }
    save();
    go('#/home');
    showToast('已重置全部数据');
  }

  function openResetModal() {
    openModal({
      title: '重置全部数据？',
      body: '<p>会清空刷题进度、错题本、练习记录和练习设置，且无法恢复。</p><p class="modal-warn">如果还想保留，建议先导出进度备份。</p>',
      text: '会清空刷题进度、错题本、练习记录和练习设置，且无法恢复。如果还想保留，建议先导出进度备份。',
      confirmLabel: '确认重置',
      cancelLabel: '取消',
      danger: true,
      onConfirm: resetAll
    });
  }

  function openModal(opts) {
    if (!modalRoot) {
      if (typeof opts.onConfirm === 'function' && window.confirm((opts.title || '') + '\n\n' + (opts.text || ''))) opts.onConfirm();
      return;
    }
    modalRoot.innerHTML = '';
    const cancelLabel = esc(opts.cancelLabel || '取消');
    const confirmLabel = esc(opts.confirmLabel || '确定');
    modalRoot.innerHTML = '<dialog class="modal" aria-labelledby="modal-title">'
      + '<div class="modal-card">'
      + '<h2 class="modal-title" id="modal-title">' + esc(opts.title || '') + '</h2>'
      + '<div class="modal-body">' + (opts.body || '') + '</div>'
      + '<div class="modal-actions">'
      + '<button type="button" class="btn btn-ghost modal-cancel" data-modal="cancel" autofocus>' + cancelLabel + '</button>'
      + '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + ' modal-confirm" data-modal="confirm">' + confirmLabel + '</button>'
      + '</div></div></dialog>';
    const dlg = modalRoot.querySelector('dialog');
    if (!dlg) return;
    const cleanup = function () { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); };
    const close = function () {
      try {
        if (dlg.open) dlg.close(); else cleanup();
      } catch (error) { cleanup(); }
    };
    dlg.addEventListener('close', cleanup);
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    const cancelBtn = dlg.querySelector('[data-modal="cancel"]');
    const confirmBtn = dlg.querySelector('[data-modal="confirm"]');
    if (cancelBtn) cancelBtn.addEventListener('click', close);
    if (confirmBtn) confirmBtn.addEventListener('click', function () {
      close();
      try {
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
      } catch (error) { /* ignore */ }
    });
    const fallback = function () {
      cleanup();
      if (typeof opts.onConfirm === 'function' && window.confirm((opts.title || '') + '\n\n' + (opts.text || ''))) opts.onConfirm();
    };
    if (typeof dlg.showModal === 'function') {
      try { dlg.showModal(); } catch (error) { fallback(); }
    } else {
      fallback();
    }
  }

  async function promptInstall() {
    const ev = deferredInstall;
    if (!ev) return;
    deferredInstall = null;
    try {
      ev.prompt();
      if (ev.userChoice && typeof ev.userChoice.then === 'function') {
        const choice = await ev.userChoice;
        if (choice && choice.outcome === 'accepted') showToast('已添加到主屏幕');
      }
    } catch (error) { /* 用户取消或环境不支持 */ }
    syncInstallSlot();
  }

  function syncInstallSlot() {
    const slot = document.getElementById('install-slot');
    if (slot) slot.hidden = !deferredInstall;
  }

  /* ------------------------------------------------------------------ *
   * 路由、渲染与滚动
   * ------------------------------------------------------------------ */
  function currentRoute() {
    const raw = String(location.hash || '').replace(/^#\/?/, '').split('?')[0];
    if (!raw) return 'home';
    return ROUTES.includes(raw) ? raw : null;
  }
  function safeReplaceHash(hash) {
    try {
      history.replaceState(null, '', hash);
    } catch (error) {
      try { location.hash = hash; } catch (e2) { /* ignore */ }
    }
  }
  function go(hash, options) {
    const opts = options || {};
    if (location.hash === hash) {
      render({ focusView: true });
      return;
    }
    if (opts.replace) {
      safeReplaceHash(hash);
      render({ focusView: true });
      return;
    }
    location.hash = hash;
  }

  function revealFeedback() {
    const fb = document.getElementById('feedback');
    if (!fb) return;
    try { fb.focus({ preventScroll: true }); } catch (error) { try { fb.focus(); } catch (e2) { /* ignore */ } }
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    requestAnimationFrame(function () {
      const h = fb.getBoundingClientRect().height;
      const block = h > window.innerHeight * 0.7 ? 'start' : 'center';
      try {
        fb.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: block });
      } catch (error) {
        try { fb.scrollIntoView(); } catch (e2) { /* ignore */ }
      }
    });
  }

  function focusStem() {
    const stem = document.getElementById('q-stem');
    if (!stem) return;
    try { stem.focus({ preventScroll: true }); } catch (error) { try { stem.focus(); } catch (e2) { /* ignore */ } }
  }

  function render(options) {
    const opts = options || {};
    if (!qb) {
      app.innerHTML = fatalView();
      return;
    }
    accumulateTimer();
    save();
    const scrollBefore = window.scrollY;
    let route = currentRoute();
    if (!route) { route = 'home'; safeReplaceHash('#/home'); }
    if (route === 'practice' && !resumable()) { route = 'home'; safeReplaceHash('#/home'); }
    if (route === 'summary' && !state.lastSummary) { route = 'home'; safeReplaceHash('#/home'); }
    currentView = route;

    let html = '';
    if (route === 'home') html = viewHome();
    else if (route === 'setup') html = viewSetup();
    else if (route === 'practice') html = viewPractice();
    else if (route === 'wrong') html = viewWrong();
    else if (route === 'stats') html = viewStats();
    else if (route === 'summary') html = viewSummary();
    app.innerHTML = html;

    if (opts.keepScroll) {
      window.scrollTo(0, scrollBefore);
    } else {
      window.scrollTo(0, 0);
    }
    syncInstallSlot();

    if (route === 'practice') {
      const s = resumable();
      if (s) {
        startTimer(s);
        if (opts.afterSubmit) {
          requestAnimationFrame(function () { revealFeedback(); });
        } else {
          requestAnimationFrame(function () { focusStem(); });
        }
      }
    } else if (opts.focusSel) {
      const el = document.querySelector(opts.focusSel);
      if (el) { try { el.focus({ preventScroll: true }); } catch (error) { /* ignore */ } }
    } else if (opts.focusView) {
      const title = document.getElementById('view-title');
      if (title) { try { title.focus({ preventScroll: true }); } catch (error) { /* ignore */ } }
    }
  }

  function fatalView() {
    return '<div class="view view-fatal" data-route="fatal"><main class="fatal">'
      + '<div class="fatal-mark">' + logoMark(56) + '</div>'
      + '<h1 class="fatal-title">题库没有加载成功</h1>'
      + '<p class="fatal-desc">请确认 bank.js 与页面在同一目录，然后刷新重试。</p>'
      + '<button type="button" class="btn btn-primary" data-act="reload">' + ico('refresh', 18) + '<span>重新加载</span></button>'
      + '</main></div>';
  }

  /* ------------------------------------------------------------------ *
   * 提示条
   * ------------------------------------------------------------------ */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = String(message == null ? '' : message);
    toastEl.classList.add('is-on');
    if (ui.toastTimer) clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(function () {
      ui.toastTimer = 0;
      toastEl.classList.remove('is-on');
    }, 2600);
  }

  /* ------------------------------------------------------------------ *
   * 交互动作
   * ------------------------------------------------------------------ */
  function handleAction(act, el) {
    switch (act) {
      case 'go-setup': go('#/setup'); break;
      case 'go-home': go('#/home'); break;
      case 'resume':
        if (resumable()) go('#/practice');
        else go('#/home');
        break;
      case 'home-wrong': {
        const ids = unmasteredIds();
        if (ids.length) startWrongSession(ids);
        else go('#/wrong');
        break;
      }
      case 'install': promptInstall(); break;
      case 'chip-chapter': {
        const id = el.getAttribute('data-id');
        if (!id) break;
        const arr = state.setup.chapters;
        const i = arr.indexOf(id);
        if (i === -1) arr.push(id); else arr.splice(i, 1);
        save();
        syncSetupUI();
        break;
      }
      case 'chip-type': {
        const key = el.getAttribute('data-key');
        if (!key) break;
        const arr = state.setup.types;
        const i = arr.indexOf(key);
        if (i === -1) arr.push(key); else arr.splice(i, 1);
        save();
        syncSetupUI();
        break;
      }
      case 'chap-all':
        state.setup.chapters = qb.chapters.map(function (c) { return c.id; });
        save();
        syncSetupUI();
        break;
      case 'chap-none':
        state.setup.chapters = [];
        save();
        syncSetupUI();
        break;
      case 'set-order': {
        const v = el.getAttribute('data-val');
        if (v === 'seq' || v === 'random') {
          state.setup.order = v;
          save();
          syncSetupUI();
        }
        break;
      }
      case 'set-size': {
        const v = Number(el.getAttribute('data-val'));
        if (SIZE_OPTIONS.includes(v)) {
          state.setup.size = v;
          save();
          syncSetupUI();
        }
        break;
      }
      case 'setup-start': startNormalSession(); break;
      case 'exit': go('#/home'); break;
      case 'pick': {
        const key = el.getAttribute('data-key');
        if (key) submitAnswer([key]);
        break;
      }
      case 'toggle': {
        const s = resumable();
        if (!s || s.results.length !== s.idx) break;
        const key = el.getAttribute('data-key');
        if (!key) break;
        if (ui.multiSel.has(key)) ui.multiSel.delete(key); else ui.multiSel.add(key);
        syncMultiUI();
        break;
      }
      case 'submit-multi':
        if (ui.multiSel.size > 0) submitAnswer(Array.from(ui.multiSel));
        break;
      case 'essay-self':
        submitAnswer(el.getAttribute('data-val') === 'yes' ? 'yes' : 'no');
        break;
      case 'next': goNext(); break;
      case 'wrong-tab': {
        const v = el.getAttribute('data-val');
        if (v === 'mastered' || v === 'unmastered') {
          ui.wrongTab = v;
          render({ keepScroll: true, focusSel: '[data-act="wrong-tab"][data-val="' + v + '"]' });
        }
        break;
      }
      case 'retry-all': {
        const ids = unmasteredIds();
        if (ids.length) startWrongSession(ids);
        break;
      }
      case 'retry-one': {
        const id = el.getAttribute('data-id');
        if (id && qb.qById.has(id)) startWrongSession([id]);
        break;
      }
      case 'toggle-mastered': {
        const id = el.getAttribute('data-id');
        const toMastered = el.getAttribute('data-val') === '1';
        const s = state.qstats[id];
        if (!s) break;
        s.mastered = toMastered;
        save();
        render({ keepScroll: true, focusSel: '[data-act="wrong-tab"][aria-pressed="true"]' });
        showToast(toMastered ? '已移入「已掌握」' : '已移回「未掌握」');
        break;
      }
      case 'retry-round': {
        const sum = state.lastSummary;
        if (sum && sum.wrongIds && sum.wrongIds.length) startWrongSession(sum.wrongIds);
        break;
      }
      case 'again': go('#/setup'); break;
      case 'reset-open': openResetModal(); break;
      case 'export-progress': exportProgress(); break;
      case 'import-open': {
        const input = document.getElementById('import-file');
        if (input) input.click();
        break;
      }
      case 'reload': {
        try { location.reload(); } catch (error) { /* ignore */ }
        break;
      }
      default: break;
    }
  }

  function bindEvents() {
    app.addEventListener('click', function (e) {
      const target = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!target || !app.contains(target)) return;
      handleAction(target.getAttribute('data-act'), target);
    });
    app.addEventListener('submit', function (e) {
      const form = e.target;
      if (!form || form.getAttribute('data-form') !== 'fill') return;
      e.preventDefault();
      const input = form.querySelector('input');
      const value = input ? input.value : '';
      if (!value || !value.trim()) {
        if (input) input.focus();
        return;
      }
      submitAnswer(value);
    });
    app.addEventListener('input', function (e) {
      const target = e.target;
      if (target && target.id === 'fill-input') {
        const btn = document.getElementById('fill-submit');
        if (btn) btn.disabled = !target.value || !target.value.trim();
      }
    });
    app.addEventListener('change', function (e) {
      const target = e.target;
      if (target && target.id === 'import-file' && target.files && target.files[0]) {
        const file = target.files[0];
        try { target.value = ''; } catch (error) { /* ignore */ }
        handleImportFile(file);
      }
    });
    window.addEventListener('hashchange', function () { render({ focusView: true }); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        accumulateTimer();
        save();
      } else if (currentView === 'practice') {
        const s = resumable();
        if (s && !timerSessionId) startTimer(s);
      }
    });
    window.addEventListener('pagehide', function () {
      accumulateTimer();
      save();
    });
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstall = e;
      syncInstallSlot();
    });
    window.addEventListener('appinstalled', function () {
      deferredInstall = null;
      syncInstallSlot();
    });
  }

  function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      window.addEventListener('load', function () {
        try {
          navigator.serviceWorker.register('./sw.js').catch(function () { /* 局域网 http 等环境不支持时忽略 */ });
        } catch (error) { /* ignore */ }
      });
    } catch (error) { /* ignore */ }
  }

  function boot() {
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      safeReplaceHash('#/home');
    }
    bindEvents();
    initServiceWorker();
    if (!qb) {
      app.innerHTML = fatalView();
      return;
    }
    render({ focusView: false });
    if (loadNotice) {
      const notice = loadNotice;
      loadNotice = '';
      setTimeout(function () { showToast(notice); }, 500);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
