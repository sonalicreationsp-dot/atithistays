// Editable site content. Saved copy lives in Redis; data.js and these settings are the defaults.
const DEFAULTS = {
  brandName: 'StayFinder',
  heroKicker: 'Curated Nature & Heritage Escapes',
  heroTitle: 'Find your peaceful sanctuary, pick your dates.',
  heroText: 'Handpicked lakeview homestays, cedar mountain cabins, emerald backwater houseboats, and misty tea-estate bungalows.',
  footerText: '© 2026 StayFinder · Peaceful Botanical Stays',
  enquiryTitle: 'Plan Your Peaceful Getaway',
  bannerTitle: 'Tell us what you are looking for',
  bannerText: 'Share your dates and preferences—your enquiry goes directly to our Admin Panel team for tailored stay recommendations.',
  waTitle: 'StayFinder WhatsApp',
  waSubtitle: 'Instant booking & availability support',
  whatsappNumber: '919087654321',
  facebook: 'https://www.facebook.com',
  instagram: 'https://www.instagram.com',
  youtube: 'https://www.youtube.com',
  popupSeconds: 5,
  feePercent: 8,
  quickMessages: [
    { label: 'Weekend availability', message: 'Hi StayFinder! Please share available stays for this weekend.' },
    { label: 'Family retreat help', message: 'Hi StayFinder! I need help planning a family retreat.' },
    { label: 'Group booking rates', message: 'Hi StayFinder! Do you have group discounts?' }
  ]
};

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const num = (v, min, max, d) => (v === '' || v == null || !Number.isFinite(+v) ? d : Math.min(max, Math.max(min, Math.round(+v))));
const arr = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const url = v => (/^(https?:\/\/|assets\/)\S+$/.test(str(v, 500)) ? str(v, 500) : '');

// Returns a safe copy of what the dashboard sent, or throws through fail()
function clean(input, fail) {
  const s = input?.settings || {};
  const settings = {};
  for (const [k, d] of Object.entries(DEFAULTS)) if (typeof d === 'string') settings[k] = str(s[k], 300);
  for (const k of ['facebook', 'instagram', 'youtube']) settings[k] = url(s[k]);
  settings.whatsappNumber = str(s.whatsappNumber, 20).replace(/\D/g, '');
  settings.popupSeconds = num(s.popupSeconds, 0, 600, 5);
  settings.feePercent = num(s.feePercent, 0, 50, 8);
  settings.quickMessages = arr(s.quickMessages, 6)
    .map(q => ({ label: str(q.label, 40), message: str(q.message, 300) }))
    .filter(q => q.label && q.message);

  const ids = new Set();
  const listings = arr(input?.listings, 100).map((l, i) => {
    const title = str(l.title, 80) || fail(400, `Stay ${i + 1} needs a title`);
    const id = num(l.id, 1, Number.MAX_SAFE_INTEGER, 0);
    if (!id || ids.has(id)) fail(400, `${title}: invalid id`);
    ids.add(id);
    const names = new Set();
    const rooms = arr(l.rooms, 20).map(r => {
      const name = str(r.name, 60);
      if (!name || names.has(name)) fail(400, `${title}: each room needs a unique name`);
      names.add(name);
      // num() clamps, so check the raw value first: 0 or a negative price must be rejected, not saved as ₹1
      if (!(Number(r.price) >= 1)) fail(400, `${title}: ${name} needs a price of ₹1 or more`);
      const price = num(r.price, 1, 1000000, 0);
      return { key: str(r.key, 60) || name, name, beds: str(r.beds, 80), price };
    });
    if (!rooms.length) fail(400, `${title}: add at least one room`);
    if (new Set(rooms.map(r => r.key)).size !== rooms.length) fail(400, `${title}: a new room reuses an old room's original name. Pick another name`);
    const images = arr(l.images, 12).map(url).filter(Boolean);
    return {
      id, title, rooms,
      place: str(l.place, 80), type: str(l.type, 30) || 'Stay', badge: str(l.badge, 30), about: str(l.about, 1000),
      guests: num(l.guests, 1, 20, 2),
      amenities: arr(l.amenities, 20).map(a => str(a, 40)).filter(Boolean),
      images: images.length ? images : ['assets/photo-placeholder.svg'],
      reviews: arr(l.reviews, 50)
        .map(r => ({ name: str(r.name, 30), stars: num(r.stars, 1, 5, 5), text: str(r.text, 300), date: str(r.date, 20) }))
        .filter(r => r.name && r.text)
    };
  });
  return { settings, listings };
}

module.exports = { DEFAULTS, clean };
