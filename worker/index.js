// The only server code of the site: it emails a message from the contact form to the owner.
// The owner's address is the secret CONTACT_TO in Cloudflare. It must never be written in this repository.
import { FIELDS } from '../src/contact.js'

const FROM = { email: 'contact@morta.me', name: 'morta.me contact form' }
const MAX_BYTES = 40000

const answer = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers: { 'Cache-Control': 'no-store' } })

/** One line of text, so a visitor cannot add lines to the subject. */
const oneLine = (text) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\s]+/gu, ' ').trim()

export async function contact(request, env) {
    if (request.method !== 'POST') return answer(405, 'method')
    if (request.headers.get('Origin') !== new URL(request.url).origin) return answer(403, 'origin')
    if (Number(request.headers.get('Content-Length') ?? Infinity) > MAX_BYTES) return answer(413, 'invalid')

    let form
    try {
        form = await request.formData()
    } catch {
        return answer(400, 'invalid')
    }
    const field = (name) => String(form.get(name) ?? '').trim()

    // People do not see this field. Programs that fill in every field get a normal answer, and nothing is sent.
    if (field('website')) return answer(200)

    const name = oneLine(field('name')), email = field('email'), message = field('message'), page = oneLine(field('page'))
    if (!message || message.length > FIELDS.message || name.length > FIELDS.name || page.length > FIELDS.page) return answer(400, 'invalid')
    if (email && (email.length > FIELDS.email || !/^[^\s@<>",;:]+@[^\s@<>",;:]+\.[^\s@<>",;:]+$/.test(email))) return answer(400, 'email')

    const { success } = await env.CONTACT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' })
    if (!success) return answer(429, 'limit')

    try {
        await env.EMAIL.send({
            to: env.CONTACT_TO,
            from: FROM,
            ...(email && { replyTo: email }),
            subject: `morta.me: message from ${name || 'a visitor'}`,
            text: `${message}\n\n--\nName: ${name || '-'}\nEmail: ${email || '-'}\nPage: ${page || '-'}\n`,
        })
    } catch (error) {
        // The code only: the message of the error can contain an address.
        console.error('Contact form: not sent', error?.code ?? 'unknown')
        return answer(502, 'send')
    }
    return answer(200)
}

export default {
    fetch(request, env) {
        return new URL(request.url).pathname === '/api/contact' ? contact(request, env) : env.ASSETS.fetch(request)
    },
}
