const EMOJIS = ['🌱','💪','📚','🧘','🏃','💧','🥗','😴','✍️','🎯','🎨','🎵','🌅','🧠','❤️','🔥','⭐','🏋️','🚴','🧹','💻','🌿','🍎','🎤','📝','🛁','☀️','🌙','🙏','🦷'];

let habits = JSON.parse(localStorage.getItem('h66v5_active') || '[]');
let completed = JSON.parse(localStorage.getItem('h66v5_completed') || '[]');
let deleted = JSON.parse(localStorage.getItem('h66v5_deleted') || '[]');
let openIds = new Set();
let currentTab = 'active';

const toStr = d => d.toISOString().slice(0, 10);
const todayStr = toStr(new Date());

const dn = new Date();
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('todayLabel').textContent =
    `${dn.getFullYear()}. ${dn.getMonth() + 1}. ${dn.getDate()}. (${DAYS[dn.getDay()]})`;

  const ePal = document.getElementById('ePal');
  EMOJIS.forEach(e => {
    const b = document.createElement('button');
    b.textContent = e;
    b.onclick = ev => {
      ev.stopPropagation();
      pickEmoji(e);
    };
    ePal.appendChild(b);
  });

  document.addEventListener('click', () => {
    pickerOpen = false;
    ePal.style.display = 'none';
  });

  render();
});

let pickerOpen = false;

function togglePicker(ev) {
  ev.stopPropagation();
  pickerOpen = !pickerOpen;
  document.getElementById('ePal').style.display = pickerOpen ? 'grid' : 'none';
}

function pickEmoji(e) {
  document.getElementById('eBtn').textContent = e;
  pickerOpen = false;
  document.getElementById('ePal').style.display = 'none';
}

function switchTab(tab) {
  currentTab = tab;
  ['active', 'completed', 'deleted'].forEach(t => {
    document.getElementById('view-' + t).style.display = t === tab ? 'block' : 'none';
    document.getElementById('tab-' + t).classList.toggle('active', t === tab);
  });
  render();
}

function save() {
  localStorage.setItem('h66v5_active', JSON.stringify(habits));
  localStorage.setItem('h66v5_completed', JSON.stringify(completed));
  localStorage.setItem('h66v5_deleted', JSON.stringify(deleted));
}

function getStreak(h) {
  let s = 0;
  let d = new Date();
  if (!h.checkedDates.includes(toStr(d))) d.setDate(d.getDate() - 1);
  while (h.checkedDates.includes(toStr(d))) {
    s++;
    d.setDate(d.getDate() - 1);
  }
  return s;
}

function esc(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function addHabit() {
  const name = document.getElementById('nameIn').value.trim();
  if (!name) {
    showToast('Enter a name');
    return;
  }

  habits.unshift({
    id: Date.now(),
    name,
    emoji: document.getElementById('eBtn').textContent,
    checkedDates: []
  });

  save();
  render();
  document.getElementById('nameIn').value = '';
  showToast('Habit added');
}

function toggle(id, ev) {
  ev.stopPropagation();
  const h = habits.find(x => x.id === id);
  if (!h) return;

  const i = h.checkedDates.indexOf(todayStr);

  if (i === -1) {
    h.checkedDates.push(todayStr);
    showToast('Completed today! 🎉');

    if (h.checkedDates.length >= 66) {
      habits = habits.filter(x => x.id !== id);
      completed.unshift({ ...h, completedAt: todayStr });
      save();
      render();
      showToast('🏆 66 days completed!');
      return;
    }
  } else {
    h.checkedDates.splice(i, 1);
  }

  save();
  render();
}

function toggleOpen(id) {
  if (openIds.has(id)) openIds.delete(id);
  else openIds.add(id);
  render();
}

function showDeleteModal(id, fromList) {
  const list =
    fromList === 'active'
      ? habits
      : fromList === 'completed'
      ? completed
      : deleted;

  const h = list.find(x => x.id === id);
  if (!h) return;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-icon">${h.emoji}</div>
      <p>Delete this habit?</p>
      <small>"${esc(h.name)}"${fromList === 'active' ? 'This will be moved to the deleted list' : 'This will be permanently deleted'}</small>
      <div class="modal-btns">
        <button class="modal-btn no" id="mNo">NO</button>
        <button class="modal-btn yes" id="mYes">YES</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#mYes').onclick = () => {
    if (fromList === 'active') {
      habits = habits.filter(x => x.id !== id);
      deleted.unshift({ ...h, deletedAt: todayStr });
    } else if (fromList === 'completed') {
      completed = completed.filter(x => x.id !== id);
    } else {
      deleted = deleted.filter(x => x.id !== id);
    }

    openIds.delete(id);
    save();
    render();
    overlay.remove();
    showToast('Deleted');
  };

  const cancel = () => {
    overlay.remove();
    const card = document.querySelector(`.card[data-id="${id}"], .arch-card[data-id="${id}"]`);
    if (card) snapBack(card);
  };

  overlay.querySelector('#mNo').onclick = cancel;
  overlay.addEventListener('click', e => {
    if (e.target === overlay) cancel();
  });
}

function clearAll(listName) {
  const count = listName === 'completed' ? completed.length : deleted.length;
  if (!count) return;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-icon">${listName === 'completed' ? '🏆' : '🗑'}</div>
      <p>Delete all?</p>
      <small>${count}habits will be permanently deleted</small>
      <div class="modal-btns">
        <button class="modal-btn no" id="mNo">NO</button>
        <button class="modal-btn yes" id="mYes">YES</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#mYes').onclick = () => {
    if (listName === 'completed') completed = [];
    else deleted = [];

    save();
    render();
    overlay.remove();
    showToast('All deleted');
  };

  overlay.querySelector('#mNo').onclick = () => overlay.remove();
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.remove();
  });
}

const SWIPE_THRESHOLD = 36;
const SNAP_OPEN = 72;

function snapBack(card) {
  card.style.transition = 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1)';
  card.style.transform = 'translateX(0)';
  card.dataset.swiped = '';
}

function attachSwipe(card) {
  let startX = 0;
  let startY = 0;
  let curX = 0;
  let dragging = false;
  let lockAxis = null;

  function onStart(x, y) {
    startX = x;
    startY = y;
    curX = 0;
    dragging = true;
    lockAxis = null;
    card.style.transition = 'none';
  }

  function onMove(x, y) {
    if (!dragging) return;
    const dx = x - startX;
    const dy = y - startY;

    if (!lockAxis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      lockAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (lockAxis !== 'x') return;

    const raw = Math.min(0, dx);
    curX = raw > -SNAP_OPEN ? raw : -(SNAP_OPEN + (Math.abs(raw) - SNAP_OPEN) * 0.25);
    card.style.transform = `translateX(${curX}px)`;
  }

  function onEnd() {
    if (!dragging) return;
    dragging = false;

    if (lockAxis !== 'x') return;

    if (curX < -SWIPE_THRESHOLD) {
      card.style.transition = 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1)';
      card.style.transform = `translateX(-${SNAP_OPEN}px)`;
      card.dataset.swiped = 'true';
    } else {
      snapBack(card);
    }
  }

  card.addEventListener('touchstart', e => onStart(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  card.addEventListener('touchmove', e => onMove(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  card.addEventListener('touchend', () => onEnd());

  card.addEventListener('mousedown', e => {
    onStart(e.clientX, e.clientY);

    const mv = e2 => onMove(e2.clientX, e2.clientY);
    const up = () => {
      document.removeEventListener('mousemove', mv);
      document.removeEventListener('mouseup', up);
      onEnd();
    };

    document.addEventListener('mousemove', mv);
    document.addEventListener('mouseup', up);
  });
}

function render() {
  updateBadges();
  if (currentTab === 'active') renderActive();
  else if (currentTab === 'completed') renderArchive('completed');
  else renderArchive('deleted');
}

function updateBadges() {
  document.getElementById('sTot').textContent = habits.length;
  document.getElementById('sToday').textContent = habits.filter(h => h.checkedDates.includes(todayStr)).length;
  document.getElementById('badge-active').textContent = habits.length;
  document.getElementById('badge-completed').textContent = completed.length;
  document.getElementById('badge-deleted').textContent = deleted.length;
}

function renderActive() {
  const list = document.getElementById('hList');
  const empty = document.getElementById('emptyActive');

  if (!habits.length) {
    list.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = '';

  habits.forEach((h, idx) => {
    const checked = h.checkedDates.includes(todayStr);
    const cnt = Math.min(h.checkedDates.length, 66);
    const pct = Math.round((cnt / 66) * 100);
    const done66 = cnt >= 66;
    const streak = getStreak(h);
    const isOpen = openIds.has(h.id);
    const sorted = [...h.checkedDates].sort();

    let cells = '';
    for (let i = 0; i < 66; i++) {
      const cls =
        i < sorted.length
          ? 'done'
          : i === sorted.length && !done66
          ? 'cur'
          : '';
      cells += `<div class="cell ${cls}"></div>`;
    }

    const wrap = document.createElement('div');
    wrap.className = 'card-wrap';
    wrap.style.animationDelay = `${idx * 35}ms`;

    const delBg = document.createElement('div');
    delBg.className = 'card-del-bg';
    delBg.innerHTML = `<span>✕</span>`;

    const card = document.createElement('div');
    card.className = 'card' + (isOpen ? ' open' : '');
    card.dataset.id = h.id;
    card.innerHTML = `
      <div class="card-summary">
        <span class="card-emoji">${h.emoji}</span>
        <div class="card-info">
          <div class="card-name">${esc(h.name)}${done66 ? '<span class="badge-done">Completed</span>' : ''}</div>
          <div class="card-meta">
            <div class="mini-prog-bg"><div class="mini-prog-fill" style="width:${pct}%"></div></div>
            <span class="card-day-count">${cnt}/66Days</span>
          </div>
          <div class="next-check ${checked ? 'today' : ''}">
            ${checked ? '✓ Completed today' : cnt === 0 ? 'Make your first check today!' : 'Check today to reach day ' + (cnt + 1)}
          </div>
        </div>
        <div class="streak-tag ${streak >= 7 ? 'hot' : ''}">${streak >= 7 ? '🔥 ' : ''}${streak}-day streak</div>
        <button class="check-btn ${checked ? 'on' : ''}" id="chk-${h.id}">✓</button>
        <span class="chevron">▾</span>
      </div>
      <div class="card-detail">
        <div class="detail-inner">
          <div class="detail-prog-row">
            <div class="prog-bg"><div class="prog-fill" style="width:${pct}%"></div></div>
            <span class="prog-pct">${pct}%</span>
          </div>
          <div class="cal-today-label">
            <div class="cal-label">66-day progress</div>
            ${!done66 ? '<span class="cal-today-badge">▸ Day ' + (cnt + 1) : ''}
          </div>
          <div class="cal-grid">${cells}</div>
        </div>
      </div>
    `;

    wrap.appendChild(delBg);
    wrap.appendChild(card);
    list.appendChild(wrap);

    card.querySelector(`#chk-${h.id}`).addEventListener('click', e => {
      e.stopPropagation();
      toggle(h.id, e);
    });

    card.addEventListener('click', () => {
      if (card.dataset.swiped === 'true') {
        snapBack(card);
        return;
      }
      toggleOpen(h.id);
    });

    delBg.addEventListener('click', e => {
      e.stopPropagation();
      showDeleteModal(h.id, 'active');
    });

    attachSwipe(card);
  });
}

function renderArchive(listName) {
  const data = listName === 'completed' ? completed : deleted;
  const listEl = document.getElementById(listName === 'completed' ? 'cList' : 'dList');
  const emptyEl = document.getElementById(listName === 'completed' ? 'emptyCompleted' : 'emptyDeleted');

  if (!data.length) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';
  listEl.innerHTML = '';

  data.forEach((h, idx) => {
    const cnt = h.checkedDates.length;
    const dateLabel = listName === 'completed'
      ? (h.completedAt ? h.completedAt + ' completed' : cnt + 'days completed')
      : (h.deletedAt ? h.deletedAt + ' deleted · ' + cnt + 'days in progress' : cnt + 'days in progress');

    const wrap = document.createElement('div');
    wrap.className = 'arch-wrap';
    wrap.style.animationDelay = `${idx * 30}ms`;

    const delBg = document.createElement('div');
    delBg.className = 'arch-del-bg';
    delBg.innerHTML = `<span>✕</span>`;

    const card = document.createElement('div');
    card.className = 'arch-card';
    card.dataset.id = h.id;
    card.innerHTML = `
      <span class="arch-emoji">${h.emoji}</span>
      <div class="arch-info">
        <div class="arch-name">${esc(h.name)}</div>
        <div class="arch-meta">${dateLabel}</div>
      </div>
      <span class="arch-badge ${listName}">${listName === 'completed' ? '🏆 completed' : cnt + 'days'}</span>
    `;

    wrap.appendChild(delBg);
    wrap.appendChild(card);
    listEl.appendChild(wrap);

    delBg.addEventListener('click', e => {
      e.stopPropagation();
      showDeleteModal(h.id, listName);
    });

    attachSwipe(card);
  });
}

let tTimer;

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(tTimer);
  tTimer = setTimeout(() => t.classList.remove('show'), 2200);
}