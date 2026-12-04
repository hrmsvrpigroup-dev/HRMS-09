import api from './axios'

export interface SupportChatOption {
  id: string
  label: string
  value: string
}

export interface SupportChatMessageItem {
  id: string
  sessionId: string
  sender: 'BOT' | 'EMPLOYEE' | 'HR' | string
  text: string
  optionsJson?: SupportChatOption[] | null
  createdAt: string
}

export interface SupportChatSessionItem {
  id: string
  name: string
  phone: string
  email: string
  isVerified: boolean
  category?: string | null
  status: 'COLLECTING_INFO' | 'VERIFIED' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED'
  currentStep: string
  assignedHrName?: string | null
  assignedHrEmail?: string | null
  ticketCode?: string | null
  resolutionNote?: string | null
  createdAt: string
  updatedAt: string
  resolvedAt?: string | null
  employee?: {
    id: string
    firstName: string
    lastName: string
    employeeCode: string
    email: string
  } | null
  messages: SupportChatMessageItem[]
}

export const supportChatApi = {
  verifyAndStart: (payload: { name: string; phone: string; email: string }) =>
    api.post<{
      success: boolean
      data: { chatSessionToken: string; session: SupportChatSessionItem }
      message?: string
    }>('/support-chat/verify', payload),

  sendMessage: (
    chatToken: string,
    payload: { sessionId: string; message: string; selectedValue?: string }
  ) =>
    api.post<{
      success: boolean
      data: { status: string; category?: string; botMessage: SupportChatMessageItem }
    }>(
      '/support-chat/message',
      { ...payload, chatToken },
      { headers: { 'x-chat-token': chatToken } }
    ),

  resolve: (
    chatToken: string,
    payload: { sessionId: string; resolved: boolean; note?: string }
  ) =>
    api.post<{
      success: boolean
      data: {
        status: string
        ticketCode?: string
        assignedContact?: { hrName: string; hrEmail: string; label: string }
        botMessage: SupportChatMessageItem
      }
    }>(
      '/support-chat/resolve',
      { ...payload, chatToken },
      { headers: { 'x-chat-token': chatToken } }
    ),

  listHrTickets: () =>
    api.get<{ success: boolean; data: SupportChatSessionItem[] }>('/support-chat/hr/tickets'),

  updateHrTicket: (id: string, payload: { status: 'RESOLVED' | 'ESCALATED'; note?: string }) =>
    api.patch<{ success: boolean; data: SupportChatSessionItem }>(
      `/support-chat/hr/tickets/${id}`,
      payload
    ),
}

