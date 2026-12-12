// POST /api/reviews
const c = require('./_lib/core');

module.exports = c.route({
  POST: async req => {
    const b = c.body(req);
    await c.rateLimit(req, 'review', 3, 3600);
    const l = await c.listing(b.listingId);
    const stars = Number(b.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) c.fail(400, 'Rating must be 1 to 5 stars');
    const review = {
      id: c.makeRef('SF-REV'),
      name: c.required(b.name, 30, 'Name'),
      stars,
      text: c.required(b.text, 300, 'Review'),
      date: new Date().toLocaleString('en', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
    };
    await c.push(c.reviewKey(l.id), review, 200);
    return review;
  }
});
