import test from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.js'
import { contactTexts } from '../src/contact.js'

const SITE = 'https://morta.me'
const setup = (options = {}) => {
    const sent = []
    const env = {
        CONTACT_TO: 'owner@example.com',
        CONTACT_LIMIT: { limit: async () => ({ success: !options.limited }) },
        EMAIL: { send: async (mail) => { if (options.fail) throw Object.assign(new Error('owner@example.com refused'), { code: 'E_TEST' }); sent.push(mail) } },
        ASSETS: { fetch: async () => new Response('page') },
    }
    const post = async (fields, headers = {}) => {
        const encoded = new URLSearchParams(fields).toString()
        const response = await worker.fetch(new Request(`${SITE}/api/contact`, {
            method: 'POST', body: encoded,
            headers: { Origin: SITE, 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': String(encoded.length), ...headers },
        }), env)
        return { status: response.status, body: await response.text() }
    }
    return { sent, env, post }
}

test('a message reaches the owner, and an answer goes to the visitor', async () => {
    const { sent, post } = setup()
    const { status, body } = await post({ message: 'Hello\nthere', name: 'Ann', email: 'ann@example.com', page: '/be/nl/' })
    assert.equal(status, 200)
    assert.equal(body, '{"ok":true}')
    assert.equal(sent[0].to, 'owner@example.com')
    assert.equal(sent[0].replyTo, 'ann@example.com')
    assert.equal(sent[0].subject, 'morta.me: message from Ann')
    assert.match(sent[0].text, /^Hello\nthere\n[\s\S]*Page: \/be\/nl\/\n$/)
})

test('name and email are optional', async () => {
    const { sent, post } = setup()
    assert.equal((await post({ message: 'Hi' })).status, 200)
    assert.ok(!('replyTo' in sent[0]))
})

test('a name cannot add lines to the subject', async () => {
    const { sent, post } = setup()
    await post({ message: 'Hi', name: 'Ann\r\nBcc: x@example.com' })
    assert.equal(sent[0].subject, 'morta.me: message from Ann Bcc: x@example.com')
})

test('wrong messages, other sites and spam programs send nothing', async () => {
    const { sent, post, env } = setup()
    assert.equal((await post({ message: '  ' })).status, 400)
    assert.equal((await post({ message: 'x'.repeat(5001) })).status, 400)
    for (const email of ['ann', 'a@b', 'a@b.be, c@d.be', 'a@b.be\r\nBcc: c@d.be']) assert.equal((await post({ message: 'Hi', email })).status, 400, email)
    assert.equal((await post({ message: 'Hi' }, { Origin: 'https://evil.example' })).status, 403)
    assert.equal((await post({ message: 'x'.repeat(50000) })).status, 413)
    assert.equal((await post({ message: 'Hi', website: 'spam' })).status, 200)
    assert.equal((await worker.fetch(new Request(`${SITE}/api/contact`), env)).status, 405)
    assert.equal(sent.length, 0)
})

test('a failure is reported, without the address of the owner', async (t) => {
    const log = t.mock.method(console, 'error', () => {})
    const failed = await setup({ fail: true }).post({ message: 'Hi' })
    assert.equal(failed.status, 502)
    assert.ok(!(failed.body + JSON.stringify(log.mock.calls[0].arguments)).includes('owner@'))
    assert.equal((await setup({ limited: true }).post({ message: 'Hi' })).status, 429)
})

test('other addresses still give the pages', async () => {
    assert.equal(await (await worker.fetch(new Request(`${SITE}/be/en/`), setup().env)).text(), 'page')
})

test('the form exists in every language', () => {
    for (const lang of ['nl', 'fr', 'de']) {
        assert.deepEqual(Object.keys(contactTexts[lang]), Object.keys(contactTexts.en))
        assert.deepEqual(Object.keys(contactTexts[lang].errors), Object.keys(contactTexts.en.errors))
    }
})
