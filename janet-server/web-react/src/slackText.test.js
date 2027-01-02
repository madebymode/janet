import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import SlackText from './components/SlackText.js'

const render = text => renderToStaticMarkup(createElement(SlackText, { text }))

test('Slack announcement keeps paragraphs, bullets and labeled links', () => {
  const html = render(`<!channel> I may be OOO today

please upgrade one of

• <https://support.apple.com/en-us/150143|macOS Golden Gate 27.3>
• <https://support.apple.com/en-us/150144|macOS Tahoe 26.7.4>
• <https://support.apple.com/en-us/150145|macOS Sequoia 15.8.4>
as soon as you are able, ty`)
  assert.match(html, /<strong>@channel<\/strong> I may be OOO today\n\nplease upgrade one of\n\n/)
  assert.equal(html.match(/• <a href=/g).length, 3)
  assert.match(html, /150144"[^>]*>macOS Tahoe 26\.7\.4<\/a>/)
  assert.ok(!html.includes('|'))
})

test('Slack references and escaped characters render as text, only web links become anchors', () => {
  const html = render('<!here> <#C123|design> <@U123|sam> &lt;img&gt; <javascript:alert(1)|bad> <https://example.org/?a=1&amp;b=2>')
  assert.ok(html.includes('@here</strong> #design @sam &lt;img&gt;'))
  assert.equal(html.match(/<a /g).length, 1)
  assert.ok(html.includes('href="https://example.org/?a=1&amp;b=2"'))
})
