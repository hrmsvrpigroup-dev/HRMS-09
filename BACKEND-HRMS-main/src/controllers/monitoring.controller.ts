import { Response } from 'express'

import { prisma } from '../config/database'
import { AuthRequest } from '../middleware/auth.middleware'
import { sendError, sendSuccess } from '../utils/response.utils'
import { supabaseService } from '../services/supabase.service'

export const monitoringController = {
  async screenshots(req: AuthRequest, res: Response) {
    const tenantId = req.tenantId ?? req.user?.tenantId
    // eslint-disable-next-line no-console
    console.log('[Monitoring] screenshots called. req.tenantId=', req.tenantId, ' req.user=', JSON.stringify(req.user))

    if (!tenantId) {
      return sendError(res, 'Tenant context not found', 400)
    }

    const whereClause: any = { tenantId }
    if (req.user?.role === 'HR') {
      whereClause.employee = { hrUserId: req.user.id }
    }

    try {
      const items = await prisma.screenshot.findMany({
        where: whereClause,
        include: { employee: true },
        orderBy: { capturedAt: 'desc' },
        take: 100,
      })

      // eslint-disable-next-line no-console
      console.log('[Monitoring] returning', items.length, 'screenshots for tenantId=', tenantId)
      return sendSuccess(res, items)
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error('[Monitoring] DB error:', err.message)
      return sendError(res, 'Failed to fetch screenshots', 500)
    }
  },

  async uploadScreenshot(req: AuthRequest, res: Response) {
    // Screenshot storage disabled to prevent database bloat
    return sendSuccess(res, { disabled: true }, 'Screenshot capture is disabled', 200)
  },
}

