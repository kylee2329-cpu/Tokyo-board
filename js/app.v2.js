/* app.js — 도쿄 출장 보드
 * localStorage 자동 저장 · 오프라인 100% (외부 요청 없음)
 */
(() => {
  'use strict';

  const KEY = 'tokyo-board:v2';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uid = () => 'x' + Math.random().toString(36).slice(2, 9);

  /* ── 저장소 ─────────────────────────────── */
  let state;

  /* v2 시드에 있던 일정 제목 — v3에서 내용이 바뀐 항목만 교체한다.
     사용자가 직접 추가한 일정은 이 목록에 없으므로 그대로 남는다. */
  const LEGACY_SCHEDULE_TITLES = [
    '학점은행제 기말고사 — 출국 전에 응시 가능한 과목 먼저 보기 (12/10~13과 겹침)',
    '레노버 노트북에 범용공동인증서 설치·시험 환경 점검 (등록 PC 2대, 남은 슬롯 1대)',
    '12/6(일) 13주차 강의 출석 마감',
    '항공권(12/10 출국)·숙소(12/10~12/12 2박) 예약 → 예약·패스 탭에 입력',
    '배지 참관일 확인 — 12/11 마지막 날 입장 가능한지 주최 측에 문의',
    'eSIM 준비 · 돼지코(A타입 100V) · 배지 PDF A4 컬러 인쇄',
    '엔화 환전 · 스이카/교통권 결제 수단 확인',
    '출국 — 인천 → 도쿄 (오전 출발 · 항공편·시간 미정)',
    '입국 심사 · 숙소 체크인 (짐 맡기고 바로 전시장으로)',
    'Wellness Tokyo 2026 Day 2 참관 — 아리아케 GYM-EX (10:00~17:00, 배지 지참)',
    '관심 부스 상담 · 명함 교환 (스킨케어·이너뷰티·안티에이징)',
    '전시 마감 · 자료 정리',
    '기말고사 응시 시간 확보 (과목당 60분)',
    'Wellness Tokyo 2026 마지막 날 — 참관 · 바이어/부스 미팅 (10:00~17:00)',
    '관심 기업 후속 미팅 · 회사 소개서 전달',
    '기말고사 응시 (과목당 60분)',
    '체크아웃 · 공항 이동 (짐은 프런트 보관)',
    '귀국 — 도쿄 → 인천 (항공편·시간 미정)',
    '배지·자료·영수증 정리',
    '⚠️ 귀국 후 12/13(일) 학점은행제 14주차 마감 · 기말고사 남은 과목 최종 마감 — 오늘 안에 정리'
  ];

  /* v2 준비물 문구 → v3 문구 (같은 항목이 두 줄로 남지 않게) */
  const PACKING_REMAP = {
    '여권 (유효기간 6개월 이상 확인)': '여권 (만료 2027-02-21 · 항공사 확인 완료, 자체 6개월 제한 없음)',
    '항공권 e-티켓 · 탑승권': '항공권 e-티켓 · 탑승권 (출국 PNR QY5AY3 / 귀국 M99D25)',
    'Wellness Tokyo 배지 PDF (A4 컬러 인쇄)': 'Wellness Tokyo 배지 PDF A4 컬러 인쇄 (본인·민영)',
    '패딩·코트 (12월 초 최고 11~13℃)': '패딩·코트 (출장 3일 5~11℃ 예보)',
    '접이식 우산': '접이식 우산 (12/10 비 92% · 12/12 비 75% 예보)',
    '엔화 현금 (환전)': '엔화 현금 (환전 · 100엔 820.69원 기준)'
  };

  /* v2 시드의 메모 문구 — 사용자가 직접 쓴 메모는 덮어쓰지 않는다. */
  const V2_NOTE_PREFIXES = [
    '예약하면 여기에',
    '공항→숙소',
    '출국 전에 설치',
    '사전등록·배지 발급 완료',
    '무료 동반 참관 등록 완료'
  ];
  const isSeedNote = (note) => {
    const t = (note || '').trim();
    return !t || V2_NOTE_PREFIXES.some((p) => t.startsWith(p));
  };

  /* 예전에 저장된 보드(v2)를 확정 내용(v3)으로 옮긴다 — 사용자가 추가한 일정·체크·입력값·이미지는 남긴다. */
  function migrateV2toV3(s) {
    const legacy = new Set(LEGACY_SCHEDULE_TITLES);
    s.schedule = (s.schedule || []).filter((it) => !legacy.has(it.title));

    const keyOf = (it) => `${it.day || 'pre'}|${it.time || ''}|${it.title}`;
    const have = new Set(s.schedule.map(keyOf));
    SEED.schedule.forEach((it) => {
      const k = keyOf(it);
      if (!have.has(k)) { s.schedule.push(clone(it)); have.add(k); }
    });

    /* 항공권은 확정값으로 채우고, 숙소처럼 시드가 빈 칸은 사용자가 적은 값을 남긴다. */
    const mergeFields = (oldFields, seedFields) => seedFields.map((f, i) => {
      const old = (oldFields || []).find((x) => x.label === f.label) || (oldFields || [])[i];
      return { label: f.label, value: f.value || (old && old.value) || '' };
    });

    s.bookings = (s.bookings || []).map((b) => {
      const src = SEED.bookings.find((x) => x.id === b.id);
      if (!src) return b;
      const note = (b.note || '').trim();
      return {
        ...b,
        title: src.title,
        resNo: src.resNo || b.resNo || '',
        fields: mergeFields(b.fields, src.fields),
        note: isSeedNote(note) ? src.note : b.note,
        img: b.img || null
      };
    });
    SEED.bookings.forEach((src) => {
      if (!s.bookings.some((b) => b.id === src.id)) s.bookings.push({ ...clone(src), img: null });
    });

    s.packing = (s.packing || []).map((it) => (PACKING_REMAP[it.text] ? { ...it, text: PACKING_REMAP[it.text] } : it));
    const texts = new Set(s.packing.map((it) => it.text));
    SEED.packing.forEach((it) => {
      if (!texts.has(it.text)) { s.packing.push(clone(it)); texts.add(it.text); }
    });

    s.version = SEED.version;
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fresh();
      const merged = {
        ...fresh(),
        ...parsed,
        ui: { ...fresh().ui, ...(parsed.ui || {}) },
        fx: { ...fresh().fx, ...(parsed.fx || {}) }
      };
      const from = Number(parsed.version) || 1;
      if (from < SEED.version) return migrateV2toV3(merged);
      return merged;
    } catch (e) {
      return fresh();
    }
  }

  function fresh() {
    const s = clone(SEED);
    s.ui = { tab: 'schedule', day: null, phraseCat: 'airport', fxMode: 'jpy', fxInput: '', showSize: 0 };
    s.bookings = s.bookings.map((b) => ({ ...b, img: null }));
    return s;
  }

  let saveTimer = null;
  function save(immediate = false) {
    const write = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) {
        toast('저장 공간이 부족합니다. 첨부 이미지를 줄여 주세요.');
      }
    };
    if (immediate) { clearTimeout(saveTimer); write(); return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(write, 120);
  }

  /* ── 작은 도우미 ─────────────────────────── */
  let toastTimer = null;
  function toast(msg, action) {
    const el = $('#toast');
    el.innerHTML = '';
    el.append(document.createTextNode(msg));
    if (action) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = action.label;
      btn.className = 'toast__btn';
      btn.addEventListener('click', () => { action.run(); hideToast(); });
      el.append(btn);
    }
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 5000 : 2200);
  }
  function hideToast() { $('#toast').hidden = true; }

  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const num = (s) => {
    const v = Number(String(s).replace(/[^0-9.]/g, ''));
    return Number.isFinite(v) ? v : 0;
  };
  const dateOnly = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const today = () => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const dayDiff = (a, b) => Math.round((b - a) / 86400000);

  /* ── 상단 요약 ───────────────────────────── */
  function renderSummary() {
    const start = dateOnly(BOARD_META.start);
    const end = dateOnly(BOARD_META.end);
    const t = today();
    const numEl = $('.dday__num', $('#dday'));
    const labelEl = $('.dday__label', $('#dday'));

    if (t < start) {
      const n = dayDiff(t, start);
      numEl.textContent = 'D-' + n;
      labelEl.textContent = '출국까지';
    } else if (t <= end) {
      const n = dayDiff(start, t) + 1;
      numEl.textContent = 'DAY ' + n;
      labelEl.textContent = n === 1 ? '오늘 출국' : (t.getTime() === end.getTime() ? '오늘 귀국' : '여행 중');
    } else {
      numEl.textContent = 'D+' + dayDiff(end, t);
      labelEl.textContent = '여행 종료';
    }
    document.title = `${numEl.textContent} · 도쿄 출장 보드`;

    const w = WEATHER;
    $('.chip--weather .chip__label').textContent = w.place;
    $('.chip--weather .chip__value').textContent = `${w.temp}℃ ${w.cond}`;
    $('.chip--weather .chip__icon').textContent = '🌤️';

    $('.chip--fx .chip__value').textContent = fmt(state.fx.ratePer100) + '원';

    const days = (w.days && w.days.length) ? w.days : w.lastYear;
    const wet = days.filter((d) => d.pop >= 50).map((d) => d.date);
    $('#forecast-now').innerHTML =
      `${w.observed} 기준, 도쿄는 <b>${w.temp}℃</b>(${w.cond}, 체감 ${w.feels}℃) · 습도 ${w.humidity}% · ${w.wind}. ` +
      (wet.length
        ? `출장 기간(${wet.join('·')}) 비·이슬비 예보가 있어 <b>우산</b>과 젖어도 되는 신발을 챙기세요.`
        : `출장 기간 강수 예보는 낮습니다.`);

    $('#forecast-table').innerHTML = days.map((d) => `
      <div class="forecast__row">
        <span class="forecast__date">${d.date}(${d.wd})</span>
        <span class="forecast__cond">${d.cond}</span>
        <span class="forecast__temp">${d.hi}° / ${d.lo}°</span>
        <span class="forecast__pop">${d.pop ? '강수 ' + d.pop + '%' : ''}</span>
      </div>`).join('') + (w.days && w.lastYear ? `
      <div class="forecast__row">
        <span class="forecast__date">작년 같은 때</span>
        <span class="forecast__cond">${w.lastYear.map((d) => d.cond).join(' · ')}</span>
        <span class="forecast__temp">${w.lastYear.map((d) => `${d.hi}°/${d.lo}°`).join(' · ')}</span>
        <span class="forecast__pop"></span>
      </div>` : '');

    $('#forecast-attr').innerHTML = `출처: ${w.attribution}`;
  }

  $('#btn-forecast').addEventListener('click', () => {
    const box = $('#forecast');
    const open = box.hidden;
    box.hidden = !open;
    $('#btn-forecast').setAttribute('aria-expanded', String(open));
    $('#btn-forecast').innerHTML = (open ? '참고 날씨 · 환율 기준 접기' : '참고 날씨 · 환율 기준 보기') + ' <span aria-hidden="true">' + (open ? '▴' : '▾') + '</span>';
  });

  /* ── 탭 ─────────────────────────────────── */
  const PANELS = ['schedule', 'bookings', 'packing', 'fx', 'phrases'];

  function setTab(name, focus = false) {
    if (!PANELS.includes(name)) name = 'schedule';
    state.ui.tab = name;
    $$('.tab').forEach((btn) => {
      const on = btn.dataset.tab === name;
      btn.setAttribute('aria-selected', String(on));
      btn.classList.toggle('is-on', on);
      if (on && focus) btn.focus();
    });
    $$('.panel').forEach((p) => { p.hidden = p.dataset.panel !== name; });
    save();
  }

  $$('.tab').forEach((btn) => btn.addEventListener('click', () => setTab(btn.dataset.tab)));

  /* ── 일정 ───────────────────────────────── */
  function defaultDay() {
    const t = today();
    const start = dateOnly(BOARD_META.start);
    const end = dateOnly(BOARD_META.end);
    if (t < start) return 'pre';
    if (t > end) return BOARD_META.end;
    const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    return DAYS.some((d) => d.key === iso) ? iso : 'pre';
  }

  function renderDayChips() {
    const box = $('#daychips');
    const active = state.ui.day || defaultDay();
    state.ui.day = active;
    box.innerHTML = DAYS.map((d) => `
      <button class="daychip${d.key === active ? ' is-on' : ''}" type="button" role="tab"
        aria-selected="${d.key === active}" data-day="${d.key}">
        <b>${d.label}</b><span>${d.sub}</span>
        <em class="daychip__dot" data-count="${d.key}"></em>
      </button>`).join('');
    $$('.daychip', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.day = btn.dataset.day;
        renderSchedule();
        save();
      });
    });
  }

  function sortedDayItems(day) {
    return state.schedule
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => (it.day || 'pre') === day)
      .sort((a, b) => {
        const ta = a.it.time || '00:00';
        const tb = b.it.time || '00:00';
        return ta === tb ? a.i - b.i : ta < tb ? -1 : 1;
      });
  }

  function renderSchedule() {
    renderDayChips();
    const day = state.ui.day;
    const meta = DAYS.find((d) => d.key === day) || DAYS[0];
    const items = sortedDayItems(day);
    const done = items.filter(({ it }) => it.done).length;

    $('#day-head').innerHTML = `
      <h3>${day === 'pre' ? '출국 전 준비' : day.replace(/-/g, '.')} <small>${meta.sub}</small></h3>
      <span class="day-head__count">${done}/${items.length} 완료</span>`;

    const list = $('#schedule-list');
    list.innerHTML = items.length ? items.map(({ it, i }) => `
      <li class="list__item${it.done ? ' is-done' : ''}" data-i="${i}">
        <button class="tick" type="button" aria-pressed="${!!it.done}" aria-label="${it.done ? '완료 취소' : '완료 표시'}" data-act="toggle"></button>
        <div class="list__body">
          ${it.time ? `<span class="list__time">${escapeHtml(it.time)}</span>` : ''}
          <span class="list__title">${escapeHtml(it.title)}</span>
        </div>
        <button class="del" type="button" aria-label="삭제" data-act="del">✕</button>
      </li>`).join('') : `<li class="empty">이 날의 일정이 없습니다. 아래에 추가해 보세요.</li>`;

    $('#daychips').querySelectorAll('.daychip').forEach((chip) => {
      const key = chip.dataset.day;
      const all = state.schedule.filter((it) => (it.day || 'pre') === key);
      const openCount = all.filter((it) => !it.done).length;
      const dot = chip.querySelector('.daychip__dot');
      dot.textContent = all.length ? String(openCount) : '';
      dot.hidden = !all.length;
    });
  }

  $('#schedule-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const li = btn.closest('.list__item');
    const idx = Number(li.dataset.i);
    if (btn.dataset.act === 'toggle') {
      state.schedule[idx].done = !state.schedule[idx].done;
      save();
      renderSchedule();
    } else if (btn.dataset.act === 'del') {
      const [removed] = state.schedule.splice(idx, 1);
      save();
      renderSchedule();
      toast('일정을 삭제했습니다.', {
        label: '되돌리기',
        run: () => { state.schedule.splice(idx, 0, removed); save(); renderSchedule(); }
      });
    }
  });

  $('#schedule-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('#schedule-title').value.trim();
    if (!title) return;
    state.schedule.push({ day: state.ui.day, time: $('#schedule-time').value || '', title, done: false });
    $('#schedule-title').value = '';
    save();
    renderSchedule();
    toast('일정을 추가했습니다.');
  });

  /* ── 예약·패스 ───────────────────────────── */
  function renderBookings() {
    const box = $('#bookings-list');
    box.innerHTML = state.bookings.map((b) => `
      <article class="card" data-id="${b.id}">
        <header class="card__head">
          <h3 class="card__title">${escapeHtml(b.title)}</h3>
          ${b.custom ? '<button class="del del--card" type="button" data-act="del-card" aria-label="카드 삭제">✕</button>' : ''}
        </header>
        <div class="resno">
          <span class="resno__label">예약번호</span>
          <input class="resno__input" type="text" value="${escapeAttr(b.resNo || '')}" placeholder="예약번호 입력" aria-label="${escapeAttr(b.title)} 예약번호" data-role="resno" />
          <button class="btn btn--copy" type="button" data-act="copy">복사</button>
        </div>
        <div class="fields">
          ${(b.fields || []).map((f, i) => `
            <label class="field">
              <span class="field__label">${escapeHtml(f.label)}</span>
              <input class="field__input" type="text" value="${escapeAttr(f.value || '')}" placeholder="입력" data-field="${i}" aria-label="${escapeAttr(f.label)}" />
            </label>`).join('')}
        </div>
        <label class="memo">
          <span class="memo__label">메모</span>
          <textarea class="memo__input" rows="2" placeholder="예: 조식 포함 · 전시장까지 25분" data-role="note">${escapeHtml(b.note || '')}</textarea>
        </label>
        <div class="attach">
          <label class="attach__pick">
            <input type="file" accept="image/*" data-role="img" />
            <span>🖼️ 이미지 첨부</span>
          </label>
          ${b.img ? `<div class="attach__preview"><img src="${b.img}" alt="${escapeAttr(b.title)} 첨부 이미지" /><button class="attach__rm" type="button" data-act="rm-img" aria-label="첨부 삭제">✕</button></div>` : ''}
        </div>
      </article>`).join('');
  }

  function cardEl(target) {
    const art = target.closest('.card');
    const id = art && art.dataset.id;
    return state.bookings.find((b) => b.id === id);
  }

  $('#bookings-list').addEventListener('input', (e) => {
    const b = cardEl(e.target);
    if (!b) return;
    if (e.target.dataset.role === 'resno') b.resNo = e.target.value;
    else if (e.target.dataset.role === 'note') b.note = e.target.value;
    else if (e.target.dataset.field != null) {
      const f = b.fields[Number(e.target.dataset.field)];
      if (f) f.value = e.target.value;
    } else return;
    save();
  });

  $('#bookings-list').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const b = cardEl(btn);
    if (!b) return;
    if (btn.dataset.act === 'copy') {
      const input = btn.closest('.resno').querySelector('input');
      if (!input.value.trim()) { toast('예약번호를 먼저 입력하세요.'); input.focus(); return; }
      const ok = await copyText(input.value.trim());
      toast(ok ? '예약번호를 복사했습니다.' : '복사하지 못했습니다. 길게 눌러 복사하세요.');
    } else if (btn.dataset.act === 'rm-img') {
      b.img = null;
      save(true);
      renderBookings();
      toast('첨부 이미지를 지웠습니다.');
    } else if (btn.dataset.act === 'del-card') {
      if (!confirm('이 카드를 지울까요?')) return;
      state.bookings = state.bookings.filter((x) => x.id !== b.id);
      save(true);
      renderBookings();
      toast('카드를 지웠습니다.');
    }
  });

  $('#bookings-list').addEventListener('change', async (e) => {
    if (e.target.dataset.role !== 'img') return;
    const file = e.target.files && e.target.files[0];
    const b = cardEl(e.target);
    if (!file || !b) return;
    try {
      b.img = await shrinkImage(file);
      save(true);
      renderBookings();
      toast('이미지를 첨부했습니다.');
    } catch (err) {
      toast('이미지를 읽지 못했습니다.');
    }
  });

  $('#btn-add-card').addEventListener('click', () => {
    const title = prompt('새 카드 이름 (예: 12/11 바이어 미팅)');
    if (!title || !title.trim()) return;
    state.bookings.push({ id: uid(), title: title.trim(), resNo: '', fields: [{ label: '메모', value: '' }], note: '', img: null, custom: true });
    save(true);
    renderBookings();
    toast('카드를 추가했습니다.');
  });

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function shrinkImage(file, maxSide = 1100, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ── 준비물 ─────────────────────────────── */
  function packingGroups() {
    const groups = [];
    state.packing.forEach((it) => { if (!groups.includes(it.group)) groups.push(it.group); });
    return groups;
  }

  function renderPacking() {
    const total = state.packing.length;
    const done = state.packing.filter((it) => it.done).length;
    $('#packing-count').textContent = `${done} / ${total}`;
    $('#packing-bar').style.width = total ? `${(done / total) * 100}%` : '0%';

    $('#packing-list').innerHTML = packingGroups().map((g) => {
      const items = state.packing.map((it, i) => ({ it, i })).filter(({ it }) => it.group === g);
      const gdone = items.filter(({ it }) => it.done).length;
      return `
        <section class="group">
          <h3 class="group__title">${escapeHtml(g)} <span>${gdone}/${items.length}</span></h3>
          <ul class="list list--tight">
            ${items.map(({ it, i }) => `
              <li class="list__item${it.done ? ' is-done' : ''}" data-i="${i}">
                <button class="tick" type="button" aria-pressed="${!!it.done}" aria-label="${it.done ? '완료 취소' : '완료 표시'}" data-act="toggle"></button>
                <div class="list__body"><span class="list__title">${escapeHtml(it.text)}</span></div>
                <button class="del" type="button" aria-label="삭제" data-act="del">✕</button>
              </li>`).join('')}
          </ul>
        </section>`;
    }).join('');

    const sel = $('#packing-group');
    const cur = sel.value;
    sel.innerHTML = packingGroups().map((g) => `<option value="${escapeAttr(g)}">${escapeHtml(g)}</option>`).join('');
    if (packingGroups().includes(cur)) sel.value = cur;
  }

  $('#packing-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const li = btn.closest('.list__item');
    const idx = Number(li.dataset.i);
    if (btn.dataset.act === 'toggle') {
      state.packing[idx].done = !state.packing[idx].done;
      save();
      renderPacking();
    } else if (btn.dataset.act === 'del') {
      const [removed] = state.packing.splice(idx, 1);
      save();
      renderPacking();
      toast('준비물을 삭제했습니다.', {
        label: '되돌리기',
        run: () => { state.packing.splice(idx, 0, removed); save(); renderPacking(); }
      });
    }
  });

  $('#packing-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('#packing-title').value.trim();
    if (!text) return;
    state.packing.push({ group: $('#packing-group').value || '기타', text, done: false });
    $('#packing-title').value = '';
    save();
    renderPacking();
    toast('준비물을 추가했습니다.');
  });

  /* ── 엔화 계산기 ─────────────────────────── */
  function renderFx() {
    const mode = state.ui.fxMode === 'krw' ? 'krw' : 'jpy';
    $('#mode-jpy').classList.toggle('is-on', mode === 'jpy');
    $('#mode-krw').classList.toggle('is-on', mode === 'krw');
    $('#mode-jpy').setAttribute('aria-pressed', String(mode === 'jpy'));
    $('#mode-krw').setAttribute('aria-pressed', String(mode === 'krw'));

    $('#fx-in-label').textContent = mode === 'jpy' ? '엔화 (JPY)' : '원화 (KRW)';
    $('#fx-out-label').textContent = mode === 'jpy' ? '원화 (KRW)' : '엔화 (JPY)';

    const raw = state.ui.fxInput || '';
    $('#fx-input').textContent = raw ? fmt(raw) : '0';

    const rate = Number(state.fx.ratePer100) || FX.ratePer100;
    const amount = num(raw);
    if (!amount) $("#fx-result").textContent = mode === 'jpy' ? '0원' : '0¥';
    else if (mode === 'jpy') $('#fx-result').textContent = fmt(amount * rate / 100) + '원';
    else $('#fx-result').textContent = fmt(amount / rate * 100) + '¥';

    $('#rate-input').value = String(rate);
    $('#rate-note').textContent = `${state.fx.updated || FX.updated} 기준 · ${FX.source}`;
    $('#fx-chips').hidden = mode === 'krw';
  }

  $('#fx-chips').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-amount]');
    if (!btn) return;
    state.ui.fxInput = btn.dataset.amount;
    save();
    renderFx();
  });

  $('#keypad').addEventListener('click', (e) => {
    const key = e.target.closest('button[data-key]');
    if (!key) return;
    const k = key.dataset.key;
    let v = state.ui.fxInput || '';
    if (k === 'clear') v = '';
    else if (k === 'back') v = v.slice(0, -1);
    else if (/^\d+$/.test(k)) {
      if (v.length >= 9) return;
      v = (v === '0' ? '' : v) + k;
    }
    state.ui.fxInput = v.replace(/^0+(?=\d)/, '');
    save();
    renderFx();
  });

  ['#mode-jpy', '#mode-krw'].forEach((sel) => {
    $(sel).addEventListener('click', () => {
      state.ui.fxMode = sel === '#mode-jpy' ? 'jpy' : 'krw';
      state.ui.fxInput = '';
      save();
      renderFx();
    });
  });

  $('#rate-input').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    if (!Number.isFinite(v) || v <= 0) return;
    state.fx.ratePer100 = Math.round(v * 100) / 100;
    state.fx.updated = new Date().toISOString().slice(0, 10);
    save();
    renderSummary();
    $('#fx-result').textContent = renderFxResultOnly();
  });

  function renderFxResultOnly() {
    const mode = state.ui.fxMode === 'krw' ? 'krw' : 'jpy';
    const rate = Number(state.fx.ratePer100) || FX.ratePer100;
    const amount = num(state.ui.fxInput);
    if (!amount) return mode === 'jpy' ? '0원' : '0¥';
    return mode === 'jpy' ? fmt(amount * rate / 100) + '원' : fmt(amount / rate * 100) + '¥';
  }

  /* ── 일본어 카드 ─────────────────────────── */
  function renderPhraseCats() {
    const box = $('#phrase-cats');
    const active = state.ui.phraseCat || 'airport';
    box.innerHTML = PHRASE_CATS.map((c) => `
      <button class="daychip${c.key === active ? ' is-on' : ''}" type="button" role="tab"
        aria-selected="${c.key === active}" data-cat="${c.key}">
        <b>${c.icon} ${c.label}</b><span>${PHRASES.filter((p) => p.cat === c.key).length}개</span>
      </button>`).join('');
    $$('.daychip', box).forEach((btn) => btn.addEventListener('click', () => {
      state.ui.phraseCat = btn.dataset.cat;
      save();
      renderPhrases();
    }));
  }

  function renderPhrases() {
    renderPhraseCats();
    const cat = state.ui.phraseCat || 'airport';
    const items = PHRASES.map((p, i) => ({ p, i })).filter(({ p }) => p.cat === cat);
    $('#phrase-list').innerHTML = items.map(({ p, i }) => `
      <li><button class="phrase" type="button" data-i="${i}">
        <span class="phrase__jp">${escapeHtml(p.jp)}</span>
        <span class="phrase__pron">${escapeHtml(p.pron)}</span>
        <span class="phrase__ko">${escapeHtml(p.ko)}</span>
      </button></li>`).join('');
  }

  $('#phrase-list').addEventListener('click', (e) => {
    const btn = e.target.closest('button.phrase');
    if (!btn) return;
    openShow(Number(btn.dataset.i));
  });

  let wakeLock = null;
  function openShow(index) {
    const p = PHRASES[index];
    if (!p) return;
    const cat = PHRASE_CATS.find((c) => c.key === p.cat);
    $('#show-cat').textContent = (cat ? cat.icon + ' ' + cat.label : '') + ' · 상대방에게 보여주세요';
    $('#show-jp').textContent = p.jp;
    $('#show-pron').textContent = p.pron;
    $('#show-ko').textContent = p.ko;
    const show = $('#show');
    show.hidden = false;
    document.body.classList.add('is-showing');
    applyShowSize();
    $('#show-close').focus();
    if (navigator.wakeLock && navigator.wakeLock.request) {
      navigator.wakeLock.request('screen').then((l) => { wakeLock = l; }).catch(() => {});
    }
  }

  function closeShow() {
    $('#show').hidden = true;
    document.body.classList.remove('is-showing');
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }

  function applyShowSize() {
    const sizes = ['', 'is-big', 'is-bigger', 'is-biggest'];
    const el = $('#show-body');
    el.className = 'show__body ' + (sizes[state.ui.showSize] || '');
  }

  $('#show-close').addEventListener('click', closeShow);
  $('#show-bigger').addEventListener('click', () => {
    state.ui.showSize = Math.min(3, (state.ui.showSize || 0) + 1);
    save(); applyShowSize();
  });
  $('#show-smaller').addEventListener('click', () => {
    state.ui.showSize = Math.max(0, (state.ui.showSize || 0) - 1);
    save(); applyShowSize();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#show').hidden) closeShow();
  });

  /* ── 내보내기 · 초기화 ───────────────────── */
  $('#btn-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tokyo-board-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    toast('데이터를 내려받았습니다.');
  });

  $('#btn-reset').addEventListener('click', () => {
    if (!confirm('이 기기에 저장한 일정·체크·메모를 모두 지우고 기본값으로 돌아갑니다. 계속할까요?')) return;
    localStorage.removeItem(KEY);
    location.reload();
  });

  /* ── 유틸 ───────────────────────────────── */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  const escapeAttr = escapeHtml;

  /* ── 시작 ───────────────────────────────── */
  state = load();
  // 매니페스트 바로가기(?tab=fx 등) 지원
  try {
    const q = new URLSearchParams(location.search).get('tab');
    if (q && PANELS.includes(q)) state.ui.tab = q;
  } catch (e) { /* noop */ }
  renderSummary();
  renderSchedule();
  renderBookings();
  renderPacking();
  renderFx();
  renderPhrases();
  setTab(state.ui.tab || 'schedule');
  save();

  // 서비스 워커 (상대 경로 — GitHub Pages 하위 경로에서도 동작)
  if ('serviceWorker' in navigator) {
    // 새 버전이 제어를 가져오면 한 번만 자동 새로고침 (예전 캐시 화면이 남지 않도록)
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      try {
        if (sessionStorage.getItem('sw-reloaded') === '1') return;
        sessionStorage.setItem('sw-reloaded', '1');
      } catch (e) { /* private mode */ }
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    });
  }
})();
