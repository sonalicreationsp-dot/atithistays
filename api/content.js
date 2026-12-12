// GET: site content (public). PUT: save (admin). DELETE: restore original content (admin).
const c = require('./_lib/core');
const { clean } = require('./_lib/content');

module.exports = c.route({
  GET: () => c.getContent(),
  PUT: async req => {
    await c.requireAdmin(req);
    let b = req.body;
    try { if (typeof b === 'string') b = JSON.parse(b); } catch { c.fail(400, 'Invalid JSON'); }
    if (JSON.stringify(b || {}).length > 500000) c.fail(413, 'Content is too large');
    const current = await c.getContent();
    if (b?.version !== current.version) c.fail(409, 'Someone else saved changes. Reload the dashboard before saving.');
    const next = { ...clean(b, c.fail), version: current.version + 1 };
    await (await c.db()).set('sf:content', JSON.stringify(next));
    return next;
  },
  DELETE: async req => {
    await c.requireAdmin(req);
    await (await c.db()).del('sf:content');
    return c.getContent();
  }
});
