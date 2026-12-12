// POST /api/reservations -> books a room. The check and the write are atomic, so dates can't be double-booked.
const c = require('./_lib/core');

const RESERVE = `
for i = 3, #ARGV do
  if redis.call('SISMEMBER', KEYS[1], ARGV[i]) == 1 then return 0 end
end
for i = 3, #ARGV do redis.call('SADD', KEYS[1], ARGV[i]) end
redis.call('HSET', KEYS[2], ARGV[1], ARGV[2])
return 1`;

module.exports = c.route({
  POST: async req => {
    const b = c.body(req);
    await c.rateLimit(req, 'reserve', 5, 3600);
    const l = await c.listing(b.listingId);
    const room = l.rooms.find(x => x.name === b.roomName) || c.fail(400, 'Unknown room');
    const { checkIn, checkOut } = b;
    if (!c.isDate(checkIn) || !c.isDate(checkOut) || checkIn >= checkOut) c.fail(400, 'Invalid dates');
    if (checkIn < c.today()) c.fail(400, 'Check-in cannot be in the past');
    if (Date.parse(checkIn) - Date.parse(c.today()) > 365 * 864e5) c.fail(400, 'Bookings open up to one year ahead');
    const dates = c.stayDates(checkIn, checkOut);
    if (dates.length > 30) c.fail(400, 'Maximum stay is 30 nights');
    const guests = Number(b.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > l.guests) c.fail(400, `This stay allows 1 to ${l.guests} guests`);

    const subtotal = dates.length * room.price; // price always comes from the server
    const fee = Math.round(subtotal * (await c.getContent()).settings.feePercent / 100);
    const record = {
      referenceId: c.makeRef('SF-RES'),
      listingId: l.id, listingTitle: l.title, roomName: room.name, roomKey: room.key,
      checkIn, checkOut, nights: dates.length, guests,
      guest: { fullName: c.required(b.fullName, 60, 'Name'), phone: c.phone(b.phone) },
      subtotal, fee, total: subtotal + fee,
      createdAt: new Date().toISOString()
    };
    const r = await c.db();
    const ok = await r.eval(RESERVE, {
      keys: [c.bookedKey(l.id, room.key), 'sf:reservations'],
      arguments: [record.referenceId, JSON.stringify(record), ...dates]
    });
    if (!ok) c.fail(409, 'Sorry, one or more of those dates was just booked. Please pick different dates.');
    return { referenceId: record.referenceId, total: record.total };
  }
});
