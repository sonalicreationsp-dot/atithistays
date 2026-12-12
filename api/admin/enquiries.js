// POST /api/admin/enquiries (public: the enquiry form)   GET /api/admin/enquiries (admin only)
const c = require('../_lib/core');

module.exports = c.route({
  GET: async req => {
    await c.requireAdmin(req);
    return { enquiries: await c.readList('sf:enquiries') };
  },
  POST: async req => {
    const b = c.body(req);
    await c.rateLimit(req, 'enquiry', 5, 3600);
    const guest = b.guest || {};
    const trip = b.trip || {};
    const email = c.text(guest.email, 80);
    if (email && !/^\S+@\S+\.\S+$/.test(email)) c.fail(400, 'Please enter a valid email address');
    const checkIn = c.isDate(trip.checkIn) ? trip.checkIn : null;
    const checkOut = c.isDate(trip.checkOut) ? trip.checkOut : null;
    if (checkIn && checkOut && checkOut <= checkIn) c.fail(400, 'Check-out must be after check-in');
    const record = {
      referenceId: c.makeRef('SF-ENQ'),
      status: 'new',
      source: c.text(b.source, 40),
      guest: { fullName: c.required(guest.fullName, 60, 'Name'), phone: c.phone(guest.phone), email },
      trip: {
        destination: c.text(trip.destination, 80) || 'Flexible',
        checkIn, checkOut,
        guests: Math.min(20, Math.max(1, parseInt(trip.guests, 10) || 2)),
        budgetRange: c.text(trip.budgetRange, 30) || 'Any'
      },
      notes: c.text(b.notes, 300),
      submittedAt: new Date().toISOString()
    };
    await c.push('sf:enquiries', record);
    return { referenceId: record.referenceId };
  }
});
