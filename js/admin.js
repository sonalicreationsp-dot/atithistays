const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'stayfinder_admin_token';
const TABS = ['Stays', 'Page text', 'Contact & settings', 'Inbox', 'Account'];
let content, queue, tab = 'Stays', dirty = false, openId = null;

async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem(KEY) || ''}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed. Please try again.'), { status: res.status });
  return data;
}
const status = t => ($('#status').textContent = t);
const changed = () => { dirty = true; status('Unpublished changes'); };
const get = path => path.split('.').reduce((o, k) => o[k], content);

// One labelled input bound to a place in `content`. kind: text | number | area | lines
function field(label, path, kind = 'text') {
  const v = get(path);
  const attrs = `data-p="${path}" data-k="${kind}"`;
  return `<label>${label}${kind === 'area' || kind === 'lines'
    ? `<textarea rows="${kind === 'lines' ? 4 : 3}" ${attrs}>${esc(kind === 'lines' ? v.join('\n') : v)}</textarea>`
    : `<input type="${kind}" value="${esc(v)}" ${attrs}>`}</label>`;
}
const act = (name, path, text) => `<button type="button" class="quiet" data-act="${name}" data-path="${path}">${text}</button>`;
const rows = (path, cols, addText) => get(path).map((_, i) =>
  `<div class="row">${cols.map(([l, k, t]) => field(l, `${path}.${i}.${k}`, t)).join('')}${act('remove', `${path}.${i}`, 'Remove')}</div>`
).join('') + act('add', path, addText);

const EYE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = EYE.replace('</svg>', '<path d="M3 3l18 18"/></svg>');
const secretField = (id, label, auto) => `<label>${label}<span class="pw"><input type="password" id="${id}" required autocomplete="${auto}"><button type="button" class="eye" data-eye="${id}" aria-label="Show ${label.toLowerCase()}" aria-pressed="false">${EYE}</button></span></label>`;
const newFields = () => secretField('new', 'New password (10 characters or more)', 'new-password') + secretField('again', 'Repeat new password', 'new-password');

const views = {
  'Account': () => `<form class="box login" id="change"><h3>Change password</h3>${secretField('password', 'Current password', 'current-password')}${newFields()}<button>Change password</button><p role="alert" id="msg"></p></form>`,
  'Stays': () => content.listings.map((l, i) => {
    const p = `listings.${i}`;
    return `<details data-id="${l.id}" ${l.id === openId ? 'open' : ''}>
      <summary>${esc(l.title || 'New stay')} (${esc(l.place)})</summary>
      <div class="grid">${field('Title', `${p}.title`)}${field('Place', `${p}.place`)}${field('Type (filter chip)', `${p}.type`)}
      ${field('Badge', `${p}.badge`)}${field('Maximum guests', `${p}.guests`, 'number')}</div>
      ${field('Description', `${p}.about`, 'area')}
      <div class="grid">${field('Amenities, one per line', `${p}.amenities`, 'lines')}${field('Photo links, one per line (first is the cover)', `${p}.images`, 'lines')}</div>
      <div class="thumbs">${l.images.filter(Boolean).map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>
      <h3>Rooms</h3>${rows(`${p}.rooms`, [['Name', 'name'], ['Beds', 'beds'], ['Price per night (₹)', 'price', 'number']], 'Add room')}
      <h3>Featured reviews</h3>${rows(`${p}.reviews`, [['Name', 'name'], ['Stars (1–5)', 'stars', 'number'], ['Review', 'text'], ['Date', 'date']], 'Add review')}
      <p>${act('up', p, 'Move up')} ${act('remove', p, 'Delete this stay')}</p>
    </details>`;
  }).join('') + act('add', 'listings', 'Add a stay'),
  'Page text': () => `<div class="box">${[['Brand name', 'brandName'], ['Small heading above title', 'heroKicker'], ['Main title', 'heroTitle'],
    ['Introduction', 'heroText', 'area'], ['Footer text', 'footerText'], ['Enquiry pop-up title', 'enquiryTitle'],
    ['Pop-up banner heading', 'bannerTitle'], ['Pop-up banner text', 'bannerText', 'area']]
    .map(([l, k, t]) => field(l, `settings.${k}`, t)).join('')}</div>`,
  'Contact & settings': () => `<div class="box grid">${[['WhatsApp number with country code', 'whatsappNumber'], ['WhatsApp box title', 'waTitle'],
    ['WhatsApp box subtitle', 'waSubtitle'], ['Facebook link', 'facebook'], ['Instagram link', 'instagram'], ['YouTube link', 'youtube'],
    ['Pop-up delay in seconds (0 turns it off)', 'popupSeconds', 'number'], ['Service fee %', 'feePercent', 'number']]
    .map(([l, k, t]) => field(l, `settings.${k}`, t)).join('')}</div>
    <div class="box"><h3>WhatsApp quick messages</h3>${rows('settings.quickMessages', [['Button label', 'label'], ['Message', 'message']], 'Add message')}</div>`,
  'Inbox': () => {
    if (!queue) return '<p>Loading…</p>';
    const section = (title, list, row) => `<div class="box"><h3>${title} (${list.length})</h3>${list.map(x => `<div class="row"><p>${row(x)}</p></div>`).join('') || '<p>Nothing here yet.</p>'}</div>`;
    const del = (type, id, listing, text) => `<br><button class="quiet" data-del="${type}" data-id="${esc(id)}" data-listing="${listing || ''}">${text}</button>`;
    return '<p><button class="quiet" id="export">Export as JSON</button></p>' + section('Reservations', queue.reservations, x => `<b>${esc(x.guest.fullName)}</b>, ${esc(x.guest.phone)}<br>${esc(x.listingTitle)}, ${esc(x.roomName)}<br>${esc(x.checkIn)} to ${esc(x.checkOut)}, ₹${esc(x.total)}${del('reservation', x.referenceId, '', 'Cancel booking')}`)
      + section('Enquiries', queue.enquiries, x => `<b>${esc(x.guest.fullName)}</b>, ${esc(x.guest.phone)} ${esc(x.guest.email)}<br>${esc(x.trip.destination)}, ${esc(x.trip.guests)} guests, ${esc(x.trip.budgetRange)}<br>${esc(x.trip.checkIn || '')} ${esc(x.trip.checkOut || '')}<br>${esc(x.notes)}`)
      + section('WhatsApp clicks', queue.whatsappInquiries, x => `<b>${esc(x.listingTitle)}</b><br>${esc(x.message)}`)
      + section('Visitor reviews', queue.reviews, x => `<b>${esc(x.name)}</b> on ${esc(x.listingTitle)}, ${esc(x.stars)}★<br>${esc(x.text)}${del('review', x.id, x.listingId, 'Delete review')}`);
  }
};

function render() {
  $('#tabs').hidden = $('#out').hidden = false;
  $('#savebar').hidden = tab === 'Account';
  document.body.classList.remove('signed-out');
  $('#tabs').innerHTML = TABS.map(t => `<button class="${t === tab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('');
  $('#view').innerHTML = views[tab]();
}

function login(message = '', forgot = false) {
  $('#tabs').hidden = $('#savebar').hidden = $('#out').hidden = true;
  document.body.classList.add('signed-out');
  $('#view').innerHTML = forgot
    ? `<div class="box login"><h1>Forgot password</h1>
      <p>The site owner can reset it in Vercel:</p>
      <ol><li>Open the project, then Settings, then Environment Variables.</li><li>Set ADMIN_PASSWORD to a new password you have not used here.</li><li>Redeploy, then sign in with it.</li></ol>
      <button type="button" class="link" data-forgot="">Back to sign in</button></div>`
    : `<form class="box login" id="login">
    <h1>Admin sign in</h1>
    <label>Admin ID<input id="id" required autocomplete="username"></label>
    ${secretField('password', 'Password', 'current-password')}
    <button>Sign in</button>
    <p role="alert" id="msg">${esc(message)}</p>
    <button type="button" class="link" data-forgot="1">Forgot password?</button>
  </form>`;
}

async function start() {
  if (!sessionStorage.getItem(KEY)) return login();
  try {
    queue = await api('/api/admin/queue'); // also checks the session
    if (!dirty) content = await api('/api/content'); // keep unpublished edits after signing in again
    render();
  } catch (e) {
    if (e.status === 401) sessionStorage.removeItem(KEY);
    login(e.message);
  }
}

$('#view').addEventListener('click', e => {
  const eye = e.target.closest('[data-eye]');
  if (eye) {
    const input = document.getElementById(eye.dataset.eye);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.innerHTML = show ? EYE_OFF : EYE;
    eye.setAttribute('aria-pressed', show);
  } else if (e.target.dataset.forgot !== undefined) {
    login('', Boolean(e.target.dataset.forgot));
  } else if (e.target.id === 'export') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(queue, null, 2)], { type: 'application/json' }));
    a.download = 'stayfinder-inbox.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }
});

$('#view').addEventListener('submit', async e => {
  e.preventDefault();
  const action = e.target.getAttribute('id');
  const val = id => e.target.querySelector('#' + id)?.value;
  const say = t => (e.target.querySelector('#msg').textContent = t);
  if (action !== 'login' && val('new') !== val('again')) return say('The new passwords do not match.');
  try {
    const { token } = await api('/api/admin/auth', 'POST', { action, id: val('id'), password: val('password'), newPassword: val('new') });
    sessionStorage.setItem(KEY, token);
    if (action === 'change') { e.target.reset(); say('Password changed. Other sessions are signed out.'); }
    else start();
  } catch (err) { say(err.message); }
});

$('#out').onclick = () => {
  if (dirty && !confirm('Sign out and lose unpublished changes?')) return;
  dirty = false;
  sessionStorage.removeItem(KEY);
  content = queue = null;
  status('');
  login();
};

$('#view').addEventListener('input', e => {
  const { p, k } = e.target.dataset;
  if (!p) return;
  const keys = p.split('.'), last = keys.pop(), v = e.target.value;
  get(keys.join('.'))[last] = k === 'lines' ? v.split('\n') : k === 'number' && v !== '' ? Number(v) : v;
  changed();
});
$('#view').addEventListener('toggle', e => {
  if (e.target.open) openId = Number(e.target.dataset.id);
}, true);

$('#view').addEventListener('click', async e => {
  const { act: a, path, del, id, listing } = e.target.dataset;
  if (del) {
    if (!confirm(`${e.target.textContent}? This cannot be undone.`)) return;
    try {
      await api('/api/admin/queue', 'DELETE', { type: del, id, listingId: listing });
      queue = await api('/api/admin/queue');
      render();
    } catch (err) { alert(err.message); }
    return;
  }
  if (!a) return;
  if (a === 'add') {
    const list = get(path);
    if (path === 'listings') {
      openId = Date.now();
      list.push({ id: openId, title: '', place: '', type: 'Homestay', badge: '', about: '', guests: 2, amenities: [], images: [], reviews: [],
        rooms: [{ key: `r${openId}`, name: '', beds: '', price: 1000 }] });
    } else if (path.endsWith('rooms')) list.push({ key: `r${Date.now()}`, name: '', beds: '', price: 1000 });
    else if (path.endsWith('reviews')) list.push({ name: '', stars: 5, text: '', date: '' });
    else list.push({ label: '', message: '' });
  } else {
    const keys = path.split('.'), i = Number(keys.pop()), list = get(keys.join('.'));
    if (a === 'up') { if (i) list.splice(i - 1, 2, list[i], list[i - 1]); }
    else if (confirm('Remove this? It takes effect when you publish.')) list.splice(i, 1);
    else return;
  }
  changed();
  render();
});

$('#tabs').onclick = e => { if (e.target.dataset.tab) { tab = e.target.dataset.tab; render(); } };
$('#save').onclick = async () => {
  status('Publishing…');
  try {
    content = await api('/api/content', 'PUT', content);
    dirty = false;
    render();
    status('Published. Reload the site to see it.');
  } catch (e) { status(e.message); if (e.status === 401) login(e.message); }
};
$('#reset').onclick = async () => {
  if (!confirm('Replace all saved content with the original from the code? This cannot be undone.')) return;
  try {
    content = await api('/api/content', 'DELETE');
    dirty = false;
    render();
    status('Original content restored.');
  } catch (e) { status(e.message); }
};
window.onbeforeunload = e => { if (dirty) e.preventDefault(); };
start();
