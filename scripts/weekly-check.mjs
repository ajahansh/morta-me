// Weekly check: collects recent headlines and compares official rule pages with the last accepted text.
// It does this for every country with a folder in data/, also when that country is not live yet.
// It never changes a rate in the calculator. When a source changes, it opens a GitHub issue for a person.
//
//   node scripts/weekly-check.mjs            update data/, open issues when GITHUB_TOKEN is set
//   node scripts/weekly-check.mjs --dry-run  only print what would happen
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { codexFacts, daysBetween, diffFacts, isRelevant, mergeNews, pageFacts, parseNotary, parseRss } from './lib.mjs'

const DRY_RUN = process.argv.includes('--dry-run')
const STALE_AFTER_DAYS = 21
const CODEX = 'https://codex.opendata.api.vlaanderen.be/api'
const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER } = process.env

const today = new Date().toISOString().slice(0, 10)
const file = (name) => new URL(`../data/${name}`, import.meta.url)
const readJson = async (name, fallback) => {
    try {
        return JSON.parse(await readFile(file(name), 'utf8'))
    } catch (error) {
        if (error.code === 'ENOENT') return fallback
        throw error
    }
}

// The FSMA and Wikifin ask robots to wait 30 seconds between two requests.
const SLOW_HOSTS = { 'www.fsma.be': 30_000, 'www.wikifin.be': 30_000 }
const lastRequest = {}

async function get(url) {
    const { host } = new URL(url)
    const wait = (lastRequest[host] ?? 0) + (SLOW_HOSTS[host] ?? 1_000) - Date.now()
    if (wait > 0) await sleep(wait)
    lastRequest[host] = Date.now()
    const response = await fetch(url, {
        headers: { 'user-agent': 'morta.me weekly check (+https://morta.me)' },
        signal: AbortSignal.timeout(45_000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return response
}

async function readRule(rule) {
    if (rule.kind === 'page') {
        const only = new RegExp(rule.only ?? '', 'i') // Leaves out advertising and examples on pages that also hold those.
        return pageFacts(await (await get(rule.url)).text()).filter((line) => only.test(line))
    }
    const { ResultatenLijst: list } = await (await get(`${CODEX}/WetgevingArtikel/${rule.article}/Versies`)).json()
    const current = list.filter((v) => !v.EindDatum || v.EindDatum.slice(0, 10) >= today)
    const versions = []
    for (const { Id } of current) versions.push(await (await get(`${CODEX}/WetgevingArtikelVersie/${Id}`)).json())
    return codexFacts(versions, today)
}

async function github(path, options = {}) {
    const response = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}${path}`, {
        ...options,
        headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
    })
    if (!response.ok) throw new Error(`GitHub ${path}: HTTP ${response.status} ${await response.text()}`)
    return response.json()
}

const marker = (id) => `<!-- weekly-check:${id} -->`
const canReport = Boolean(GITHUB_TOKEN && GITHUB_REPOSITORY) && !DRY_RUN
const openIssues = canReport ? await github('/issues?state=open&labels=weekly-check&per_page=100') : []
const findIssue = (id) => openIssues.find((issue) => issue.body?.includes(marker(id)))

/** Opens one issue per source, or adds a comment when that issue is still open. */
async function report(id, title, body, { repeat = true } = {}) {
    console.log(`\n## ${title}\n${body}\n`)
    if (!canReport) return
    const existing = findIssue(id)
    if (existing) {
        if (repeat) await github(`/issues/${existing.number}/comments`, { method: 'POST', body: JSON.stringify({ body }) })
        return
    }
    const issue = await github('/issues', {
        method: 'POST',
        body: JSON.stringify({ title, body: `${body}\n\n${marker(id)}`, labels: ['weekly-check'], assignees: [GITHUB_REPOSITORY_OWNER] }),
    })
    openIssues.push(issue)
}

const quote = (lines) => lines.length ? lines.map((l) => `> ${l.replace(/@/g, '@\u200b').slice(0, 1500)}`).join('\n>\n') : '> (nothing)'

async function checkCountry(country) {
    const sources = await readJson(`${country}/sources.json`)
    const news = await readJson(`${country}/news.json`, { items: {} })
    const state = await readJson(`${country}/checks.json`, { rules: {}, news: {} }) // Shown on the site.
    const accepted = await readJson(`${country}/rule-texts.json`, {}) // The last text read per rule. Only used here.

    async function checkStale(id, name, url, entry, error) {
        console.warn(`${id}: ${error.message}`)
        // Counts from the first failure when the source never worked.
        entry.lastOk ??= today
        const days = daysBetween(entry.lastOk, today)
        if (days < STALE_AFTER_DAYS) return
        await report(`${country}:broken:${id}`, `Weekly check cannot read ${name}`,
            `The weekly check has not been able to read ${url} for ${days} days (${error.message}). Changes there would go unnoticed, so please check it by hand.`,
            { repeat: false })
    }

    for (const rule of sources.rules) {
        const entry = (state.rules[rule.id] ??= {})
        try {
            const facts = await readRule(rule)
            if (!facts.length) throw new Error('no rates or amounts found on the page')
            if (accepted[rule.id]) {
                const { added, removed } = diffFacts(accepted[rule.id], facts, { kind: rule.kind, today })
                if (added.length || removed.length) {
                    await report(`${country}:${rule.id}`, `Rule source changed: ${rule.label.en}`, [
                        `**${rule.source}** changed since the check of ${entry.lastOk}: ${rule.url}`,
                        `**New text**\n\n${quote(added)}`,
                        `**Text that disappeared**\n\n${quote(removed)}`,
                        rule.official ? '' : '**This is not an official source.** Confirm the change in the official text before you use it.',
                        'The calculator was not changed. Compare its rates with this text, correct them if needed, then close this issue. Until it is closed, the site says that this rule is being reviewed.',
                    ].filter(Boolean).join('\n\n'))
                    entry.changed = today
                }
            }
            accepted[rule.id] = facts
            entry.lastOk = today
        } catch (error) {
            if (error.message.startsWith('GitHub ')) throw error // Do not save the new text if nobody was told.
            await checkStale(rule.id, rule.source, rule.url, entry, error)
        }
        if (canReport) entry.review = Boolean(findIssue(`${country}:${rule.id}`))
    }

    for (const source of sources.news) {
        const entry = (state.news[source.id] ??= {})
        try {
            const text = await (await get(source.url)).text()
            const items = source.kind === 'rss' ? parseRss(text, source.url) : parseNotary(text, source.url)
            if (!items.length) throw new Error('no news items found')
            const fresh = items.filter((i) => isRelevant(i.title, source.lang)).map((i) => ({ ...i, source: source.name }))
            news.items[source.lang] = mergeNews(news.items[source.lang] ?? [], fresh, today)
            console.log(`${source.id}: ${items.length} items, ${fresh.length} relevant`)
            entry.lastOk = today
        } catch (error) {
            if (error.message.startsWith('GitHub ')) throw error
            await checkStale(source.id, `${source.name} (${source.lang})`, source.url, entry, error)
        }
    }

    // Changes that are known long before, such as an index date. The issue comes back until the reminder is removed.
    for (const { id, from, title, text } of sources.reminders ?? []) {
        if (from <= today) await report(`${country}:reminder:${id}`, title, text, { repeat: false })
    }

    if (!DRY_RUN) {
        await writeFile(file(`${country}/news.json`), JSON.stringify(news, null, 4) + '\n')
        await writeFile(file(`${country}/checks.json`), JSON.stringify(state, null, 4) + '\n')
        await writeFile(file(`${country}/rule-texts.json`), JSON.stringify(accepted, null, 4) + '\n')
    }
}

const countries = (await readdir(file(''), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
for (const country of countries) {
    console.log(`\n# ${country}`)
    try {
        await checkCountry(country)
    } catch (error) {
        // The other countries still get their check. The run is marked as failed, so the owner gets an email.
        console.error(`${country}: ${error.stack}`)
        process.exitCode = 1
    }
}
