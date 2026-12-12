// POST {action: 'login' | 'change'}
const c = require('../_lib/core');

module.exports = c.route({
  POST: async req => {
    const b = c.body(req);
    const a = c.auth;
    const { id } = a.env();
    if (b.action === 'change') {
      await a.requireAdmin(req);
      await c.rateLimit(req, 'change', 10, 900);
      if (!(await a.checkPassword(b.password))) c.fail(400, 'Current password is wrong');
    } else if (b.action === 'login') {
      await c.rateLimit(req, 'login', 10, 900);
      const idOk = a.same(b.id, id);
      const passwordOk = await a.checkPassword(b.password);
      if (!(idOk && passwordOk)) c.fail(401, 'Those details do not match');
      return a.issue();
    } else {
      c.fail(400, 'Unknown action');
    }
    await a.setPassword(b.newPassword);
    return a.issue();
  }
});
