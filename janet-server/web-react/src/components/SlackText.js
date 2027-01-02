import { createElement as h } from 'react'

// Slack escapes these three characters in regular text and link labels.
function decode(text) {
  return text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
}

function renderToken(token, index) {
  if (index % 2 === 0) return decode(token)
  const [target, ...parts] = token.slice(1, -1).split('|')
  const label = decode(parts.join('|'))
  if (/^https?:\/\/[^\s]+$/i.test(target)) {
    const href = decode(target)
    if (URL.canParse(href)) {
      return h('a', { key: index, href, target: '_blank', rel: 'noopener noreferrer' }, label || href)
    }
  }
  if (/^!(channel|here|everyone)$/.test(target)) {
    return h('strong', { key: index }, '@' + target.slice(1))
  }
  if (/^#[A-Z0-9]+$/.test(target)) return label ? '#' + label.replace(/^#/, '') : target
  if (/^@[A-Z0-9]+$/.test(target)) return label ? '@' + label.replace(/^@/, '') : target
  return decode(token)
}

export default function SlackText({ text }) {
  return h('span', { className: 'slack-text' }, text.split(/(<[^<>\r\n]+>)/).map(renderToken))
}
