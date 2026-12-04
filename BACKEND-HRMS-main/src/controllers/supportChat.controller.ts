import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth.middleware'
import { supportChatService, verifySupportChatToken } from '../services/supportChat.service'

const extractChatToken = (req: Request) => {
  const headerToken = req.header('x-chat-token')?.trim()
  if (headerToken) return headerToken
  const bodyToken = typeof req.body?.chatToken === 'string' ? req.body.chatToken.trim() : ''
  if (bodyToken) return bodyToken
  const auth = req.headers.authorization
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim()
  }
  return ''
}

export const supportChatController = {
  async verifyAndStart(req: AuthRequest, res: Response) {
    try {
      const { name, phone, email } = req.body || {}
      if (!name || !phone || !email) {
        return res.status(400).json({
          success: false,
          message: 'Name, Phone Number, and Email ID are required.',
        })
      }

      const result = await supportChatService.verifyAndStartSession({
        name: String(name),
        phone: String(phone),
        email: String(email),
        tenantId: req.tenantId,
      })

      if (!result.verified) {
        return res.status(404).json({
          success: false,
          message: result.message,
        })
      }

      return res.status(201).json({
        success: true,
        data: {
          chatSessionToken: result.chatSessionToken,
          session: result.session,
        },
      })
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Failed to verify employee details',
      })
    }
  },

  async sendMessage(req: Request, res: Response) {
    try {
      const token = extractChatToken(req)
      if (!token) {
        return res.status(401).json({ success: false, message: 'Chat session token required' })
      }
      const claims = verifySupportChatToken(token)
      const { sessionId, message, selectedValue } = req.body || {}

      if (!sessionId || sessionId !== claims.sessionId) {
        return res.status(403).json({ success: false, message: 'Invalid chat session' })
      }
      if (!message || !String(message).trim()) {
        return res.status(400).json({ success: false, message: 'Message is required' })
      }

      const result = await supportChatService.handleEmployeeMessage({
        sessionId: claims.sessionId,
        tenantId: claims.tenantId,
        message: String(message),
        selectedValue: selectedValue ? String(selectedValue) : undefined,
      })

      return res.status(200).json({
        success: true,
        data: result,
      })
    } catch (err: any) {
      const isJwt = err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError'
      return res.status(isJwt ? 401 : 500).json({
        success: false,
        message: isJwt ? 'Chat session expired. Please verify again.' : err?.message || 'Failed to process message',
      })
    }
  },

  async resolve(req: Request, res: Response) {
    try {
      const token = extractChatToken(req)
      if (!token) {
        return res.status(401).json({ success: false, message: 'Chat session token required' })
      }
      const claims = verifySupportChatToken(token)
      const { sessionId, resolved, note } = req.body || {}

      if (!sessionId || sessionId !== claims.sessionId) {
        return res.status(403).json({ success: false, message: 'Invalid chat session' })
      }

      const result = await supportChatService.resolveSession({
        sessionId: claims.sessionId,
        tenantId: claims.tenantId,
        resolved: Boolean(resolved),
        note: note ? String(note) : undefined,
      })

      return res.status(200).json({
        success: true,
        data: result,
      })
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Failed to update support session',
      })
    }
  },

  async listHrTickets(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.tenantId || req.user?.tenantId
      if (!tenantId) {
        return res.status(400).json({ success: false, message: 'Tenant context required' })
      }
      const tickets = await supportChatService.listHrTickets(tenantId)
      return res.status(200).json({ success: true, data: tickets })
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Failed to load support tickets',
      })
    }
  },

  async updateHrTicket(req: AuthRequest, res: Response) {
    try {
      const tenantId = req.tenantId || req.user?.tenantId
      if (!tenantId) {
        return res.status(400).json({ success: false, message: 'Tenant context required' })
      }
      const { id } = req.params
      const { status, note } = req.body || {}
      const updated = await supportChatService.updateHrTicketStatus(
        tenantId,
        id,
        status === 'RESOLVED' ? 'RESOLVED' : 'ESCALATED',
        note ? String(note) : undefined
      )
      return res.status(200).json({ success: true, data: updated })
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err?.message || 'Failed to update ticket',
      })
    }
  },
}

