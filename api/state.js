// GET /api/state -> booked dates and visitor reviews (public, contains no personal contact data)
const { getContent, db, route, today, bookedKey, readList, reviewKey } = require('./_lib/core');

module.exports = route({
  GET: async () => {
    const r = await db();
    const now = today();
    const booked = {};
    const reviews = {};
    await Promise.all((await getContent()).listings.map(async l => {
      booked[l.id] = {};
      await Promise.all(l.rooms.map(async room => {
        booked[l.id][room.name] = (await r.sMembers(bookedKey(l.id, room.key))).filter(d => d >= now);
      }));
      reviews[l.id] = (await readList(reviewKey(l.id))).map(({ name, stars, text, date }) => ({ name, stars, text, date }));
    }));
    return { booked, reviews };
  }
});
