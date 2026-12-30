import { prisma } from '../config/prisma.js';

export async function update(req, res) {
  const { id, name, importDutyPct } = await prisma.business.update({
    where: { id: req.user.businessId },
    data: { importDutyPct: req.body.importDutyPct },
  });
  res.json({ business: { id, name, importDutyPct } });
}
