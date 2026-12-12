// Admin only. GET: everything in the queue. DELETE: cancel a reservation or remove a review.
const c = require('../_lib/core');

const reservations = async r => Object.values(await r.hGetAll('sf:reservations'))
  .map(x => JSON.parse(x))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

module.exports = c.route({
  GET: async req => {
    await c.requireAdmin(req);
    const r = await c.db();
    const reviews = [];
    for (const l of (await c.getContent()).listings) {
      for (const v of await c.readList(c.reviewKey(l.id))) reviews.push({ ...v, listingId: l.id, listingTitle: l.title });
    }
    return {
      enquiries: await c.readList('sf:enquiries'),
      whatsappInquiries: await c.readList('sf:whatsapp'),
      reservations: await reservations(r),
      reviews
    };
  },
  DELETE: async req => {
    await c.requireAdmin(req);
    const b = c.body(req);
    const r = await c.db();
    if (b.type === 'reservation') {
      const raw = await r.hGet('sf:reservations', c.required(b.id, 40, 'id'));
      if (!raw) c.fail(404, 'Reservation not found');
      const x = JSON.parse(raw);
      await r.multi()
        .sRem(c.bookedKey(x.listingId, x.roomKey || x.roomName), c.stayDates(x.checkIn, x.checkOut))
        .hDel('sf:reservations', x.referenceId)
        .exec();
    } else if (b.type === 'review') {
      const key = c.reviewKey((await c.listing(b.listingId)).id);
      const raw = (await r.lRange(key, 0, -1)).find(x => JSON.parse(x).id === b.id);
      if (!raw) c.fail(404, 'Review not found');
      await r.lRem(key, 1, raw);
    } else {
      c.fail(400, 'Unknown type');
    }
    return { ok: true };
  }
});
