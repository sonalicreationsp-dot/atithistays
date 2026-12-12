// POST /api/inquiries/whatsapp -> logs a WhatsApp click
const c = require('../_lib/core');

module.exports = c.route({
  POST: async req => {
    const b = c.body(req);
    await c.rateLimit(req, 'wa', 30, 3600);
    const l = b.listingId == null ? null : await c.listing(b.listingId);
    const record = {
      referenceId: /^SF-WA-[A-Z0-9]{5,20}$/.test(b.referenceId) ? b.referenceId : c.makeRef('SF-WA'),
      listingId: l ? l.id : null,
      listingTitle: l ? l.title : 'General Concierge',
      location: l ? l.place : 'All Destinations',
      roomName: c.text(b.roomName, 60) || null,
      checkIn: c.isDate(b.checkIn) ? b.checkIn : null,
      checkOut: c.isDate(b.checkOut) ? b.checkOut : null,
      guests: Math.min(20, Math.max(1, parseInt(b.guests, 10) || 1)),
      message: c.text(b.message, 600),
      createdAt: new Date().toISOString()
    };
    await c.push('sf:whatsapp', record);
    return { referenceId: record.referenceId };
  }
});
