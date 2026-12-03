import React from 'react'

const LINK_OR_EMAIL_REGEX = /((?:https?:\/\/|www\.)[^\s<>()]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi

/**
 * Renders plain text with clickable URLs (http/https/www) and email addresses (mailto:).
 */
export function renderLinkifiedText(text: string): React.ReactNode {
  if (!text) return null

  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  const regex = new RegExp(LINK_OR_EMAIL_REGEX.source, 'gi')
  while ((match = regex.exec(text)) !== null) {
    const start = match.index
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start))
    }

    let raw = match[0]
    let trailing = ''

    // Strip common trailing punctuation so sentences ending in a URL/email stay clean
    while (raw.length > 0 && /[.,!?;:)]$/.test(raw)) {
      trailing = raw.slice(-1) + trailing
      raw = raw.slice(0, -1)
    }

    const isEmail = raw.includes('@') && !/^https?:\/\//i.test(raw) && !/^www\./i.test(raw)
    const href = isEmail
      ? `mailto:${raw}`
      : /^https?:\/\//i.test(raw)
        ? raw
        : `https://${raw}`

    parts.push(
      <a
        key={`${start}-${raw}`}
        href={href}
        target={isEmail ? undefined : '_blank'}
        rel={isEmail ? undefined : 'noopener noreferrer'}
        onClick={(e) => e.stopPropagation()}
        style={{
          color: '#2563eb',
          textDecoration: 'underline',
          fontWeight: 600,
          wordBreak: 'break-word',
        }}
      >
        {raw}
      </a>
    )

    if (trailing) {
      parts.push(trailing)
    }

    lastIndex = start + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts
}

