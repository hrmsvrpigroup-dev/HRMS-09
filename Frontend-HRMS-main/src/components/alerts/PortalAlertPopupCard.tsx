import React from 'react'
import { PortalAlertCategory, PortalAlertPriority } from '../../api/alert.api'
import { renderLinkifiedText } from '../../utils/linkifyText'

const ACCENT_MAP: Record<PortalAlertPriority, { bar: string; badgeBg: string; badgeText: string; label: string }> = {
  URGENT: { bar: '#dc2626', badgeBg: '#fef2f2', badgeText: '#b91c1c', label: 'Emergency Alert' },
  WARNING: { bar: '#d97706', badgeBg: '#fffbeb', badgeText: '#b45309', label: 'Important Notice' },
  IMPORTANT: { bar: '#4f46e5', badgeBg: '#eef2ff', badgeText: '#4338ca', label: 'HR Announcement' },
  INFO: { bar: '#0284c7', badgeBg: '#f0f9ff', badgeText: '#0369a1', label: 'Information' },
}

const CAT_MAP: Record<PortalAlertCategory, string> = {
  HOLIDAY: 'Holiday Notice',
  IMPORTANT_NEWS: 'Important News',
  URGENT_ALERT: 'Urgent Alert',
  GENERAL: 'General Notice',
}

const KEY_PREFIX_REGEX = /^(Name|Email|Mail|Phone|Contact|Department|Team|Role|Date|Time|Venue|Subject|Important Instructions|Instructions|Note)\s*:/i

function splitIntoSections(message: string): string[][] {
  const rawLines = message.split(/\r?\n/)
  const sections: string[][] = []
  let current: string[] = []

  const flush = () => {
    if (current.length > 0) {
      sections.push(current)
      current = []
    }
  }

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim()
    const nextLine = (rawLines[i + 1] || '').trim()

    if (!line) {
      flush()
      continue
    }

    const isMajorHeading = /^(Important Instructions|Instructions|Note)\s*:/i.test(line)
    const startsNewContactTopic = current.length > 0 && !KEY_PREFIX_REGEX.test(line) && /^Name\s*:/i.test(nextLine)

    if ((isMajorHeading || startsNewContactTopic) && current.length > 0) {
      flush()
    }

    current.push(line)

    // Keep contact blocks grouped cleanly if separated by Contact: line
    if (/^Contact\s*:/i.test(line)) {
      flush()
    }
  }
  flush()

  // Fallback: if everything landed in a single long section, split near the midpoint
  if (sections.length === 1 && sections[0].length > 8) {
    const all = sections[0]
    const mid = Math.ceil(all.length / 2)
    return [all.slice(0, mid), all.slice(mid)]
  }

  return sections
}

function distributeTwoColumns(sections: string[][]): [string[][], string[][]] {
  const left: string[][] = []
  const right: string[][] = []
  let leftWeight = 0
  let rightWeight = 0

  for (const sec of sections) {
    const weight = sec.reduce((sum, l) => sum + l.length + 24, 0)
    if (leftWeight <= rightWeight) {
      left.push(sec)
      leftWeight += weight
    } else {
      right.push(sec)
      rightWeight += weight
    }
  }

  return [left, right]
}

function renderFormattedLine(line: string, key: string | number) {
  const prefixMatch = line.match(KEY_PREFIX_REGEX)
  if (prefixMatch) {
    const prefix = prefixMatch[0]
    const rest = line.slice(prefix.length).trimStart()
    return (
      <div key={key} style={{ fontSize: 13, color: '#334155', lineHeight: 1.55 }}>
        <strong style={{ color: '#0f172a', fontWeight: 700 }}>{prefix}</strong>{' '}
        <span>{renderLinkifiedText(rest)}</span>
      </div>
    )
  }

  const looksLikeSectionTitle = line.length <= 75 && !line.endsWith('.') && !line.includes('@') && !/^https?:\/\//i.test(line)
  return (
    <div
      key={key}
      style={{
        fontSize: looksLikeSectionTitle ? 13 : 13,
        fontWeight: looksLikeSectionTitle ? 800 : 400,
        color: looksLikeSectionTitle ? '#1e293b' : '#334155',
        lineHeight: 1.55,
      }}
    >
      {renderLinkifiedText(line)}
    </div>
  )
}

interface PortalAlertPopupCardProps {
  title: string
  message: string
  category: PortalAlertCategory
  priority: PortalAlertPriority
  createdByName?: string | null
  createdAt?: string
  queueBadge?: string
  confirmStep: boolean
  onRequestAck: () => void
  onCancelAck: () => void
  onConfirmAck: () => void
}

export default function PortalAlertPopupCard({
  title,
  message,
  category,
  priority,
  createdByName,
  createdAt,
  queueBadge,
  confirmStep,
  onRequestAck,
  onCancelAck,
  onConfirmAck,
}: PortalAlertPopupCardProps) {
  const style = ACCENT_MAP[priority] || ACCENT_MAP.IMPORTANT
  const lines = message.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const isLengthy = message.length > 340 || lines.length > 6

  const sections = isLengthy ? splitIntoSections(message) : []
  const [leftCols, rightCols] = isLengthy && sections.length > 1 ? distributeTwoColumns(sections) : [[], []]
  const useTwoColumns = isLengthy && rightCols.length > 0

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: 20,
        width: '100%',
        maxWidth: useTwoColumns ? 780 : 500,
        maxHeight: '100%',
        overflow: 'hidden',
        boxShadow: '0 24px 64px rgba(15, 23, 42, 0.3)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ height: 6, background: style.bar, flexShrink: 0 }} />

      {/* Fixed Header */}
      <div style={{ padding: '18px 24px 12px', borderBottom: '1px solid #f1f5f9', flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: 999,
                background: style.badgeBg,
                color: style.badgeText,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {CAT_MAP[category] || style.label}
            </span>
            {queueBadge && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 999, background: '#f1f5f9', color: '#475569' }}>
                {queueBadge}
              </span>
            )}
          </div>
          <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
            {new Date(createdAt || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
          </span>
        </div>

        <h3 style={{ margin: 0, fontSize: 18.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>
          {title}
        </h3>
      </div>

      {/* Scrollable Body */}
      <div style={{ padding: '16px 24px', overflowY: 'auto', flex: 1, minHeight: 0 }}>
        {useTwoColumns ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 12,
              alignItems: 'start',
            }}
          >
            {[leftCols, rightCols].map((colSections, colIdx) => (
              <div key={colIdx} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {colSections.map((sec, secIdx) => (
                  <div
                    key={secIdx}
                    style={{
                      padding: '11px 13px',
                      borderRadius: 12,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {sec.map((line, lineIdx) => renderFormattedLine(line, `${colIdx}-${secIdx}-${lineIdx}`))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 13.5, color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            {renderLinkifiedText(message)}
          </p>
        )}
      </div>

      {/* Fixed Footer */}
      <div style={{ padding: '12px 24px 18px', borderTop: '1px solid #f1f5f9', background: '#ffffff', flexShrink: 0 }}>
        {confirmStep ? (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#fffbeb',
              border: '1px solid #fde68a',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#92400e', lineHeight: 1.45 }}>
              ⚠️ Please read this notice carefully once again before closing. Once acknowledged, this popup will not appear again.
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={onCancelAck}
                style={{
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Read Again
              </button>
              <button
                type="button"
                onClick={onConfirmAck}
                style={{
                  padding: '7px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: style.bar,
                  color: '#ffffff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Confirm &amp; Close
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
              From: {createdByName || 'HR Team'}
            </span>
            <button
              type="button"
              onClick={onRequestAck}
              style={{
                padding: '9px 18px',
                borderRadius: 10,
                border: 'none',
                background: style.bar,
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Acknowledge &amp; Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

