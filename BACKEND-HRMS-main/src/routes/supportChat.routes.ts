import { Router } from 'express'
import { supportChatController } from '../controllers/supportChat.controller'
import { authenticate } from '../middleware/auth.middleware'
import { authorize } from '../middleware/rbac.middleware'
import { tenantIsolation } from '../middleware/tenant.middleware'

const router = Router()

// Public (pre-login) employee verification & guided troubleshooting
router.post('/verify', supportChatController.verifyAndStart)
router.post('/message', supportChatController.sendMessage)
router.post('/resolve', supportChatController.resolve)

// HR / Admin ticket inbox
router.get(
  '/hr/tickets',
  authenticate,
  tenantIsolation,
  authorize('ADMIN', 'HR', 'SUPER_ADMIN'),
  supportChatController.listHrTickets
)
router.patch(
  '/hr/tickets/:id',
  authenticate,
  tenantIsolation,
  authorize('ADMIN', 'HR', 'SUPER_ADMIN'),
  supportChatController.updateHrTicket
)

export default router

