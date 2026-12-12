const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));
// Shown when a photo can't load (offline or the image host is unreachable)
const IMG_FALLBACK = 'assets/photo-placeholder.svg';
function imgFallback(img) {
  if (img.dataset.fallback) return;
  img.dataset.fallback = '1';
  img.src = IMG_FALLBACK;
}

const inr = n => '₹' + n.toLocaleString('en-IN');

let TYPES = ['All', ...new Set(LISTINGS.map(l => l.type))];
const state = {
  q: '',
  type: 'All',
  guests: 1,
  minRating: 0,
  sort: 'recommended',
  cin: '',
  cout: '',
  saved: new Set(readSaved())
};

function readSaved() {
  try { return JSON.parse(localStorage.getItem('stayfinder_wishlist')) || []; } catch { return []; }
}

// Built-in reviews from data.js; visitor reviews from the database are added on top
let seedReviews = new Map(LISTINGS.map(l => [l.id, [...l.reviews]]));

async function loadState() {
  try {
    const { booked, reviews } = await api('/api/state');
    LISTINGS.forEach(l => {
      l.rooms.forEach(r => (r.booked = new Set(booked[l.id]?.[r.name] || [])));
      l.reviews = [...(reviews[l.id] || []), ...seedReviews.get(l.id)];
    });
    renderGrid();
  } catch (e) {
    showToast('Live availability unavailable', e.message);
  }
}

const avg = l => l.reviews.reduce((a, r) => a + r.stars, 0) / (l.reviews.length || 1);
const from = l => Math.min(...l.rooms.map(r => r.price));
const nights = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const free = (room, a, b) => {
  for (let d = parse(a); iso(d) < b; d = addDays(d, 1)) {
    if (room.booked.has(iso(d))) return false;
  }
  return true;
};
const stars = v => `<span class="stars" aria-label="${v.toFixed(1)} out of 5">${'★'.repeat(Math.round(v))}${'☆'.repeat(5 - Math.round(v))}</span>`;

const WA_ICON_SVG = `<svg viewBox="0 0 32 32" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16.04 3.2c-7.03 0-12.74 5.7-12.74 12.73 0 2.24.59 4.43 1.7 6.36L3.2 28.8l6.69-1.75a12.7 12.7 0 0 0 6.15 1.57h.01c7.03 0 12.74-5.71 12.74-12.74 0-3.4-1.32-6.6-3.73-9a12.66 12.66 0 0 0-9.02-3.68zm0 23.27h-.01a10.56 10.56 0 0 1-5.38-1.47l-.39-.23-3.97 1.04 1.06-3.87-.25-.4a10.55 10.55 0 0 1-1.62-5.61c0-5.84 4.75-10.59 10.6-10.59 2.83 0 5.49 1.1 7.49 3.1a10.52 10.52 0 0 1 3.1 7.5c0 5.84-4.76 10.53-10.63 10.53zm5.81-7.93c-.32-.16-1.88-.93-2.17-1.03-.29-.11-.5-.16-.71.16-.21.32-.82 1.03-1 1.24-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.18-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.35-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.08-1.11 2.64 0 1.56 1.14 3.07 1.3 3.28.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.88-.77 2.15-1.51.26-.74.26-1.38.18-1.51-.08-.13-.29-.21-.61-.37z"/></svg>`;

function showToast(title, subtitle = '') {
  const stack = $('#toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <span class="toast-dot" aria-hidden="true">✓</span>
    <div class="toast-copy">
      <strong>${esc(title)}</strong>
      ${subtitle ? `<small>${esc(subtitle)}</small>` : ''}
    </div>
  `;
  stack.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 4200);
}

// The count is private, so it only shows after the admin has unlocked the queue
function updateAdminBadge(queue) {
  document.querySelectorAll('[data-admin-count]').forEach(el => {
    el.textContent = queue
      ? queue.enquiries.length + queue.whatsappInquiries.length + queue.reservations.length
      : '–';
  });
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let r = LISTINGS.filter(l =>
    (!q || [l.title, l.place, l.type, ...l.amenities].join(' ').toLowerCase().includes(q)) &&
    (state.type === 'All' || l.type === state.type) &&
    l.guests >= state.guests &&
    avg(l) >= state.minRating &&
    (!(state.cin && state.cout && state.cin < state.cout) || l.rooms.some(rm => free(rm, state.cin, state.cout)))
  );
  const sorters = {
    rating: (a, b) => avg(b) - avg(a),
    low: (a, b) => from(a) - from(b),
    high: (a, b) => from(b) - from(a)
  };
  return sorters[state.sort] ? [...r].sort(sorters[state.sort]) : r;
}

function renderGrid() {
  const r = filtered();
  $('#count').textContent = r.length
    ? `${r.length} serene stay${r.length > 1 ? 's' : ''}${state.cin && state.cout ? ' available for your dates' : ''}`
    : '';

  $('#grid').innerHTML = r.length
    ? r.map(l => `
      <article class="card">
        <div class="card-media">
          <a href="#stay-${l.id}" data-open="${l.id}" aria-label="View ${esc(l.title)}">
            <img src="${esc(l.images[0])}" alt="${esc(l.title)} in ${esc(l.place)}" loading="lazy" decoding="async" onerror="imgFallback(this)">
          </a>
          ${l.badge ? `<span class="card-badge">${esc(l.badge)}</span>` : ''}
          <button type="button" class="heart ${state.saved.has(l.id) ? 'on' : ''}" data-save="${l.id}" aria-pressed="${state.saved.has(l.id)}" aria-label="Save ${esc(l.title)}">♥</button>
        </div>
        <div class="card-body">
          <a href="#stay-${l.id}" data-open="${l.id}" class="card-link">
            <div class="row">
              <h3>${esc(l.title)}</h3>
              <span class="rate">${l.reviews.length ? '★ ' + avg(l).toFixed(1) : 'New'}</span>
            </div>
            <p class="muted">${esc(l.place)} · Up to ${l.guests} guests</p>
            <p class="card-amenities muted">${l.amenities.slice(0, 3).map(esc).join(' · ')}</p>
          </a>
          <div class="card-footer">
            <a href="#stay-${l.id}" data-open="${l.id}" class="price-link">
              <b>${inr(from(l))}</b> <span class="muted">/ night</span>
            </a>
            <button type="button" class="card-wa-btn" data-wa-card="${l.id}" title="Chat on WhatsApp about ${esc(l.title)}" aria-label="Chat on WhatsApp about ${esc(l.title)}">
              ${WA_ICON_SVG}
            </button>
          </div>
        </div>
      </article>
    `).join('')
    : `<div class="empty">
        <h3>No stays match those filters yet</h3>
        <p>Try clearing your dates, lowering the minimum rating, or exploring another peaceful destination.</p>
        <button type="button" class="btn alt" id="reset">Reset all filters</button>
      </div>`;
}

function renderChips() {
  $('#chips').innerHTML = TYPES.map(t => `
    <button type="button" class="chip ${t === state.type ? 'on' : ''}" aria-pressed="${t === state.type}" data-t="${esc(t)}">${esc(t)}</button>
  `).join('');
}

function openDetail(id) {
  const l = LISTINGS.find(x => x.id === id);
  if (!l) return;
  const dlg = $('#detail');
  let room = l.rooms[0];
  let cal;

  const buildDist = () => [5, 4, 3, 2, 1].map(n => {
    const c = l.reviews.filter(r => r.stars === n).length;
    return `<div class="dist"><span>${n}</span><i><b style="width:${(c / (l.reviews.length || 1)) * 100}%"></b></i><span>${c}</span></div>`;
  }).join('');

  dlg.innerHTML = `
    <div class="dlg-head">
      <div>
        <span class="eyebrow">${esc(l.type)} · ${esc(l.place)}</span>
        <h2>${esc(l.title)}</h2>
      </div>
      <button type="button" class="x" aria-label="Close" data-close>×</button>
    </div>
    <div class="gallery">
      ${l.images.map((src, idx) => `
        <figure class="gal-item">
          <img src="${esc(src)}" alt="${esc(l.title)} photo ${idx + 1}" loading="lazy" onerror="imgFallback(this)">
        </figure>
      `).join('')}
    </div>
    <div class="cols">
      <div>
        <p class="muted meta-line">${esc(l.place)} · Up to ${l.guests} guests · <span id="avgTxt">${stars(avg(l))} ${avg(l).toFixed(1)} (${l.reviews.length} reviews)</span></p>
        <p class="about-copy">${esc(l.about)}</p>
        <h3>Included Amenities</h3>
        <ul class="tags">${l.amenities.map(a => `<li>${esc(a)}</li>`).join('')}</ul>
        <h3>Select Your Room</h3>
        <div id="rooms" class="rooms"></div>
        <h3>Pick Check-In & Check-Out Dates</h3>
        <div id="cal"></div>
        <h3>Guest Ratings & Reviews</h3>
        <div class="rv">
          <div class="big"><b id="bigAvg">${avg(l).toFixed(1)}</b><span class="muted">out of 5</span></div>
          <div id="dist">${buildDist()}</div>
        </div>
        <div id="reviews"></div>
        <form id="rform" class="rform">
          <fieldset>
            <legend>Share your experience</legend>
            <div class="pick">${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="s" id="s${n}" value="${n}" required><label for="s${n}" title="${n} stars">★</label>`).join('')}</div>
          </fieldset>
          <input name="n" placeholder="Your name" required maxlength="30">
          <textarea name="t" placeholder="Tell future guests about your stay..." required maxlength="300"></textarea>
          <button type="submit" class="btn alt">Post Review</button>
        </form>
      </div>
      <aside class="book">
        <p><b class="price" id="pp"></b> <span class="muted">/ night</span></p>
        <div class="dates">
          <div><small>CHECK-IN</small><span id="bin">Add date</span></div>
          <div><small>CHECK-OUT</small><span id="bout">Add date</span></div>
        </div>
        <div class="book-fields">
          <input id="bname" placeholder="Your name" aria-label="Your name" maxlength="60" autocomplete="name">
          <input id="bphone" type="tel" placeholder="Phone / WhatsApp" aria-label="Phone or WhatsApp number" maxlength="24" autocomplete="tel">
          <input id="bguests" type="number" min="1" max="${l.guests}" value="${Math.min(state.guests, l.guests)}" aria-label="Number of guests">
        </div>
        <button type="button" class="btn" id="reserve" disabled>Choose dates</button>
        <button type="button" class="btn wa-outline" id="detailWaBtn">
          ${WA_ICON_SVG}<span>Ask Host on WhatsApp</span>
        </button>
        <div id="sum" class="sum"></div>
        <p class="muted book-msg" id="msg" aria-live="polite"></p>
      </aside>
    </div>
  `;

  const drawRooms = () => {
    const a = cal && cal.start;
    const b = cal && cal.end;
    $('#rooms').innerHTML = l.rooms.map((r, i) => {
      const st = a && b
        ? (free(r, a, b) ? '<em class="ok">Available</em>' : '<em class="no">Booked on these dates</em>')
        : '<em class="muted">Select dates to check</em>';
      return `
        <label class="room ${r === room ? 'on' : ''}">
          <input type="radio" name="room" value="${i}" ${r === room ? 'checked' : ''}>
          <span><b>${esc(r.name)}</b><br><small class="muted">${esc(r.beds)}</small></span>
          <span class="rp">${inr(r.price)}<br>${st}</span>
        </label>
      `;
    }).join('');
  };

  const sel = () => {
    const a = cal.start;
    const b = cal.end;
    $('#bin').textContent = a || 'Add date';
    $('#bout').textContent = b || 'Add date';
    $('#pp').textContent = inr(room.price);
    const ok = a && b;
    $('#reserve').disabled = !ok;
    $('#reserve').textContent = ok ? 'Reserve Stay' : 'Choose dates';
    if (ok) {
      const n = nights(a, b);
      const sub = n * room.price;
      const fee = Math.round(sub * (window.STAYFINDER_CONFIG.feePercent ?? 8) / 100);
      $('#sum').innerHTML = `
        <div><span>${inr(room.price)} × ${n} night${n > 1 ? 's' : ''}</span><span>${inr(sub)}</span></div>
        <div><span>Botanical care & service fee</span><span>${inr(fee)}</span></div>
        <div class="tot"><span>Total</span><span>${inr(sub + fee)}</span></div>
      `;
    } else {
      $('#sum').innerHTML = '';
    }
    drawRooms();
  };

  const drawReviews = () => {
    $('#reviews').innerHTML = l.reviews.map(r => `
      <div class="rev">
        <b>${esc(r.name)}</b> <span class="muted">${esc(r.date)}</span><br>
        ${stars(r.stars)}
        <p>${esc(r.text)}</p>
      </div>
    `).join('');
    $('#avgTxt').innerHTML = `${stars(avg(l))} ${avg(l).toFixed(1)} (${l.reviews.length} reviews)`;
    $('#bigAvg').textContent = avg(l).toFixed(1);
    $('#dist').innerHTML = buildDist();
    renderGrid();
  };

  cal = new Calendar($('#cal'), { booked: room.booked, onChange: sel });
  cal.setRange(state.cin, state.cout);

  $('#rooms').onchange = e => {
    room = l.rooms[+e.target.value];
    cal.setBooked(room.booked);
    sel();
  };

  $('#detailWaBtn').onclick = () => {
    const rec = WhatsAppBackendService.sendInquiry({
      listing: l,
      roomName: room.name,
      cin: cal.start || state.cin,
      cout: cal.end || state.cout,
      guests: state.guests
    });
    showToast('WhatsApp inquiry logged & opened', `Ref ${rec.referenceId} · ${l.title}`);
  };

  $('#reserve').onclick = async () => {
    const btn = $('#reserve');
    const msg = $('#msg');
    const fullName = $('#bname').value.trim();
    const phone = $('#bphone').value.trim();
    if (!fullName || !phone) {
      msg.textContent = 'Please add your name and phone number to reserve.';
      $(fullName ? '#bphone' : '#bname').focus();
      return;
    }
    const picked = room;
    const { start, end } = cal;
    btn.disabled = true;
    btn.textContent = 'Reserving…';
    try {
      const res = await api('/api/reservations', {
        method: 'POST',
        body: { listingId: l.id, roomName: picked.name, checkIn: start, checkOut: end, guests: +$('#bguests').value, fullName, phone }
      });
      await loadState();
      cal.clear();
      cal.setBooked(room.booked);
      msg.textContent = `Reserved ${picked.name} (${start} to ${end}). Ref ${res.referenceId}`;
      showToast('Stay reserved!', `${l.title} · ${start} → ${end}`);
    } catch (e) {
      if (e.status === 409) {
        await loadState();
        cal.clear();
        cal.setBooked(room.booked);
      }
      sel();
      msg.textContent = e.message;
    }
  };

  $('#rform').onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('button');
    const f = new FormData(form);
    btn.disabled = true;
    try {
      await api('/api/reviews', {
        method: 'POST',
        body: { listingId: l.id, name: f.get('n'), stars: +f.get('s'), text: f.get('t') }
      });
      form.reset();
      await loadState();
      drawReviews();
      showToast('Thank you for your review!');
    } catch (err) {
      showToast('Review not posted', err.message);
    } finally {
      btn.disabled = false;
    }
  };

  dlg.onclick = e => {
    if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
  };
  dlg.onclose = () => history.replaceState(null, '', location.pathname);

  sel();
  drawReviews();
  dlg.showModal();
  dlg.scrollTop = 0;
}

// 5-Second Timed Enquiry Pop-Up Modal (Routes to Admin Panel Queue)
function openEnquiryModal(source = 'manual_trigger') {
  const modal = $('#enquiryModal');
  if (!modal || modal.open) return;
  const sourceField = $('#enqSource');
  if (sourceField) sourceField.value = source;
  if (state.cin && $('#enqCin') && !$('#enqCin').value) $('#enqCin').value = state.cin;
  if (state.cout && $('#enqCout') && !$('#enqCout').value) $('#enqCout').value = state.cout;
  modal.showModal();
}

function initEnquiryModal() {
  const modal = $('#enquiryModal');
  const form = $('#enquiryForm');
  const feedback = $('#enqFeedback');
  if (!modal || !form) return;

  // Set min date on enquiry date pickers
  const todayStr = iso(new Date());
  if ($('#enqCin')) $('#enqCin').min = todayStr;
  if ($('#enqCout')) $('#enqCout').min = todayStr;

  // Trigger automatically after 5 seconds (5000ms) if user hasn't already interacted with it
  const delay = (window.STAYFINDER_CONFIG && window.STAYFINDER_CONFIG.popupDelayMs) ?? 5000;
  if (delay > 0) setTimeout(() => {
    const detailOpen = $('#detail') && $('#detail').open;
    const adminOpen = $('#adminQueueModal') && $('#adminQueueModal').open;
    const waOpen = $('#waPopover') && $('#waPopover').classList.contains('open');
    if (!AdminEnquiryService.wasPopupHandled() && !detailOpen && !adminOpen && !waOpen && !modal.open) {
      openEnquiryModal('5s_popup_modal');
    }
  }, delay);

  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('[data-close-enq]')) {
      AdminEnquiryService.markPopupDismissed();
      modal.close();
    }
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(form);
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    let record;
    try {
      record = await AdminEnquiryService.submitEnquiry({
      source: fd.get('source'),
      fullName: fd.get('fullName'),
      phone: fd.get('phone'),
      email: fd.get('email'),
      destination: fd.get('destination'),
      checkIn: fd.get('checkIn'),
      checkOut: fd.get('checkOut'),
      guests: fd.get('guests'),
      budgetRange: fd.get('budgetRange'),
      notes: fd.get('notes')
      });
    } catch (err) {
      showToast('Enquiry not sent', err.message);
      return;
    } finally {
      btn.disabled = false;
    }

    feedback.innerHTML = `
      <div class="enq-success">
        <strong>Enquiry Sent to Admin Queue!</strong>
        <p>Reference ID: <code>${esc(record.referenceId)}</code>. Our stay specialist will reach out shortly.</p>
      </div>
    `;
    showToast('Enquiry queued for Admin Panel', `Ref ${record.referenceId}`);
    form.reset();
    setTimeout(() => {
      if (modal.open) modal.close();
      feedback.innerHTML = '';
    }, 2200);
  });
}

// Floating Bottom-Right WhatsApp Concierge Widget
function initWhatsAppWidget() {
  const fab = $('#waCornerBtn');
  const pop = $('#waPopover');
  const closeBtn = $('#waPopClose');
  const form = $('#waPopForm');
  const input = $('#waPopInput');
  if (!fab || !pop) return;

  fab.addEventListener('click', () => {
    const isOpen = pop.classList.toggle('open');
    fab.setAttribute('aria-expanded', String(isOpen));
    if (isOpen && input) setTimeout(() => input.focus(), 100);
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      pop.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
    });
  }

  pop.querySelectorAll('[data-wa-quick]').forEach(chip => {
    chip.addEventListener('click', () => {
      const rec = WhatsAppBackendService.sendInquiry({
        cin: state.cin,
        cout: state.cout,
        guests: state.guests,
        customMessage: chip.dataset.waQuick
      });
        pop.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
      showToast('WhatsApp Concierge launched', `Logged Ref ${rec.referenceId}`);
    });
  });

  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = input ? input.value.trim() : '';
      const rec = WhatsAppBackendService.sendInquiry({
        cin: state.cin,
        cout: state.cout,
        guests: state.guests,
        customMessage: text
      });
        if (input) input.value = '';
      pop.classList.remove('open');
      fab.setAttribute('aria-expanded', 'false');
      showToast('WhatsApp message dispatched', `Logged Ref ${rec.referenceId}`);
    });
  }
}

// Event Bindings
$('#search').onsubmit = e => {
  e.preventDefault();
  state.q = $('#q').value;
  state.cin = $('#cin').value;
  state.cout = $('#cout').value;
  state.guests = Math.max(1, +$('#guests').value || 1);
  renderGrid();
};

$('#q').oninput = e => {
  state.q = e.target.value;
  renderGrid();
};

$('#minRating').onchange = e => {
  state.minRating = +e.target.value;
  renderGrid();
};

$('#sort').onchange = e => {
  state.sort = e.target.value;
  renderGrid();
};

$('#chips').onclick = e => {
  const b = e.target.closest('[data-t]');
  if (b) {
    state.type = b.dataset.t;
    renderChips();
    renderGrid();
  }
};

$('#grid').onclick = e => {
  const waBtn = e.target.closest('[data-wa-card]');
  const heartBtn = e.target.closest('[data-save]');
  const openBtn = e.target.closest('[data-open]');

  if (waBtn) {
    e.preventDefault();
    e.stopPropagation();
    const id = +waBtn.dataset.waCard;
    const listing = LISTINGS.find(x => x.id === id);
    if (listing) {
      const rec = WhatsAppBackendService.sendInquiry({
        listing,
        cin: state.cin,
        cout: state.cout,
        guests: state.guests
      });
        showToast(`WhatsApp opened for ${listing.title}`, `Backend Ref: ${rec.referenceId}`);
    }
    return;
  }

  if (heartBtn) {
    e.preventDefault();
    e.stopPropagation();
    const id = +heartBtn.dataset.save;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    try { localStorage.setItem('stayfinder_wishlist', JSON.stringify([...state.saved])); } catch { /* ignore */ }
    renderGrid();
    showToast(state.saved.has(id) ? 'Saved to your wishlist' : 'Removed from wishlist');
    return;
  }

  if (openBtn) {
    e.preventDefault();
    openDetail(+openBtn.dataset.open);
    return;
  }

  if (e.target.id === 'reset') {
    Object.assign(state, { q: '', type: 'All', guests: 1, minRating: 0, cin: '', cout: '' });
    ['q', 'cin', 'cout'].forEach(i => ($('#' + i).value = ''));
    $('#guests').value = 1;
    $('#minRating').value = 0;
    renderChips();
    renderGrid();
  }
};

document.querySelectorAll('[data-open-enquiry]').forEach(btn => {
  btn.addEventListener('click', () => openEnquiryModal('header_cta'));
});

// Initialize App
const todayIso = iso(new Date());
$('#cin').min = $('#cout').min = todayIso;
updateAdminBadge();
loadContent().then(() => {
  TYPES = ['All', ...new Set(LISTINGS.map(l => l.type))];
  seedReviews = new Map(LISTINGS.map(l => [l.id, [...l.reviews]]));
  renderChips();
  renderGrid();
  loadState();
  initWhatsAppWidget();
  initEnquiryModal();
});
