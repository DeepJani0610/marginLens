export function createHealthController(checkDatabase) {
  return async function getHealth(req, res) {
    try {
      await checkDatabase();
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      console.error('Database health check failed:', error.code ?? error.name);
      res.status(503).json({ status: 'degraded', database: 'unavailable' });
    }
  };
}
