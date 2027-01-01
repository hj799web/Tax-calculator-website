// Start the app, then run: node dev-notes/tax-accuracy/tax-outputs.browser.mjs
// Optional environment: CHROME=/path/to/chrome APP_URL=http://localhost:3001/
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const appUrl = process.env.APP_URL ?? 'http://localhost:3001/'
const dir = await mkdtemp(join(tmpdir(), 'tax-output-smoke-'))
const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
  '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${dir}`,
  ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
], { stdio: ['ignore', 'ignore', 'pipe'] })

async function eventually(fn, description) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const result = await fn()
    if (result) return result
    await delay(100)
  }
  throw new Error(`Timed out: ${description}`)
}

let stderr = ''
chrome.stderr.on('data', (data) => { stderr += data })
let launchError
chrome.on('error', (err) => { launchError = err })
let socket

try {
  const port = await eventually(() => {
    if (launchError) throw launchError
    if (chrome.exitCode !== null) throw new Error(stderr)
    return stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1]
  }, 'start headless Chrome')
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then((res) => res.json())
  socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  let nextId = 0
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId
    const timeout = setTimeout(() => {
      socket.removeEventListener('message', receive)
      reject(new Error(`Chrome did not respond to ${method}`))
    }, 10_000)
    const receive = (message) => {
      const { id: reply, result, error } = JSON.parse(message.data)
      if (id !== reply) return
      clearTimeout(timeout)
      socket.removeEventListener('message', receive)
      if (error) reject(new Error(error.message))
      else resolve(result)
    }
    socket.addEventListener('message', receive)
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }

  const text = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent.trim()`)
  const waitFor = (selector) => eventually(
    () => evaluate(`!!document.querySelector(${JSON.stringify(selector)})`),
    `render ${selector}`,
  )
  const click = async (selector) => {
    await waitFor(selector)
    return evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
  }
  const pick = (selector, index) => click(`${selector}:nth-of-type(${index})`)
  const input = async (selector, value, event = 'input') => {
    await waitFor(selector)
    return evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      el.value = ${JSON.stringify(value)}
      el.dispatchEvent(new Event(${JSON.stringify(event)}, { bubbles: true }))
    })()`)
  }
  const selectInput = async (selector) => {
    await waitFor(selector)
    await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      el.focus()
      el.select()
    })()`)
  }
  const type = async (selector, text) => {
    await selectInput(selector)
    for (const char of text) await send('Input.dispatchKeyEvent', { type: 'char', text: char, key: char })
  }
  const paste = async (selector, text) => {
    await selectInput(selector)
    await evaluate(`navigator.clipboard.writeText(${JSON.stringify(text)})`)
    const modifiers = process.platform === 'darwin' ? 4 : 2
    await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86, modifiers, commands: ['Paste'] })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86, modifiers })
    await eventually(() => evaluate(`document.querySelector(${JSON.stringify(selector)})?.value === ${JSON.stringify(text)}`), `paste into ${selector}`)
  }
  const amountText = (key) => text(`[data-result="${key}"] dd`)
  const amount = async (key) => Number((await amountText(key)).split('(')[0]
    .replace(await evaluate('document.querySelector(".language-button.active").matches(":nth-of-type(2)")') ? /[^\d,-]/g : /[^\d.-]/g, '')
    .replace(',', '.'))
  const assertBlocked = async (field, error) => {
    assert.match(await text(`${field}-error`), error)
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(field)})?.getAttribute("aria-invalid")`), 'true')
    assert.equal(await amountText('takeHome'), undefined)
    assert.equal(await evaluate('!!document.querySelector(".result-box canvas, .result-box .export-button")'), false)
  }
  const download = async (name) => {
    await click('.result-box .export-button')
    await eventually(async () => (await readdir(dir)).includes(name), `download ${name}`)
    // Node 22.14 can decode the PDF WinAnsi dash byte (0x96) as U+0096.
    return new TextDecoder('windows-1252').decode(await readFile(join(dir, name))).replace(/\u0096/g, '–')
  }

  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir })
  await send('Browser.grantPermissions', {
    origin: new URL(appUrl).origin,
    permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'],
  })
  const calculatorUrl = new URL(appUrl)
  if (!calculatorUrl.hash) calculatorUrl.hash = '#/calculator'
  const openCalculatorSections = async () => {
    await evaluate(`(() => {
      document.querySelector('.tax-breakdown-notification .close-button')?.click()
      document.querySelectorAll('.calculator-disclosure').forEach((section) => {
        if (!section.open) section.querySelector('summary')?.click()
      })
    })()`)
  }
  await send('Page.navigate', { url: calculatorUrl.href })
  await eventually(() => text('.year-button'), 'load real calculator route')
  await openCalculatorSections()
  await send('Page.bringToFront')
  await pick('.language-button', 1)
  assert.equal(await evaluate('document.querySelectorAll(".year-button").length'), 4)
  await pick('.year-button', 3)
  assert.match(await text('.year-button.active'), /2025.*2026/)
  await input('.select-region', 'Ontario', 'change')
  await input('#employmentIncome', '0')
  await waitFor('[data-result="grossCash"] dd')
  await openCalculatorSections()
  assert.equal(await amount('grossCash'), 0)
  assert.match(await amountText('totalDeductions'), /0\.00%/)
  assert.equal(await evaluate('!!document.querySelector(".result-box .pie-chart-inner-container canvas")'), false)

  await input('#employmentIncome', '80000')
  await openCalculatorSections()
  assert.equal(await amount('takeHome'), 60047.94)
  await paste('#employmentIncome', '$80,000.00')
  await type('#rrspDeduction', '5000')
  const withRrsp = await amount('takeHome')
  await type('#rrspDeduction', '15000.123')
  await assertBlocked('#rrspDeduction', /2 decimal places/)
  await paste('#rrspDeduction', '5,000.00')
  assert.equal(await amount('takeHome'), withRrsp)
  await paste('#employmentIncome', '1100000000')
  await assertBlocked('#employmentIncome', /1 billion/)
  await paste('#employmentIncome', '80,000')
  assert.equal(await amount('takeHome'), withRrsp)
  await type('#otherIncome', '500.25')
  assert.equal(await amount('grossCash'), 80500.25)
  await pick('.language-button', 2)
  assert.equal(await evaluate('document.querySelector("#otherIncome").value'), '500,25')
  assert.equal(await amount('grossCash'), 80500.25)
  await pick('.language-button', 1)
  await paste('#otherIncome', '500,00')
  await assertBlocked('#otherIncome', /1,234\.56/)
  await input('#otherIncome', '')
  await input('#rrspDeduction', '')
  assert.equal(await amount('takeHome'), 60047.94)
  await input('#employmentIncome', '78000')
  const annualTakeHome = await amount('takeHome')
  await pick('.salary-option', 2)
  await input('#employmentIncome', '6500')
  const monthlyTakeHome = await amount('takeHome')
  assert.ok(Math.abs(annualTakeHome - 12 * monthlyTakeHome) <= 0.066)
  await input('#otherIncome', '1200')
  assert.equal(await amount('grossCash'), 6600)
  const federalBeforeMedical = await amount('federalTax')
  await input('#medicalExpenses', '6000')
  assert.ok(await amount('federalTax') < federalBeforeMedical)
  assert.equal(await amount('grossCash'), 6600)
  await input('#medicalExpenses', '')
  assert.equal(await amount('federalTax'), federalBeforeMedical)
  assert.ok(Math.abs(await amount('grossCash') - await amount('takeHome') - await amount('totalDeductions')) <= 0.011)
  await eventually(() => evaluate('document.querySelector(".result-box .pie-chart-inner-container canvas")?.width > 0'), 'render tax chart')
  const ontario = await download('Income-tax-estimate-2025.pdf')
  assert.match(ontario, /Budget 2025, fiscal year 2025–26/)
  assert.match(ontario, /CPP contributions/)
  assert.ok(ontario.includes((await amountText('takeHome')).split(' (')[0]))

  await input('.select-region', 'Quebec', 'change')
  assert.ok(await amount('qpipContribution') > 0)
  assert.equal(await amountText('cppContribution'), undefined)
  await pick('.year-button', 4)
  const qcTax2026 = await amount('federalTax')
  await pick('.year-button', 3)
  assert.notEqual(await amount('federalTax'), qcTax2026)
  await pick('.year-button', 4)
  const previousNavigation = await evaluate('performance.timeOrigin')
  await send('Page.reload')
  await eventually(async () => {
    try {
      return await evaluate('performance.timeOrigin') !== previousNavigation
        && /2026.*2027/.test(await text('.year-button.active') ?? '')
    } catch (error) {
      if (!/context|navigat/i.test(error.message)) throw error
      return false
    }
  }, 'reload and restore the 2026 income year')
  await openCalculatorSections()
  await pick('.language-button', 2)
  await input('.select-region', 'Quebec', 'change')
  await paste('#employmentIncome', '80\u00a0000,00\u202f$')
  await type('#otherIncome', '500,00')
  assert.equal(await amount('grossCash'), 80500)
  await paste('#otherIncome', '1\u202f234,56')
  assert.equal(await amount('grossCash'), 81234.56)
  await type('#otherIncome', '500.00')
  await assertBlocked('#otherIncome', /1 234,56/)
  await input('#otherIncome', '')
  for (const field of ['selfEmploymentIncome', 'capitalGainsBeforeJune25', 'capitalGainsAfterJune25', 'eligibleDividends', 'ineligibleDividends']) {
    await paste(`#${field}`, '500,00')
    assert.equal(await amount('grossCash'), 80500, field)
    await input(`#${field}`, '')
  }
  const frenchTax = await amount('federalTax')
  await paste('#rrspDeduction', '5\u00a0000,00')
  assert.ok(await amount('federalTax') < frenchTax)
  await input('#rrspDeduction', '')
  await paste('#medicalExpenses', '6\u202f000,00')
  assert.ok(await amount('federalTax') < frenchTax)
  await input('#medicalExpenses', '')

  await pick('.year-button', 3)
  await paste('#medicalExpenses', '5\u202f000,00')
  assert.match(await text('.result-notes'), /frais médicaux non calculé/)
  await input('#maritalStatus', 'married', 'change')
  assert.match(await text('.result-notes'), /revenu net du conjoint/)
  assert.equal(await amount('provincialTax'), 9472.57)
  const federalWithMedical = await amount('federalTax')
  await paste('#quebecSpouseNetIncome', '50\u00a0000,00')
  assert.equal(await amount('provincialTax'), 9237.89)
  assert.equal(await amount('federalTax'), federalWithMedical)
  assert.doesNotMatch(await text('.result-notes'), /frais médicaux non calculé/)
  await type('#quebecSpouseNetIncome', '0')
  assert.equal(await amount('provincialTax'), 8937.89)
  await input('#quebecSpouseNetIncome', '')
  assert.equal(await amount('provincialTax'), 9472.57)
  await input('#medicalExpenses', '')
  await pick('.year-button', 4)

  await pick('.salary-option', 2)
  await input('#employmentIncome', '6500')
  await input('#otherIncome', '')
  assert.equal(await amountText('healthServicesFundContribution'), undefined)
  await input('#otherIncome', '24000')
  assert.match(await amountText('healthServicesFundContribution'), /4,58\s\$/)
  assert.match(await text('label[for="rrspDeduction"]'), /annuelle/)
  assert.match(await text('label[for="medicalExpenses"]'), /annuels/)
  assert.match(await text('.tax-legend'), /RRQ/)
  assert.match(await text('.tax-legend'), /RQAP/)
  assert.match(await text('.tax-legend'), /Fonds des services de santé/)
  assert.match(await amountText('takeHome'), /,\d{2}\s\$/)
  const quebec = await download('Estimation-impot-revenu-2026.pdf')
  assert.match(quebec, /2026.{0,50}2027/)
  assert.match(quebec, /Estimation pour 2026/)
  assert.match(quebec, /Budget de 2025, exercice 2025–26/)
  assert.match(quebec, /Régime québécois/)
  assert.match(quebec, /RQAP/)
  assert.match(quebec, /Fonds des services de santé/)
  assert.ok(quebec.includes((await amountText('takeHome')).split(' (')[0].replace(/\u202f/g, '\u00a0')))

  await send('Page.navigate', { url: new URL('#/welcome', appUrl).href })
  await waitFor('.welcome-page h1')
  assert.match(await text('.welcome-page h1'), /Invisible Infrastructure|infrastructure invisible/)
  await pick('.welcome-page .language-button', 1)
  assert.match(await text('.welcome-page h1'), /Invisible Infrastructure/)
  await pick('.welcome-page .language-button', 2)
  assert.match(await text('.welcome-page h1'), /infrastructure invisible/)

  const howPages = []
  for (const [language, button] of [['en', 1], ['fr', 2]]) {
    await send('Page.navigate', { url: new URL('#/welcome', appUrl).href })
    await pick('.welcome-page .language-button', button)
    await send('Page.navigate', { url: new URL('#/how-it-works', appUrl).href })
    await waitFor('.how-it-works-container #faq > p')
    const body = await evaluate('document.querySelector(".how-it-works-container").innerText')
    const title = await text('.how-it-works-container h1')
    const answers = await evaluate('Array.from(document.querySelectorAll(".how-it-works-container #faq > p"), element => element.textContent.trim())')
    howPages.push({ language, body, title, answers })
  }
  for (const { language, body, title, answers } of howPages) {
    assert.equal(title, language === 'en' ? 'Data & Methodology' : 'Données et méthodologie')
    const rawKeys = body.match(/\b(?:how|home)\.[a-z]\w*(?:\.[\w-]+)+/gi) ?? []
    assert.deepEqual(rawKeys, [], `${language}: unresolved How It Works keys`)
    assert.equal(answers.filter(Boolean).length, 12, `${language}: all 12 FAQ answers`)
    assert.match(answers[1], language === 'en' ? /remembers.*income year/ : /mémorise.*année d’imposition/)
    assert.match(answers[11], language === 'en' ? /110%.*statutory tax rate/ : /110 %.*taux légal/)
    assert.doesNotMatch(body, /simplified effective rates|taux effectifs simplifiés|revenue per point|par point de pourcentage/)
  }

  await send('Page.navigate', { url: new URL('how-it-works.html', appUrl).href })
  await waitFor('#income-types-and-deductions')
  assert.match(await text('#calculator-methodology'), /2026 income is generally reported in 2027/)
  assert.match(await text('#income-types-and-deductions'), /includes half of the entered gains for each supported year/)
  assert.match(await text('#quebec-specific-features'), /combined net income when a spouse applies/)
  assert.match(await text('#faq'), /remembers preferences such as your selected income year/)
  assert.doesNotMatch(await text('body'), /latest 2024|June 25|simplified child credits|last updated: March 2024/)
  console.log('Passed: bilingual calculator inputs and PDFs, year persistence, Ontario and Québec results, welcome metadata, and bilingual and static How It Works guides.')
} finally {
  socket?.close()
  if (chrome.pid && chrome.exitCode === null && chrome.signalCode === null) {
    await new Promise((resolve) => {
      chrome.once('exit', resolve)
      chrome.kill()
    })
  }
  await rm(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
}
