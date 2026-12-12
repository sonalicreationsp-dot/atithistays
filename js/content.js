// Replaces the built-in content with what was saved in the admin dashboard
async function loadContent() {
  let data;
  try { data = await api('/api/content'); } catch { return; } // keep data.js content if the API is down
  const s = data.settings;
  data.listings.forEach(l => l.rooms.forEach(r => (r.booked = new Set())));
  LISTINGS.splice(0, LISTINGS.length, ...data.listings);
  Object.assign(window.STAYFINDER_CONFIG, {
    brandName: s.brandName, whatsappNumber: s.whatsappNumber,
    popupDelayMs: s.popupSeconds * 1000, feePercent: s.feePercent
  });
  const set = (sel, value) => { const el = document.querySelector(sel); if (el) el.textContent = value; };
  set('.hero-kicker', s.heroKicker);
  set('.hero h1', s.heroTitle);
  set('.hero-inner > p', s.heroText);
  set('.site-footer > span', s.footerText);
  set('#enqHeading', s.enquiryTitle);
  set('.enq-banner strong', s.bannerTitle);
  set('.enq-banner p', s.bannerText);
  set('.wa-pop-head strong', s.waTitle);
  set('.wa-pop-head small', s.waSubtitle);
  document.querySelector('.brand').lastChild.textContent = ' ' + s.brandName;
  for (const [cls, key] of [['fb', 'facebook'], ['ig', 'instagram'], ['yt', 'youtube']]) {
    const a = document.querySelector('.social-pill.' + cls);
    a.hidden = !s[key];
    a.style.display = s[key] ? '' : 'none';
    if (s[key]) a.href = s[key];
  }
  const chips = document.querySelector('.wa-quick-chips');
  chips.replaceChildren(...s.quickMessages.map(q => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = q.label;
    b.dataset.waQuick = q.message;
    return b;
  }));
}
