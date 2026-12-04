import React, { useEffect, useRef, useState } from 'react'
import {
  Bot,
  CheckCircle2,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react'
import {
  supportChatApi,
  SupportChatMessageItem,
  SupportChatOption,
} from '../../api/supportChat.api'
import { renderLinkifiedText } from '../../utils/linkifyText'

interface EmployeeSupportChatbotProps {
  initialName?: string
  initialEmail?: string
  initialPhone?: string
  buttonPosition?: 'bottom-right' | 'bottom-left'
  drawerPosition?: 'bottom-right' | 'bottom-left'
}

export default function EmployeeSupportChatbot({
  initialName = '',
  initialEmail = '',
  initialPhone = '',
  buttonPosition = 'bottom-right',
  drawerPosition = 'bottom-right',
}: EmployeeSupportChatbotProps) {
  const isButtonLeft = buttonPosition === 'bottom-left'
  const isDrawerLeft = drawerPosition === 'bottom-left'
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(initialName)
  const [phone, setPhone] = useState(initialPhone)
  const [email, setEmail] = useState(initialEmail)
  const [verifying, setVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState('')

  const [chatToken, setChatToken] = useState('')
  const [sessionId, setSessionId] = useState('')
  const [status, setStatus] = useState<string>('COLLECTING_INFO')
  const [messages, setMessages] = useState<SupportChatMessageItem[]>([])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)

  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (initialName && !name) setName(initialName)
    if (initialEmail && !email) setEmail(initialEmail)
    if (initialPhone && !phone) setPhone(initialPhone)
  }, [initialName, initialEmail, initialPhone])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open, sending])

  const handleReset = () => {
    setChatToken('')
    setSessionId('')
    setStatus('COLLECTING_INFO')
    setMessages([])
    setVerifyError('')
    setInputText('')
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setVerifyError('')
    if (!name.trim() || !phone.trim() || !email.trim()) {
      setVerifyError('Please fill in Name, Phone Number, and Email ID.')
      return
    }
    setVerifying(true)
    try {
      const res = await supportChatApi.verifyAndStart({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
      })
      const data = res.data?.data
      if (data?.chatSessionToken && data?.session) {
        setChatToken(data.chatSessionToken)
        setSessionId(data.session.id)
        setStatus(data.session.status)
        setMessages(data.session.messages || [])
      }
    } catch (err: any) {
      setVerifyError(
        err?.response?.data?.message ||
          'Verification failed. Please check your registered Email ID and Phone Number.'
      )
    } finally {
      setVerifying(false)
    }
  }

  const sendReply = async (text: string, selectedValue?: string) => {
    const clean = text.trim()
    if (!clean || !chatToken || !sessionId || sending) return

    const optimisticMsg: SupportChatMessageItem = {
      id: `local-${Date.now()}`,
      sessionId,
      sender: 'EMPLOYEE',
      text: clean,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticMsg])
    setInputText('')
    setSending(true)

    try {
      const res = await supportChatApi.sendMessage(chatToken, {
        sessionId,
        message: clean,
        selectedValue,
      })
      const data = res.data?.data
      if (data?.botMessage) {
        setMessages((prev) => [...prev, data.botMessage])
        setStatus(data.status || status)
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sessionId,
          sender: 'BOT',
          text:
            err?.response?.data?.message ||
            'Sorry, I could not reach the server. Please try again in a moment.',
          createdAt: new Date().toISOString(),
        },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleOptionClick = (opt: SupportChatOption) => {
    sendReply(opt.label, opt.value)
  }

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Employee Support Chatbot"
          style={{
            position: 'fixed',
            ...(isButtonLeft ? { left: 18 } : { right: 22 }),
            bottom: 18,
            zIndex: 1200,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            padding: '11px 18px',
            borderRadius: 999,
            border: 'none',
            background: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: 13.5,
            cursor: 'pointer',
            boxShadow: '0 10px 28px rgba(234, 88, 12, 0.36)',
          }}
        >
          <MessageCircle size={18} />
          <span>HR Help &amp; Support</span>
        </button>
      )}

      {/* Chatbot Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="Employee Support Chatbot"
          style={{
            position: 'fixed',
            ...(isDrawerLeft ? { left: 16 } : { right: 20 }),
            bottom: 16,
            zIndex: 1250,
            width: 'min(335px, calc(100vw - 24px))',
            height: 'min(450px, calc(100vh - 32px))',
            borderRadius: 18,
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            boxShadow: '0 24px 64px rgba(15, 23, 42, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '13px 16px',
              background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
              color: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bot size={18} color="#fff" />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2 }}>
                  VR PI Employee Helpdesk
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  {chatToken ? (
                    <>
                      <ShieldCheck size={12} color="#4ade80" /> Verified · Mon–Fri 10 AM–6 PM
                    </>
                  ) : (
                    'Verify details to get instant help'
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {chatToken && (
                <button
                  type="button"
                  onClick={handleReset}
                  title="Start New Chat"
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#1e293b',
                    color: '#cbd5e1',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chatbot"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  border: '1px solid #334155',
                  background: '#1e293b',
                  color: '#cbd5e1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Body: Step 1 Verification Form OR Chat Conversation */}
          {!chatToken ? (
            <form
              onSubmit={handleVerify}
              style={{
                flex: 1,
                padding: 18,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                background: '#f8fafc',
              }}
            >
              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: 12,
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  fontSize: 12.5,
                  color: '#334155',
                  lineHeight: 1.5,
                }}
              >
                Welcome! Before we troubleshoot your issue or connect you to HR, please verify your
                employee details:
              </div>

              {verifyError && (
                <div
                  style={{
                    padding: '9px 11px',
                    borderRadius: 10,
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {verifyError}
                </div>
              )}

              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                Full Name *
                <input
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '9px 11px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: 13,
                    color: '#0f172a',
                  }}
                />
              </label>

              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                Phone Number *
                <input
                  type="tel"
                  required
                  placeholder="10-digit registered mobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '9px 11px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: 13,
                    color: '#0f172a',
                  }}
                />
              </label>

              <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
                Email ID *
                <input
                  type="email"
                  required
                  placeholder="Enter your registered email ID"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '9px 11px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: 13,
                    color: '#0f172a',
                  }}
                />
              </label>

              <button
                type="submit"
                disabled={verifying}
                style={{
                  marginTop: 4,
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: verifying ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                }}
              >
                {verifying ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} /> Verify &amp; Start Chat
                  </>
                )}
              </button>
            </form>
          ) : (
            <>
              {/* Messages List */}
              <div
                style={{
                  flex: 1,
                  padding: 14,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  background: '#f8fafc',
                }}
              >
                {messages.map((m, idx) => {
                  const isUser = m.sender === 'EMPLOYEE'
                  const isLatestBot = !isUser && idx === messages.length - 1
                  const opts = Array.isArray(m.optionsJson) ? m.optionsJson : []

                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isUser ? 'flex-end' : 'flex-start',
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          maxWidth: '88%',
                          padding: '10px 13px',
                          borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                          background: isUser ? '#ea580c' : '#ffffff',
                          color: isUser ? '#ffffff' : '#1e293b',
                          border: isUser ? 'none' : '1px solid #e2e8f0',
                          fontSize: 12.8,
                          lineHeight: 1.55,
                          whiteSpace: 'pre-line',
                          boxShadow: '0 1px 3px rgba(15,23,42,0.05)',
                        }}
                      >
                        {isUser ? m.text : renderLinkifiedText(m.text)}
                      </div>

                      {isLatestBot && opts.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: '94%' }}>
                          {opts.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={sending}
                              onClick={() => handleOptionClick(opt)}
                              style={{
                                padding: '6px 11px',
                                borderRadius: 999,
                                border: '1px solid #fed7aa',
                                background: '#fff7ed',
                                color: '#c2410c',
                                fontSize: 11.5,
                                fontWeight: 700,
                                cursor: sending ? 'not-allowed' : 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}

                {sending && (
                  <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Loader2 size={13} className="animate-spin" /> Checking...
                  </div>
                )}

                {status === 'RESOLVED' && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      alignSelf: 'center',
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#dcfce7',
                      color: '#15803d',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    <CheckCircle2 size={12} /> Marked Resolved
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  sendReply(inputText)
                }}
                style={{
                  padding: '10px 12px',
                  borderTop: '1px solid #e2e8f0',
                  background: '#ffffff',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <input
                  type="text"
                  placeholder="Describe your problem or ask a question..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={sending}
                  style={{
                    flex: 1,
                    padding: '8px 11px',
                    borderRadius: 9,
                    border: '1px solid #cbd5e1',
                    fontSize: 12.8,
                    color: '#0f172a',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9,
                    border: 'none',
                    background: sending || !inputText.trim() ? '#cbd5e1' : '#ea580c',
                    color: '#ffffff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: sending || !inputText.trim() ? 'not-allowed' : 'pointer',
                  }}
                  aria-label="Send message"
                >
                  <Send size={15} />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  )
}

