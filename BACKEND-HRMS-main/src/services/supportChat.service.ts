import jwt from 'jsonwebtoken'
import { SupportChatStatus } from '@prisma/client'
import { prisma, withDbRetry } from '../config/database'

export type SupportCategoryKey =
  | 'HRMS_LOGIN'
  | 'ATTENDANCE_SALARY'
  | 'TRAINING_SCHEDULE'
  | 'TRAINING_GENERAL'
  | 'PROJECT'
  | 'LAPTOP_LEAVE_WFH'

export interface HrRoutingContact {
  key: SupportCategoryKey
  label: string
  hrName: string
  hrEmail: string
  channel: string
}

export const HR_ROUTING_MATRIX: Record<SupportCategoryKey, HrRoutingContact> = {
  HRMS_LOGIN: {
    key: 'HRMS_LOGIN',
    label: 'HRMS & Login Credentials Issues',
    hrName: 'A. Priyanka',
    hrEmail: 'priyankahr@vrpitechsolutions.com',
    channel: 'Outlook or Microsoft Teams',
  },
  ATTENDANCE_SALARY: {
    key: 'ATTENDANCE_SALARY',
    label: 'Attendance & Salary-Related Issues',
    hrName: 'B. Swapna',
    hrEmail: 'swapna.hr@vrpitechsolutions.com',
    channel: 'Outlook or Microsoft Teams',
  },
  TRAINING_SCHEDULE: {
    key: 'TRAINING_SCHEDULE',
    label: 'Training Schedule Issues',
    hrName: 'Bhanu Prakash',
    hrEmail: 'bhanu.hr@vrpitechsolutions.com',
    channel: 'Outlook or Microsoft Teams',
  },
  TRAINING_GENERAL: {
    key: 'TRAINING_GENERAL',
    label: 'Training-Related Issues',
    hrName: 'Sarangi Kiran Kumar',
    hrEmail: 'kiran.hr@vrpitechsolutions.com',
    channel: 'Outlook or Microsoft Teams',
  },
  PROJECT: {
    key: 'PROJECT',
    label: 'Project-Related Issues',
    hrName: 'Shiva Prasad',
    hrEmail: 'shiva.kanapuram@vrpitechsolutions.com',
    channel: 'Outlook or Microsoft Teams',
  },
  LAPTOP_LEAVE_WFH: {
    key: 'LAPTOP_LEAVE_WFH',
    label: 'Laptop, Leave, WFH & Other External Issues',
    hrName: 'Vamshi Krishna',
    hrEmail: 'vamshikrishna@vrpigroup.co.in',
    channel: 'Outlook or Microsoft Teams',
  },
}

export interface ChatQuickOption {
  id: string
  label: string
  value: string
}

const CATEGORY_OPTIONS: ChatQuickOption[] = [
  { id: 'HRMS_LOGIN', label: 'HRMS & Login Credentials', value: 'HRMS_LOGIN' },
  { id: 'ATTENDANCE_SALARY', label: 'Attendance & Salary', value: 'ATTENDANCE_SALARY' },
  { id: 'TRAINING_SCHEDULE', label: 'Training Schedule', value: 'TRAINING_SCHEDULE' },
  { id: 'TRAINING_GENERAL', label: 'Training-Related Issues', value: 'TRAINING_GENERAL' },
  { id: 'PROJECT', label: 'Project-Related Issues', value: 'PROJECT' },
  { id: 'LAPTOP_LEAVE_WFH', label: 'Laptop / Leave / WFH / Other', value: 'LAPTOP_LEAVE_WFH' },
]

const RESOLUTION_OPTIONS: ChatQuickOption[] = [
  { id: 'RESOLVED_YES', label: 'Yes, Problem Resolved', value: '__RESOLVED_YES__' },
  { id: 'RESOLVED_NO', label: 'No, Connect to HR Contact', value: '__RESOLVED_NO__' },
]

const normalizePhoneDigits = (phone: string) => {
  const digits = phone.replace(/\D/g, '')
  return digits.length > 10 ? digits.slice(-10) : digits
}

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not configured')
  return secret
}

export const verifySupportChatToken = (token: string) => {
  return jwt.verify(token, getJwtSecret()) as {
    sessionId: string
    tenantId: string
    employeeId?: string | null
    purpose: 'support-chat'
  }
}

const detectCategoryFromText = (input: string): SupportCategoryKey | null => {
  const upper = input.trim().toUpperCase()
  if (upper in HR_ROUTING_MATRIX) {
    return upper as SupportCategoryKey
  }
  const lower = input.toLowerCase()
  if (/password|login|credential|otp|sign in|locked|2fa|account/.test(lower)) return 'HRMS_LOGIN'
  if (/attendance|selfie|punch|check-in|gps|salary|payslip|payroll|bank|pf|esi/.test(lower)) return 'ATTENDANCE_SALARY'
  if (/schedule|batch|timing|session time|calendar/.test(lower)) return 'TRAINING_SCHEDULE'
  if (/training|trainer|course|module|assessment/.test(lower)) return 'TRAINING_GENERAL'
  if (/project|client|task|mentor|deployment|repo/.test(lower)) return 'PROJECT'
  if (/laptop|device|system|leave|wfh|work from home|sick|holiday|external/.test(lower)) return 'LAPTOP_LEAVE_WFH'
  return null
}

const getFollowUpPrompt = (category: SupportCategoryKey): { text: string; options: ChatQuickOption[]; nextStep: string } => {
  switch (category) {
    case 'HRMS_LOGIN':
      return {
        text: 'Got it — HRMS & Login Credentials. What exact issue are you facing right now?',
        options: [
          { id: 'LOGIN_FORGOT', label: 'Forgot / Wrong Password', value: 'Forgot or wrong password' },
          { id: 'LOGIN_INACTIVE', label: 'Account Inactive / Access Denied', value: 'Account inactive or access denied' },
          { id: 'LOGIN_SLOW', label: 'Login Loading / Timeout / Error', value: 'Login loading or server error' },
        ],
        nextStep: 'DIAGNOSE_HRMS_LOGIN',
      }
    case 'ATTENDANCE_SALARY':
      return {
        text: 'Understood — Attendance & Salary. Which issue describes your problem best?',
        options: [
          { id: 'ATT_CHECKIN', label: 'Selfie / GPS Check-in Issue', value: 'Selfie or GPS attendance issue' },
          { id: 'ATT_CORRECTION', label: 'Missed Punch / Timing Mismatch', value: 'Missed punch or timing mismatch' },
          { id: 'SAL_PAYSLIP', label: 'Payslip / Salary / Bank Details', value: 'Payslip or salary discrepancy' },
        ],
        nextStep: 'DIAGNOSE_ATTENDANCE_SALARY',
      }
    case 'TRAINING_SCHEDULE':
      return {
        text: 'Got it — Training Schedule Issues. Please pick what you need help with or type your question:',
        options: [
          { id: 'TR_TIME', label: 'Batch / Session Timing Confusion', value: 'Batch or session timing confusion' },
          { id: 'TR_RESCHEDULE', label: 'Need Schedule Change / Missed Session', value: 'Need schedule change or missed session' },
        ],
        nextStep: 'DIAGNOSE_TRAINING_SCHEDULE',
      }
    case 'TRAINING_GENERAL':
      return {
        text: 'Understood — Training-Related Issues. What are you facing?',
        options: [
          { id: 'TG_MATERIAL', label: 'Course Material / Assessment Access', value: 'Course material or assessment access' },
          { id: 'TG_MENTOR', label: 'Training Topic / Trainer Support', value: 'Training topic or trainer support' },
        ],
        nextStep: 'DIAGNOSE_TRAINING_GENERAL',
      }
    case 'PROJECT':
      return {
        text: 'Got it — Project-Related Issues. Please select or type your issue:',
        options: [
          { id: 'PRJ_ASSIGN', label: 'Project Allocation / Access', value: 'Project allocation or access issue' },
          { id: 'PRJ_BLOCKER', label: 'Task / Technical Blocker', value: 'Task or technical blocker' },
        ],
        nextStep: 'DIAGNOSE_PROJECT',
      }
    case 'LAPTOP_LEAVE_WFH':
      return {
        text: 'Understood — Laptop, Leave, WFH & External Issues. Which one applies?',
        options: [
          { id: 'LL_LAPTOP', label: 'Laptop / Hardware / Software Issue', value: 'Laptop hardware or software issue' },
          { id: 'LL_LEAVE', label: 'Leave / Work-from-Home Request', value: 'Leave or Work-from-Home request' },
          { id: 'LL_OTHER', label: 'Other External / Admin Issue', value: 'Other external or admin issue' },
        ],
        nextStep: 'DIAGNOSE_LAPTOP_LEAVE_WFH',
      }
  }
}

const buildDiagnosticResolution = async (
  category: SupportCategoryKey,
  userMessage: string,
  employeeId?: string | null
): Promise<string> => {
  const lower = userMessage.toLowerCase()

  if (category === 'HRMS_LOGIN') {
    let accountCheck = ''
    if (employeeId) {
      const emp = await withDbRetry(() =>
        prisma.employee.findUnique({
          where: { id: employeeId },
          select: {
            status: true,
            user: { select: { isActive: true, email: true } },
          },
        })
      )
      if (emp) {
        if (emp.status !== 'ACTIVE' || !emp.user?.isActive) {
          accountCheck =
            '\n\nAccount Check: Your HRMS login is currently marked inactive or pending activation. Self-service password reset will not unlock an inactive account — please escalate below so A. Priyanka can activate it.'
        } else {
          accountCheck = `\n\nAccount Check: Your account (${emp.user.email}) is ACTIVE in HRMS.`
        }
      }
    }

    if (/forgot|wrong|password|reset/.test(lower)) {
      return (
        'Steps to resolve Login / Password issues:\n' +
        '1. Click "Forgot Password" on the Sign In screen and enter your official email.\n' +
        '2. Check your Outlook Inbox & Junk/Spam folder for the reset email.\n' +
        '3. Make sure Caps Lock is off and there are no trailing spaces.' +
        accountCheck
      )
    }

    if (/loading|slow|timeout|error|503|502/.test(lower)) {
      return (
        'Steps to resolve Login Loading / Error issues:\n' +
        '1. Wait 10–15 seconds if the server is waking up and click Log In once.\n' +
        '2. Hard-refresh the page (Ctrl + Shift + R) or try Incognito mode.\n' +
        '3. Ensure your internet connection is stable.' +
        accountCheck
      )
    }

    return (
      'Steps to resolve HRMS Access issues:\n' +
      '1. Confirm you are signing in with your registered official email.\n' +
      '2. Try "Forgot Password" if credentials fail.' +
      accountCheck
    )
  }

  if (category === 'ATTENDANCE_SALARY') {
    if (/gps|selfie|location|check-in|punch/.test(lower)) {
      return (
        'Steps to resolve Attendance / Selfie / GPS issues:\n' +
        '1. Allow Camera and Location permissions in your browser (click the lock/tune icon next to the URL).\n' +
        '2. Ensure GPS/Location Services are turned ON on your device and you are in bright lighting for selfie verification.\n' +
        '3. If your punch failed or timed out, capture a screenshot and escalate to B. Swapna via Outlook/Teams.'
      )
    }
    return (
      'Steps for Attendance & Salary queries:\n' +
      '1. Check Employee Portal → Attendance / Salary to confirm whether your latest cycle or punch is already reflected.\n' +
      '2. For missing punches, LOP discrepancies, or payslip corrections, escalate below to B. Swapna via Outlook or Microsoft Teams.'
    )
  }

  if (category === 'TRAINING_SCHEDULE') {
    return (
      'Training Schedule guidance:\n' +
      '1. Check Employee Portal → Training & Outlook Calendar for your latest assigned batch and timing.\n' +
      '2. If your batch timing is missing or needs rescheduling, escalate below to contact Bhanu Prakash via Outlook or Microsoft Teams.'
    )
  }

  if (category === 'TRAINING_GENERAL') {
    return (
      'Training Support guidance:\n' +
      '1. Verify your enrolled sessions under Employee Portal → Training.\n' +
      '2. For course materials, assessment issues, or trainer support, escalate below to contact Sarangi Kiran Kumar via Outlook or Microsoft Teams.'
    )
  }

  if (category === 'PROJECT') {
    return (
      'Project Support guidance:\n' +
      '1. Check Employee Portal → Tasks & your Outlook messages for current project assignment details.\n' +
      '2. For project access, repo permissions, or blockers, escalate below to contact Shiva Prasad via Outlook or Microsoft Teams.'
    )
  }

  // LAPTOP_LEAVE_WFH
  if (/leave|wfh|work from home|sick/.test(lower)) {
    return (
      'Leave & Work-from-Home guidance:\n' +
      '1. Submit your Leave / WFH request directly in Employee Portal → Leaves so it enters the approval queue.\n' +
      '2. For urgent approvals or special WFH requests, escalate below to contact Vamshi Krishna via Outlook or Microsoft Teams.'
    )
  }

  return (
    'Laptop & External Support guidance:\n' +
    '1. Restart your laptop and note any error message or asset ID.\n' +
    '2. For hardware/software, Leave/WFH, or other external issues, escalate below to contact Vamshi Krishna via Outlook or Microsoft Teams.'
  )
}

const buildEscalationMessage = (contact: HrRoutingContact, ticketCode: string) => {
  return (
    `Ticket Created: #${ticketCode}\n` +
    `Issue Category: ${contact.label}\n` +
    `Assigned HR Contact: ${contact.hrName}\n` +
    `Outlook Email: ${contact.hrEmail}\n` +
    `Contact Channel: ${contact.channel}\n\n` +
    `Important Instructions:\n` +
    `• Your issue will be resolved only if you contact ${contact.hrName} via Outlook (${contact.hrEmail}) or Microsoft Teams.\n` +
    `• Effective immediately, personal mobile numbers and WhatsApp are NOT monitored for work issues.\n` +
    `• HR Working Hours: Monday to Friday, 10:00 AM to 6:00 PM.\n` +
    `• Please check your Outlook emails and the HRMS portal every hour for updates.`
  )
}

export const supportChatService = {
  async verifyAndStartSession(input: {
    name: string
    phone: string
    email: string
    tenantId?: string
  }) {
    const cleanName = input.name.trim()
    const cleanEmail = input.email.trim().toLowerCase()
    const cleanPhone = normalizePhoneDigits(input.phone)

    if (!cleanName || !cleanEmail || cleanPhone.length < 10) {
      return {
        verified: false,
        message: 'Please enter a valid Full Name, 10-digit Phone Number, and Email ID.',
      }
    }

    const employee = await withDbRetry(() =>
      prisma.employee.findFirst({
        where: {
          ...(input.tenantId ? { tenantId: input.tenantId } : {}),
          OR: [
            { email: { equals: cleanEmail, mode: 'insensitive' } },
            { personalEmail: { equals: cleanEmail, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          tenantId: true,
          firstName: true,
          lastName: true,
          email: true,
          personalEmail: true,
          phone: true,
          employeeCode: true,
        },
      })
    )

    if (!employee) {
      return {
        verified: false,
        message:
          'We could not find an employee record with that Email ID. Please check for typos and try again.',
      }
    }

    if (employee.phone) {
      const storedPhone = normalizePhoneDigits(employee.phone)
      if (storedPhone && storedPhone !== cleanPhone) {
        return {
          verified: false,
          message:
            'The Phone Number does not match our HRMS employee record for this Email ID. Please verify and try again.',
        }
      }
    }

    const greetingText = `Hi ${employee.firstName}! Your employee profile (${employee.employeeCode}) is verified.\n\nPlease select the issue category below or describe your problem:`

    const session = await withDbRetry(() =>
      prisma.supportChatSession.create({
        data: {
          tenantId: employee.tenantId,
          employeeId: employee.id,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          isVerified: true,
          status: SupportChatStatus.VERIFIED,
          currentStep: 'ASK_CATEGORY',
          messages: {
            create: {
              sender: 'BOT',
              text: greetingText,
              optionsJson: CATEGORY_OPTIONS as any,
            },
          },
        },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
        },
      })
    )

    const chatSessionToken = jwt.sign(
      {
        sessionId: session.id,
        tenantId: session.tenantId,
        employeeId: session.employeeId,
        purpose: 'support-chat',
      },
      getJwtSecret(),
      { expiresIn: '2h' }
    )

    return {
      verified: true,
      chatSessionToken,
      session,
    }
  },

  async handleEmployeeMessage(input: {
    sessionId: string
    tenantId: string
    message: string
    selectedValue?: string
  }) {
    const session = await withDbRetry(() =>
      prisma.supportChatSession.findFirst({
        where: { id: input.sessionId, tenantId: input.tenantId },
      })
    )

    if (!session) {
      throw new Error('Support chat session not found')
    }

    const userText = input.message.trim()
    if (!userText) {
      throw new Error('Message cannot be empty')
    }

    await withDbRetry(() =>
      prisma.supportChatMessage.create({
        data: {
          sessionId: session.id,
          sender: 'EMPLOYEE',
          text: userText,
        },
      })
    )

    const actionValue = (input.selectedValue || userText).trim()

    if (actionValue === '__RESOLVED_YES__') {
      return this.resolveSession({
        sessionId: session.id,
        tenantId: session.tenantId,
        resolved: true,
      })
    }

    if (actionValue === '__RESOLVED_NO__') {
      return this.resolveSession({
        sessionId: session.id,
        tenantId: session.tenantId,
        resolved: false,
      })
    }

    const detectedCategory = detectCategoryFromText(actionValue)

    // Step 1: Choosing / changing problem category
    if (
      session.currentStep === 'ASK_CATEGORY' ||
      (detectedCategory && actionValue.toUpperCase() in HR_ROUTING_MATRIX)
    ) {
      const category = detectedCategory || 'LAPTOP_LEAVE_WFH'
      const followUp = getFollowUpPrompt(category)

      await withDbRetry(() =>
        prisma.supportChatSession.update({
          where: { id: session.id },
          data: {
            category,
            status: SupportChatStatus.IN_PROGRESS,
            currentStep: followUp.nextStep,
          },
        })
      )

      const botMsg = await withDbRetry(() =>
        prisma.supportChatMessage.create({
          data: {
            sessionId: session.id,
            sender: 'BOT',
            text: followUp.text,
            optionsJson: followUp.options as any,
          },
        })
      )

      return { status: SupportChatStatus.IN_PROGRESS, category, botMessage: botMsg }
    }

    // Step 2: Diagnostic guidance + ask if resolved
    const activeCategory =
      (session.category as SupportCategoryKey | null) || detectedCategory || 'LAPTOP_LEAVE_WFH'
    const resolutionGuide = await buildDiagnosticResolution(
      activeCategory,
      userText,
      session.employeeId
    )
    const botReplyText = `${resolutionGuide}\n\nDid this resolve your problem?`

    await withDbRetry(() =>
      prisma.supportChatSession.update({
        where: { id: session.id },
        data: {
          category: activeCategory,
          status: SupportChatStatus.IN_PROGRESS,
          currentStep: 'CONFIRM_RESOLUTION',
        },
      })
    )

    const botMsg = await withDbRetry(() =>
      prisma.supportChatMessage.create({
        data: {
          sessionId: session.id,
          sender: 'BOT',
          text: botReplyText,
          optionsJson: RESOLUTION_OPTIONS as any,
        },
      })
    )

    return { status: SupportChatStatus.IN_PROGRESS, category: activeCategory, botMessage: botMsg }
  },

  async resolveSession(input: {
    sessionId: string
    tenantId: string
    resolved: boolean
    note?: string
  }) {
    const session = await withDbRetry(() =>
      prisma.supportChatSession.findFirst({
        where: { id: input.sessionId, tenantId: input.tenantId },
      })
    )

    if (!session) {
      throw new Error('Support chat session not found')
    }

    if (input.resolved) {
      await withDbRetry(() =>
        prisma.supportChatSession.update({
          where: { id: session.id },
          data: {
            status: SupportChatStatus.RESOLVED,
            currentStep: 'DONE',
            resolutionNote: input.note || 'Resolved via self-service chatbot',
            resolvedAt: new Date(),
          },
        })
      )

      const botMsg = await withDbRetry(() =>
        prisma.supportChatMessage.create({
          data: {
            sessionId: session.id,
            sender: 'BOT',
            text: 'Glad we could resolve your issue! Remember to check your Outlook and HRMS portal every hour for updates. Have a great day!',
            optionsJson: [{ id: 'NEW_ISSUE', label: 'Ask Another Question', value: 'HRMS_LOGIN' }] as any,
          },
        })
      )

      return { status: SupportChatStatus.RESOLVED, botMessage: botMsg }
    }

    const categoryKey = (session.category as SupportCategoryKey | null) || 'LAPTOP_LEAVE_WFH'
    const contact = HR_ROUTING_MATRIX[categoryKey] || HR_ROUTING_MATRIX.LAPTOP_LEAVE_WFH
    const ticketCode = session.ticketCode || `SUP-${Math.floor(1000 + Math.random() * 9000)}`

    await withDbRetry(() =>
      prisma.supportChatSession.update({
        where: { id: session.id },
        data: {
          status: SupportChatStatus.ESCALATED,
          currentStep: 'ESCALATED',
          assignedHrName: contact.hrName,
          assignedHrEmail: contact.hrEmail,
          ticketCode,
        },
      })
    )

    const botMsg = await withDbRetry(() =>
      prisma.supportChatMessage.create({
        data: {
          sessionId: session.id,
          sender: 'BOT',
          text: buildEscalationMessage(contact, ticketCode),
          optionsJson: [{ id: 'RESOLVED_YES', label: 'Got It, Mark Resolved', value: '__RESOLVED_YES__' }] as any,
        },
      })
    )

    return {
      status: SupportChatStatus.ESCALATED,
      ticketCode,
      assignedContact: contact,
      botMessage: botMsg,
    }
  },

  async listHrTickets(tenantId: string) {
    return withDbRetry(() =>
      prisma.supportChatSession.findMany({
        where: { tenantId },
        orderBy: { updatedAt: 'desc' },
        take: 100,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeCode: true,
              email: true,
            },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      })
    )
  },

  async updateHrTicketStatus(tenantId: string, sessionId: string, status: 'RESOLVED' | 'ESCALATED', note?: string) {
    const existing = await withDbRetry(() =>
      prisma.supportChatSession.findFirst({
        where: { id: sessionId, tenantId },
      })
    )
    if (!existing) throw new Error('Ticket not found')

    return withDbRetry(() =>
      prisma.supportChatSession.update({
        where: { id: sessionId },
        data: {
          status: status === 'RESOLVED' ? SupportChatStatus.RESOLVED : SupportChatStatus.ESCALATED,
          resolutionNote: note ?? existing.resolutionNote,
          resolvedAt: status === 'RESOLVED' ? new Date() : null,
        },
      })
    )
  },
}

