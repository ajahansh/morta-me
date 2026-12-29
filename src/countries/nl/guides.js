// The guides about the Netherlands. Amounts in the tables and examples come from the calculator's own rules, so they cannot differ from it.
// Rates and conditions in the sentences are written by hand: check them when a rule in rules.js changes.
import { EARLY_REPAYMENT, ESTIMATES, NL_RULES, dutchMonthlyRate, guaranteeFee, kadasterFees, maxLoanByIncome, notionalRent, sellingAgentEstimate, taxReliefPerYear, transferTax } from './rules.js'
import { breakEven, repaymentTable } from '../../mortgage.js'
import { euro, euroCents, percent } from '../../format.js'

// Price: the average for an existing home in November 2026 was 499,072 euro.
// https://www.cbs.nl/nl-nl/nieuws/2026/52/prijzen-koopwoningen-2-3-procent-hoger-in-november-meer-woningen-verkocht
// Rate: the average for new loans fixed for 5 to 10 years in October 2026, by the European Central Bank:
// https://data.ecb.europa.eu/data/datasets/MIR/MIR.M.NL.B.A2C.O.R.A.2250.EUR.N
export const EXAMPLE = { price: 500000, loan: 450000, rate: 3.95, years: 30, adminFee: ESTIMATES.advice.amount, sellingCosts: sellingAgentEstimate(500000), incomes: [60000, 45000] }

const { price, loan, adminFee, sellingCosts, incomes } = EXAMPLE
const monthlyRate = dutchMonthlyRate(EXAMPLE.rate)
const months = EXAMPLE.years * 12
const table = repaymentTable(loan, monthlyRate, months)
const linear = repaymentTable(loan, monthlyRate, months, 'exact', { linear: true })
const guarantee = guaranteeFee(loan)
const { purchaseDeed, mortgageDeed } = ESTIMATES.notary
const valuation = ESTIMATES.valuation.amount
const loanCosts = mortgageDeed + valuation + guarantee + kadasterFees(loan) / 2 + adminFee
const relief = taxReliefPerYear({ incomes, value: price, table, loanCosts })
const { maxValue } = NL_RULES.exemption
const { limit } = NL_RULES.guarantee
const { singleExtra } = NL_RULES.lending

const dutyTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [300000, 400000, 500000, 615000, 700000].map((p) => [p, transferTax(p, { ownHome: false }), transferTax(p), transferTax(p, { buyers: 2, exempt: 1 }), transferTax(p, { exempt: 1 })].map((v) => euro(v, lang))),
})

function costTable(lang, caption, head, labels) {
    const same = [purchaseDeed + mortgageDeed, kadasterFees(loan), valuation, adminFee, guarantee]
    const lines = [[transferTax(price), transferTax(price, { exempt: 1 })], ...same.map((v) => [v, v])]
    const total = [0, 1].map((i) => lines.reduce((sum, line) => sum + line[i], 0))
    return {
        caption,
        head,
        rows: [...lines, total, total.map((v) => v + price - loan)].map((line, i) => [labels[i], ...line.map((v) => euro(v, lang))]),
        strongFrom: lines.length,
    }
}

const TABLE_RATES = [3.5, 4, 4.5, 5]
const loanTable = (lang, caption, first) => ({
    caption,
    head: [first, ...TABLE_RATES.map((rate) => percent(rate / 100, lang))],
    rows: [40000, 60000, 80000, 100000, 120000].map((income) => [euro(income, lang), ...TABLE_RATES.map((rate) => euro(maxLoanByIncome([income / 2, income / 2], rate), lang))]),
})

const repaymentTypes = (lang, caption, head, labels) => ({
    caption,
    head,
    rows: [table[0].payment, table.at(-1).payment, table.at(-1).interestSoFar].map((v, i) => [labels[i], euroCents(v, lang), euroCents([linear[0].payment, linear.at(-1).payment, linear.at(-1).interestSoFar][i], lang)]),
})

const reliefTable = (lang, caption, head, year) => ({
    caption,
    head,
    rows: [1, 5, 10, 20, 30].map((n) => {
        const interest = table[n * 12 - 1].interestSoFar - (table[n * 12 - 13]?.interestSoFar ?? 0)
        return [year(n), ...[interest, notionalRent(price), relief.perYear[n - 1]].map((v) => euro(v, lang))]
    }),
})

const saleAt = (years) => breakEven({
    price,
    buyingCosts: transferTax(price) + purchaseDeed + kadasterFees(loan) / 2 + loanCosts,
    sellingCosts,
    table,
    penaltyOn: () => 0,
    years,
    taxRelief: relief.once + relief.perYear.slice(0, years).reduce((sum, v) => sum + v, 0),
})

const saleTable = (lang, caption, head, years) => ({
    caption,
    head,
    rows: [1, 2, 3, 5, 10].map((n) => {
        const sale = saleAt(n)
        return [years(n), ...[sale.interest, sale.withoutInterest, sale.withInterest].map((v) => euro(v, lang))]
    }),
})

const SOURCES = {
    rates: ['Belastingdienst, tarief', NL_RULES.transferTax.source],
    exemption: ['Belastingdienst, startersvrijstelling', NL_RULES.exemption.source],
    next: ['Staatscourant 2026, 41510', 'https://zoek.officielebekendmakingen.nl/stcrt-2026-41510.html'],
    kadaster: ['Kadaster', NL_RULES.kadaster.source],
    notary: ['EenGoedeNotaris.nl', ESTIMATES.notary.source],
    notaryRange: ['DeGoedkoopsteNotaris.nl', 'https://www.degoedkoopstenotaris.nl/informatie/notariskosten'],
    advice: ['Consumentenbond, advies', ESTIMATES.advice.source],
    valuation: ['Consumentenbond, taxatie', ESTIMATES.valuation.source],
    guarantee: ['NHG', NL_RULES.guarantee.source],
    lending: ['Staatscourant 2026, 38415', NL_RULES.lending.source],
    law: ['Tijdelijke regeling hypothecair krediet', 'https://wetten.overheid.nl/BWBR0032503/'],
    value: ['Rijksoverheid', NL_RULES.lending.valueSource],
    testRate: ['InFinance, toetsrente', 'https://infinance.nl/artikel/afm-stelt-toetsrente-eerste-kwartaal-2027-vast-op-5-procent/'],
    ownHome: ['Belastingdienst, eigen woning 2027', 'https://www.belastingdienst.nl/wps/wcm/connect/fisin/fisin2027/eigen_woning_en_restschuld_vroegere'],
    forfait: ['Belastingdienst, eigenwoningforfait', NL_RULES.notionalRent.source],
    tax: ['Belastingdienst, tarieven 2027', NL_RULES.incomeTax.source],
    changes: ['Ministerie van Financiën (PDF)', 'https://open.overheid.nl/overheid/openbaarmakingen/api/v0/attachment/069a9693-c0ec-4c94-ac6e-249532632171'],
    surplus: ['Belastingdienst, bijleenregeling', 'https://www.belastingdienst.nl/wps/wcm/connect/fisin/fisin2027/eigen_woning_met_overwaarde_verkocht'],
    early: ['AFM (PDF)', EARLY_REPAYMENT.source],
    agent: ['Univé', ESTIMATES.sellingAgent.source],
    price: ['CBS', 'https://www.cbs.nl/nl-nl/nieuws/2026/52/prijzen-koopwoningen-2-3-procent-hoger-in-november-meer-woningen-verkocht'],
    rate: ['ECB', 'https://data.ecb.europa.eu/data/datasets/MIR/MIR.M.NL.B.A2C.O.R.A.2250.EUR.N'],
}

export const guides = {
    duties: {
        sources: [SOURCES.rates, SOURCES.exemption, SOURCES.next],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Transfer tax in the Netherlands in 2027: what do you pay?',
            intro: `You pay 2% transfer tax (overdrachtsbelasting) on an existing home that you will live in. A buyer under 35 pays nothing, once, for a home of up to ${e(maxValue)}. On a home to let, a second home or a holiday home you pay 7%.`,
            sections: [
                { title: 'What you pay', table: dutyTable('en', 'Transfer tax by price, from 1 January 2027', ['Price', 'Other home', 'Own home', '1 of 2 buyers exempt', 'All buyers exempt']) },
                {
                    title: 'The exemption for buyers under 35',
                    text: [`The limit counts for the whole home. At ${e(maxValue + 5000)} you pay 2% on the full price, also when two people each pay half.`, 'The exemption is per person. If only one of two buyers qualifies, the other pays 2% on their own share.'],
                    conditions: ['You are 18 to 34 years old on the day you sign the deed at the notary.', 'You will live in the home yourself for a longer time.', 'You have never used this exemption before. You may have owned a home before.', `The home is worth ${e(maxValue)} or less in 2027. The limit was ${e(555000)} in 2026 and will be ${e(655000)} in 2028.`],
                },
                { title: 'You can save the exemption', text: ['You may choose to pay 2% now and keep the exemption for a next home. You must still be under 35 then, and meet the conditions of that time.'] },
                { title: 'Other property', text: ['The rate for homes you will not live in fell from 8% to 7% on 1 January 2027. The day of the deed decides. Land, business premises and a garage bought separately are taxed at 10.4%.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Overdrachtsbelasting in 2027: hoeveel betaal je?',
            intro: `Voor een bestaande woning waar je zelf gaat wonen, betaal je 2% overdrachtsbelasting. Ben je jonger dan 35, dan betaal je één keer niets voor een woning tot en met ${e(maxValue)}. Voor een woning om te verhuren, een tweede woning of een vakantiewoning betaal je 7%.`,
            sections: [
                { title: 'Wat betaal je?', table: dutyTable('nl', 'Overdrachtsbelasting per prijs, vanaf 1 januari 2027', ['Prijs', 'Andere woning', 'Zelf wonen', '1 van 2 kopers vrijgesteld', 'Alle kopers vrijgesteld']) },
                {
                    title: 'De startersvrijstelling',
                    text: [`De grens geldt voor de hele woning. Bij ${e(maxValue + 5000)} betaal je 2% over de volledige prijs, ook als twee mensen elk de helft betalen.`, 'De vrijstelling geldt per persoon. Voldoet maar één van twee kopers aan de voorwaarden, dan betaalt de ander 2% over het eigen deel.'],
                    conditions: ['Je bent 18 tot en met 34 jaar op de dag dat je de leveringsakte tekent bij de notaris.', 'Je gaat zelf voor langere tijd in de woning wonen.', 'Je hebt de vrijstelling nooit eerder gebruikt. Je mag wel eerder een woning gehad hebben.', `De woning is in 2027 hoogstens ${e(maxValue)} waard. In 2026 was de grens ${e(555000)}, in 2028 wordt die ${e(655000)}.`],
                },
                { title: 'Je kunt de vrijstelling bewaren', text: ['Je mag nu kiezen voor 2% en de vrijstelling bewaren voor een volgende woning. Je moet dan nog steeds jonger zijn dan 35 en voldoen aan de voorwaarden van dat moment.'] },
                { title: 'Ander vastgoed', text: ['Het tarief voor woningen waar je niet zelf gaat wonen, daalde op 1 januari 2027 van 8% naar 7%. De dag van de akte telt. Voor grond, bedrijfspanden en een garage die je apart koopt, geldt 10,4%.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Droits de mutation aux Pays-Bas en 2027 : combien payez-vous ?',
            intro: `Vous payez 2 % de droits de mutation (overdrachtsbelasting) pour un logement existant que vous habiterez. Un acheteur de moins de 35 ans ne paie rien, une seule fois, pour un logement de ${e(maxValue)} au plus. Pour un logement à louer, une résidence secondaire ou un logement de vacances, vous payez 7 %.`,
            sections: [
                { title: 'Combien payez-vous ?', table: dutyTable('fr', 'Droits de mutation par prix, à partir du 1er janvier 2027', ['Prix', 'Autre logement', 'À habiter', '1 acheteur sur 2 exonéré', 'Tous exonérés']) },
                {
                    title: 'L’exonération pour les moins de 35 ans',
                    text: [`La limite vaut pour le logement entier. À ${e(maxValue + 5000)}, vous payez 2 % sur tout le prix, même si deux personnes paient chacune la moitié.`, 'L’exonération est personnelle. Si un seul des deux acheteurs remplit les conditions, l’autre paie 2 % sur sa part.'],
                    conditions: ['Vous avez de 18 à 34 ans le jour où vous signez l’acte chez le notaire.', 'Vous habiterez vous-même le logement pour une longue durée.', 'Vous n’avez jamais utilisé cette exonération. Vous pouvez avoir déjà eu un logement.', `Le logement vaut ${e(maxValue)} au plus en 2027. La limite était de ${e(555000)} en 2026 et sera de ${e(655000)} en 2028.`],
                },
                { title: 'Vous pouvez garder l’exonération', text: ['Vous pouvez choisir de payer 2 % maintenant et de garder l’exonération pour un prochain logement. Vous devrez alors avoir encore moins de 35 ans et remplir les conditions du moment.'] },
                { title: 'Autres biens', text: ['Le taux pour les logements que vous n’habiterez pas est passé de 8 % à 7 % le 1er janvier 2027. C’est le jour de l’acte qui compte. Les terrains, les locaux professionnels et un garage acheté séparément sont taxés à 10,4 %.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Grunderwerbsteuer in den Niederlanden 2027: Was zahlen Sie?',
            intro: `Für eine bestehende Wohnung, in der Sie selbst wohnen, zahlen Sie 2 % Grunderwerbsteuer (overdrachtsbelasting). Ein Käufer unter 35 zahlt einmal nichts für eine Wohnung bis ${e(maxValue)}. Für eine Wohnung zum Vermieten, eine Zweitwohnung oder eine Ferienwohnung zahlen Sie 7 %.`,
            sections: [
                { title: 'Was zahlen Sie?', table: dutyTable('de', 'Grunderwerbsteuer nach Preis, ab 1. Januar 2027', ['Preis', 'Andere Wohnung', 'Eigennutzung', '1 von 2 Käufern befreit', 'Alle Käufer befreit']) },
                {
                    title: 'Die Befreiung für Käufer unter 35',
                    text: [`Die Grenze gilt für die ganze Wohnung. Bei ${e(maxValue + 5000)} zahlen Sie 2 % auf den vollen Preis, auch wenn zwei Personen je die Hälfte zahlen.`, 'Die Befreiung gilt pro Person. Erfüllt nur einer von zwei Käufern die Bedingungen, zahlt der andere 2 % auf seinen Anteil.'],
                    conditions: ['Sie sind 18 bis 34 Jahre alt an dem Tag, an dem Sie die Urkunde beim Notar unterschreiben.', 'Sie werden selbst für längere Zeit in der Wohnung wohnen.', 'Sie haben diese Befreiung noch nie genutzt. Sie dürfen aber schon eine Wohnung gehabt haben.', `Die Wohnung ist 2027 höchstens ${e(maxValue)} wert. 2026 lag die Grenze bei ${e(555000)}, 2028 wird sie bei ${e(655000)} liegen.`],
                },
                { title: 'Sie können die Befreiung aufheben', text: ['Sie dürfen jetzt 2 % zahlen und die Befreiung für eine spätere Wohnung behalten. Sie müssen dann noch unter 35 sein und die dann geltenden Bedingungen erfüllen.'] },
                { title: 'Andere Immobilien', text: ['Der Satz für Wohnungen, in denen Sie nicht selbst wohnen, sank am 1. Januar 2027 von 8 % auf 7 %. Es zählt der Tag der Urkunde. Für Grundstücke, Gewerberäume und eine getrennt gekaufte Garage gelten 10,4 %.'] },
            ],
        }),
    },
    costs: {
        sources: [SOURCES.rates, SOURCES.kadaster, SOURCES.notary, SOURCES.notaryRange, SOURCES.valuation, SOURCES.advice, SOURCES.guarantee, SOURCES.price],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'What does buying a home in the Netherlands cost on top of the price?',
            intro: 'These costs are called “kosten koper”. You normally cannot borrow them, because the loan may not be higher than the value of the home. So you need this money yourself.',
            sections: [
                { title: `Example: a home of ${e(price)} with a loan of ${e(loan)}`, table: costTable('en', 'Costs for a home you will live in', ['', '2% tax', 'Exempt'], ['Transfer tax', 'Notary, both deeds (estimate)', 'Land Registry', 'Valuation (estimate)', 'Mortgage advice (estimate)', 'NHG', 'Total costs', 'With your own money for the price']) },
                { title: 'Fixed by law or official', text: [`The transfer tax is set by law. The Land Registry (Kadaster) charges ${euroCents(NL_RULES.kadaster.perDeed, 'en')} per deed in 2027, or ${euroCents(191.5, 'en')} if the notary cannot send it through the standard system. NHG costs 0.4% of the loan.`] },
                { title: 'The notary sets the price', text: [`There is no legal fee table for notaries in the Netherlands. The two deeds together often cost ${e(1150)} to ${e(2200)}, with VAT. Ask for several quotes, and check that VAT, searches and the Land Registry are included.`] },
                { title: 'Valuation and advice', text: [`A valuation on site costs about ${e(600)} to ${e(900)}. Mortgage advice costs about ${e(2200)} to ${e(2800)} for a first home, and ${e(2800)} to ${e(3400)} for a next one.`, 'You may also want a buyer’s agent, a building survey or a bank guarantee for the deposit. The calculator has a field for these other costs.'] },
                { title: 'Part of it is deductible', text: ['In the year you pay them, the costs of getting the loan are deductible: advice, the mortgage deed with its registration, the valuation for the loan, and NHG. Transfer tax, the purchase deed and an agent are not.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Kosten koper in 2027: wat betaal je bovenop de prijs?',
            intro: 'Deze kosten kun je normaal niet lenen, omdat de lening niet hoger mag zijn dan de waarde van de woning. Je hebt er dus eigen geld voor nodig.',
            sections: [
                { title: `Voorbeeld: een woning van ${e(price)} met een lening van ${e(loan)}`, table: costTable('nl', 'Kosten voor een woning waar je zelf gaat wonen', ['', '2% belasting', 'Vrijgesteld'], ['Overdrachtsbelasting', 'Notaris, beide aktes (schatting)', 'Kadaster', 'Taxatie (schatting)', 'Hypotheekadvies (schatting)', 'NHG', 'Totale kosten', 'Met je eigen geld voor de prijs']) },
                { title: 'Vaste bedragen', text: [`De overdrachtsbelasting staat in de wet. Het Kadaster rekent in 2027 ${euroCents(NL_RULES.kadaster.perDeed, 'nl')} per akte, of ${euroCents(191.5, 'nl')} als de notaris de akte niet via KIK kan insturen. NHG kost 0,4% van de lening.`] },
                { title: 'De notaris bepaalt zelf de prijs', text: [`Voor notarissen bestaat in Nederland geen wettelijk tarief. Beide aktes samen kosten vaak ${e(1150)} tot ${e(2200)}, inclusief btw. Vraag meerdere offertes aan, en kijk of btw, recherches en Kadaster erin zitten.`] },
                { title: 'Taxatie en advies', text: [`Een taxatie op locatie kost ongeveer ${e(600)} tot ${e(900)}. Hypotheekadvies kost ongeveer ${e(2200)} tot ${e(2800)} voor een eerste woning, en ${e(2800)} tot ${e(3400)} voor een volgende.`, 'Misschien wil je ook een aankoopmakelaar, een bouwkundige keuring of een bankgarantie. De rekenmodule heeft een veld voor deze andere kosten.'] },
                { title: 'Een deel is aftrekbaar', text: ['De kosten om de lening te krijgen zijn aftrekbaar in het jaar waarin je ze betaalt: advies, de hypotheekakte met inschrijving, de taxatie voor de lening en NHG. Overdrachtsbelasting, de leveringsakte en een makelaar zijn dat niet.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Quels frais payez-vous en plus du prix d’un logement aux Pays-Bas ?',
            intro: 'Ces frais s’appellent « kosten koper ». Vous ne pouvez normalement pas les emprunter, car le prêt ne peut pas dépasser la valeur du logement. Vous devez donc avoir cet argent vous-même.',
            sections: [
                { title: `Exemple : un logement de ${e(price)} avec un prêt de ${e(loan)}`, table: costTable('fr', 'Frais pour un logement que vous habiterez', ['', 'Taxe de 2 %', 'Exonéré'], ['Droits de mutation', 'Notaire, deux actes (estimation)', 'Cadastre', 'Expertise (estimation)', 'Conseil hypothécaire (estimation)', 'NHG', 'Total des frais', 'Avec votre apport pour le prix']) },
                { title: 'Les montants fixes', text: [`Les droits de mutation sont fixés par la loi. Le cadastre (Kadaster) demande ${euroCents(NL_RULES.kadaster.perDeed, 'fr')} par acte en 2027, ou ${euroCents(191.5, 'fr')} si le notaire ne peut pas l’envoyer par le système standard. La NHG coûte 0,4 % du prêt.`] },
                { title: 'Le notaire fixe son prix', text: [`Il n’existe pas de barème légal pour les notaires aux Pays-Bas. Les deux actes ensemble coûtent souvent de ${e(1150)} à ${e(2200)}, TVA comprise. Demandez plusieurs devis et vérifiez que la TVA, les recherches et le cadastre sont compris.`] },
                { title: 'Expertise et conseil', text: [`Une expertise sur place coûte environ ${e(600)} à ${e(900)}. Le conseil hypothécaire coûte environ ${e(2200)} à ${e(2800)} pour un premier logement, et ${e(2800)} à ${e(3400)} pour un suivant.`, 'Vous pouvez aussi vouloir un agent d’achat, une inspection technique ou une garantie bancaire. Le calculateur a un champ pour ces autres frais.'] },
                { title: 'Une partie est déductible', text: ['Les frais pour obtenir le prêt sont déductibles l’année où vous les payez : conseil, acte de prêt avec son inscription, expertise pour le prêt et NHG. Les droits de mutation, l’acte d’achat et un agent ne le sont pas.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Welche Kosten kommen beim Wohnungskauf in den Niederlanden zum Preis hinzu?',
            intro: 'Diese Kosten heißen „kosten koper“. Sie können sie normalerweise nicht leihen, weil der Kredit nicht höher sein darf als der Wert der Wohnung. Dieses Geld brauchen Sie also selbst.',
            sections: [
                { title: `Beispiel: eine Wohnung für ${e(price)} mit einem Kredit von ${e(loan)}`, table: costTable('de', 'Kosten für eine selbst bewohnte Wohnung', ['', '2 % Steuer', 'Befreit'], ['Grunderwerbsteuer', 'Notar, beide Urkunden (Schätzung)', 'Kataster', 'Wertgutachten (Schätzung)', 'Hypothekenberatung (Schätzung)', 'NHG', 'Kosten insgesamt', 'Mit Ihrem Eigenanteil am Preis']) },
                { title: 'Feste Beträge', text: [`Die Grunderwerbsteuer steht im Gesetz. Das Kataster (Kadaster) verlangt 2027 ${euroCents(NL_RULES.kadaster.perDeed, 'de')} pro Urkunde, oder ${euroCents(191.5, 'de')}, wenn der Notar sie nicht über das Standardsystem senden kann. NHG kostet 0,4 % des Kredits.`] },
                { title: 'Der Notar legt den Preis selbst fest', text: [`Für Notare gibt es in den Niederlanden keine gesetzliche Gebührentabelle. Beide Urkunden zusammen kosten oft ${e(1150)} bis ${e(2200)}, mit MwSt. Holen Sie mehrere Angebote ein und prüfen Sie, ob MwSt., Nachforschungen und Kataster enthalten sind.`] },
                { title: 'Gutachten und Beratung', text: [`Ein Wertgutachten vor Ort kostet etwa ${e(600)} bis ${e(900)}. Hypothekenberatung kostet etwa ${e(2200)} bis ${e(2800)} für eine erste Wohnung und ${e(2800)} bis ${e(3400)} für eine weitere.`, 'Vielleicht möchten Sie auch einen Kaufmakler, eine Bauprüfung oder eine Bankgarantie. Der Rechner hat ein Feld für diese anderen Kosten.'] },
                { title: 'Ein Teil ist abziehbar', text: ['Die Kosten für den Kredit sind in dem Jahr abziehbar, in dem Sie sie zahlen: Beratung, Hypothekenurkunde mit Eintragung, Gutachten für den Kredit und NHG. Grunderwerbsteuer, Kaufurkunde und Makler sind es nicht.'] },
            ],
        }),
    },
    borrowing: {
        sources: [SOURCES.lending, SOURCES.law, SOURCES.value, SOURCES.testRate, SOURCES.guarantee, SOURCES.rate],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'How much can you borrow for a home in the Netherlands in 2027?',
            intro: 'Two legal limits count, and the lower one decides: the value of the home, and your income. A lender may offer less.',
            sections: [
                { title: 'Limit 1: the value of the home', text: ['You can normally borrow up to 100% of the value. For energy-saving work it is up to 106%. You pay the buying costs yourself.'] },
                {
                    title: 'Limit 2: your income',
                    text: [`The law says which share of your gross income may go to the mortgage. For two buyers, both incomes count in full. If you buy alone and earn more than ${e(singleExtra.above)}, the lender may add up to ${e(singleExtra.amount)} to these amounts.`],
                    table: loanTable('en', 'Highest loan over 30 years, for two buyers without other debts, by interest rate', 'Gross income together'),
                },
                { title: 'What changes the amount', list: ['If you fix the rate for less than 10 years, lenders must test with at least 5% (first quarter of 2027), so you can borrow less.', 'A student loan, a car lease or another loan lowers the amount.', `The energy label can add ${e(5000)} (C or D), ${e(10000)} (A or B) or ${e(20000)} (A+ or A++), and more for the best labels.`, 'Different percentages apply from state pension age.'] },
                { title: 'National Mortgage Guarantee (NHG)', text: [`With NHG, a fund stands guarantee for your loan if you cannot pay because of, for example, unemployment or divorce. In 2027 the home and the loan may each be at most ${e(limit)}, or ${e(530000)} with energy-saving work. You pay 0.4% of the loan once, and lenders usually charge a lower rate.`] },
                { title: 'Annuity or linear?', text: ['For a new loan, interest is only deductible if you repay it fully within 30 years, with one of these two types.'], table: repaymentTypes('en', `${e(loan)} over 30 years at ${percent(EXAMPLE.rate / 100, 'en')}`, ['', 'Annuity', 'Linear'], ['First payment', 'Last payment', 'Total interest']) },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Maximale hypotheek in 2027: hoeveel kun je lenen?',
            intro: 'Er gelden twee wettelijke grenzen, en de laagste telt: de waarde van de woning en je inkomen. Een geldverstrekker mag minder aanbieden.',
            sections: [
                { title: 'Grens 1: de waarde van de woning', text: ['Je leent normaal hoogstens 100% van de waarde. Voor energiebesparende maatregelen is dat 106%. De kosten koper betaal je zelf.'] },
                {
                    title: 'Grens 2: je inkomen',
                    text: [`De wet bepaalt welk deel van je bruto-inkomen naar de hypotheek mag gaan. Bij twee kopers tellen beide inkomens volledig mee. Koop je alleen en verdien je meer dan ${e(singleExtra.above)}, dan mag de geldverstrekker tot ${e(singleExtra.amount)} bij deze bedragen optellen.`],
                    table: loanTable('nl', 'Hoogste lening over 30 jaar voor twee kopers zonder andere schulden, per rente', 'Bruto-inkomen samen'),
                },
                { title: 'Wat verandert het bedrag?', list: ['Zet je de rente korter dan 10 jaar vast, dan moet de geldverstrekker toetsen met minstens 5% (eerste kwartaal van 2027). Je kunt dan minder lenen.', 'Een studieschuld, een leaseauto of een andere lening verlaagt het bedrag.', `Het energielabel kan ${e(5000)} (C of D), ${e(10000)} (A of B) of ${e(20000)} (A+ of A++) toevoegen, en meer bij de beste labels.`, 'Vanaf de AOW-leeftijd gelden andere percentages.'] },
                { title: 'Nationale Hypotheek Garantie (NHG)', text: [`Met NHG staat een fonds borg voor je lening als je niet meer kunt betalen, bijvoorbeeld door werkloosheid of scheiding. In 2027 mogen de woning en de lening elk hoogstens ${e(limit)} zijn, of ${e(530000)} met energiebesparende maatregelen. Je betaalt eenmalig 0,4% van de lening, en de rente is meestal lager.`] },
                { title: 'Annuïtair of lineair?', text: ['Bij een nieuwe lening is de rente alleen aftrekbaar als je alles aflost binnen 30 jaar, met een van deze twee vormen.'], table: repaymentTypes('nl', `${e(loan)} over 30 jaar bij ${percent(EXAMPLE.rate / 100, 'nl')}`, ['', 'Annuïtair', 'Lineair'], ['Eerste maandbedrag', 'Laatste maandbedrag', 'Totale rente']) },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Combien pouvez-vous emprunter pour un logement aux Pays-Bas en 2027 ?',
            intro: 'Deux limites légales comptent, et la plus basse décide : la valeur du logement et vos revenus. Un prêteur peut proposer moins.',
            sections: [
                { title: 'Limite 1 : la valeur du logement', text: ['Vous pouvez normalement emprunter jusqu’à 100 % de la valeur, et jusqu’à 106 % pour des travaux d’économie d’énergie. Vous payez vous-même les frais d’achat.'] },
                {
                    title: 'Limite 2 : vos revenus',
                    text: [`La loi fixe la part de vos revenus bruts qui peut aller au prêt. Pour deux acheteurs, les deux revenus comptent entièrement. Si vous achetez seul et gagnez plus de ${e(singleExtra.above)}, le prêteur peut ajouter jusqu’à ${e(singleExtra.amount)} à ces montants.`],
                    table: loanTable('fr', 'Prêt maximal sur 30 ans, pour deux acheteurs sans autres dettes, selon le taux', 'Revenus bruts ensemble'),
                },
                { title: 'Ce qui change le montant', list: ['Si vous fixez le taux pour moins de 10 ans, le prêteur doit calculer avec au moins 5 % (premier trimestre 2027). Vous pouvez alors emprunter moins.', 'Un prêt étudiant, une voiture en leasing ou un autre prêt réduit le montant.', `Le label énergétique peut ajouter ${e(5000)} (C ou D), ${e(10000)} (A ou B) ou ${e(20000)} (A+ ou A++), et plus pour les meilleurs labels.`, 'D’autres pourcentages s’appliquent à partir de l’âge de la pension légale.'] },
                { title: 'La garantie nationale NHG', text: [`Avec la NHG, un fonds se porte garant de votre prêt si vous ne pouvez plus payer, par exemple après un licenciement ou un divorce. En 2027, le logement et le prêt ne peuvent pas dépasser ${e(limit)} chacun, ou ${e(530000)} avec des travaux d’économie d’énergie. Vous payez 0,4 % du prêt une seule fois, et le taux est généralement plus bas.`] },
                { title: 'Mensualité constante ou linéaire ?', text: ['Pour un nouveau prêt, les intérêts ne sont déductibles que si vous remboursez tout en 30 ans au plus, avec l’un de ces deux types.'], table: repaymentTypes('fr', `${e(loan)} sur 30 ans à ${percent(EXAMPLE.rate / 100, 'fr')}`, ['', 'Constante', 'Linéaire'], ['Première mensualité', 'Dernière mensualité', 'Total des intérêts']) },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Wie viel können Sie 2027 für eine Wohnung in den Niederlanden leihen?',
            intro: 'Es gelten zwei gesetzliche Grenzen, und die niedrigere entscheidet: der Wert der Wohnung und Ihr Einkommen. Ein Kreditgeber darf weniger anbieten.',
            sections: [
                { title: 'Grenze 1: der Wert der Wohnung', text: ['Sie können normalerweise bis zu 100 % des Wertes leihen, für energiesparende Maßnahmen bis zu 106 %. Die Kaufnebenkosten zahlen Sie selbst.'] },
                {
                    title: 'Grenze 2: Ihr Einkommen',
                    text: [`Das Gesetz legt fest, welcher Teil Ihres Bruttoeinkommens in die Hypothek fließen darf. Bei zwei Käufern zählen beide Einkommen voll. Kaufen Sie allein und verdienen mehr als ${e(singleExtra.above)}, darf der Kreditgeber bis zu ${e(singleExtra.amount)} zu diesen Beträgen hinzurechnen.`],
                    table: loanTable('de', 'Höchster Kredit über 30 Jahre für zwei Käufer ohne andere Schulden, nach Zinssatz', 'Bruttoeinkommen zusammen'),
                },
                { title: 'Was den Betrag ändert', list: ['Bei einer Zinsbindung unter 10 Jahren muss der Kreditgeber mit mindestens 5 % rechnen (erstes Quartal 2027). Sie können dann weniger leihen.', 'Ein Studienkredit, ein Leasingauto oder ein anderer Kredit senkt den Betrag.', `Das Energielabel kann ${e(5000)} (C oder D), ${e(10000)} (A oder B) oder ${e(20000)} (A+ oder A++) hinzufügen, bei den besten Labels mehr.`, 'Ab dem gesetzlichen Rentenalter gelten andere Prozentsätze.'] },
                { title: 'Die nationale Garantie NHG', text: [`Mit NHG bürgt ein Fonds für Ihren Kredit, wenn Sie nicht mehr zahlen können, zum Beispiel wegen Arbeitslosigkeit oder Scheidung. 2027 dürfen Wohnung und Kredit jeweils höchstens ${e(limit)} betragen, oder ${e(530000)} mit energiesparenden Maßnahmen. Sie zahlen einmalig 0,4 % des Kredits, und der Zins ist meist niedriger.`] },
                { title: 'Annuität oder linear?', text: ['Bei einem neuen Kredit sind die Zinsen nur abziehbar, wenn Sie ihn mit einer dieser beiden Formen in höchstens 30 Jahren ganz tilgen.'], table: repaymentTypes('de', `${e(loan)} über 30 Jahre bei ${percent(EXAMPLE.rate / 100, 'de')}`, ['', 'Annuität', 'Linear'], ['Erste Rate', 'Letzte Rate', 'Zinsen insgesamt']) },
            ],
        }),
    },
    support: {
        sources: [SOURCES.ownHome, SOURCES.forfait, SOURCES.tax, SOURCES.changes, SOURCES.surplus],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Mortgage interest deduction in the Netherlands in 2027: what do you save?',
            intro: 'You can deduct the interest on the loan for the home you live in. In return, a small part of the value of the home is added to your income. The deduction counts at 38.02% at most.',
            sections: [
                { title: `Example: a loan of ${e(loan)}, incomes of ${e(incomes[0])} and ${e(incomes[1])}`, text: ['You pay less interest every year, so the advantage gets smaller. At the end of the loan, the home can cost you tax.'], table: reliefTable('en', `${percent(EXAMPLE.rate / 100, 'en')} for 30 years, home value ${e(price)}, tax rules of 2027`, ['Year', 'Interest', 'Added to income', 'Tax saved'], (n) => `${n}`) },
                { title: 'How it is calculated', list: [`0.35% of the WOZ value is added to your income (eigenwoningforfait), for a value between ${e(75000)} and ${e(1370000)}. Above that, it is ${e(4795)} plus 2.35% of the rest.`, `Tax rates in 2027: 35.84% up to ${e(39337)}, 38.02% up to ${e(80819)}, then 49.50%. Interest is never deducted at more than 38.02%.`, `Between ${e(30910)} and ${e(80819)} of income, a lower income also raises your general tax credit, by 6.34%. The calculator includes this.`, 'Tax partners may divide the deduction. The calculator takes the division that saves most.'] },
                { title: 'When interest is deductible', conditions: ['It is your main home.', 'You used the loan to buy, improve or maintain the home.', 'You repay the loan in full in at most 30 years, at least as fast as an annuity. Older rules apply to loans from before 2013.'] },
                { title: 'If you sold a home with a profit', text: ['The interest is only deductible on the price of the new home less the surplus from the old one. If you borrow that surplus again, the interest on that part is not deductible. The calculator does not count this.'] },
                { title: 'If your loan is small or repaid', text: ['If the amount added to your income is higher than your interest, 67.067% of the difference is untaxed in 2027. This share falls by 4.8 points a year.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Hypotheekrenteaftrek in 2027: hoeveel levert het op?',
            intro: 'Je mag de rente aftrekken van de lening voor de woning waar je zelf woont. Daar staat tegenover dat een klein deel van de waarde bij je inkomen komt: het eigenwoningforfait. De aftrek telt tegen hoogstens 38,02%.',
            sections: [
                { title: `Voorbeeld: een lening van ${e(loan)}, inkomens van ${e(incomes[0])} en ${e(incomes[1])}`, text: ['Je betaalt elk jaar minder rente, dus het voordeel wordt kleiner. Aan het einde van de lening kan de woning je belasting kosten.'], table: reliefTable('nl', `${percent(EXAMPLE.rate / 100, 'nl')} gedurende 30 jaar, WOZ-waarde ${e(price)}, belastingregels van 2027`, ['Jaar', 'Rente', 'Eigenwoningforfait', 'Belastingvoordeel'], (n) => `${n}`) },
                { title: 'Zo wordt het berekend', list: [`Bij je inkomen komt 0,35% van de WOZ-waarde, bij een waarde tussen ${e(75000)} en ${e(1370000)}. Daarboven is het ${e(4795)} plus 2,35% van de rest.`, `Belastingtarieven in 2027: 35,84% tot ${e(39337)}, 38,02% tot ${e(80819)} en daarboven 49,50%. Rente trek je nooit af tegen meer dan 38,02%.`, `Tussen ${e(30910)} en ${e(80819)} inkomen verhoogt een lager inkomen ook je algemene heffingskorting, met 6,34%. De rekenmodule telt dit mee.`, 'Fiscale partners mogen de aftrek verdelen. De rekenmodule kiest de verdeling die het meeste oplevert.'] },
                { title: 'Wanneer is rente aftrekbaar?', conditions: ['Het is je hoofdverblijf.', 'Je gebruikt de lening om de woning te kopen, te verbouwen of te onderhouden.', 'Je lost de lening helemaal af in hoogstens 30 jaar, en minstens zo snel als annuïtair. Voor leningen van vóór 2013 gelden oudere regels.'] },
                { title: 'Als je een woning met overwaarde verkocht', text: ['De rente is alleen aftrekbaar over de prijs van de nieuwe woning min de overwaarde van de oude (bijleenregeling). Leen je die overwaarde opnieuw, dan is de rente over dat deel niet aftrekbaar. De rekenmodule houdt hier geen rekening mee.'] },
                { title: 'Als je lening klein of afgelost is', text: ['Is het eigenwoningforfait hoger dan je rente, dan blijft in 2027 67,067% van het verschil onbelast. Dat deel daalt elk jaar met 4,8 procentpunt.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Déduction des intérêts aux Pays-Bas en 2027 : combien économisez-vous ?',
            intro: 'Vous pouvez déduire les intérêts du prêt pour le logement que vous habitez. En échange, une petite partie de la valeur du logement est ajoutée à vos revenus. La déduction compte à 38,02 % au plus.',
            sections: [
                { title: `Exemple : un prêt de ${e(loan)}, des revenus de ${e(incomes[0])} et ${e(incomes[1])}`, text: ['Vous payez moins d’intérêts chaque année, donc l’avantage diminue. À la fin du prêt, le logement peut vous coûter de l’impôt.'], table: reliefTable('fr', `${percent(EXAMPLE.rate / 100, 'fr')} pendant 30 ans, valeur du logement ${e(price)}, règles fiscales de 2027`, ['Année', 'Intérêts', 'Ajouté aux revenus', 'Impôt économisé'], (n) => `${n}`) },
                { title: 'Comment c’est calculé', list: [`0,35 % de la valeur WOZ est ajouté à vos revenus (eigenwoningforfait), pour une valeur entre ${e(75000)} et ${e(1370000)}. Au-delà, c’est ${e(4795)} plus 2,35 % du reste.`, `Taux d’impôt en 2027 : 35,84 % jusqu’à ${e(39337)}, 38,02 % jusqu’à ${e(80819)}, puis 49,50 %. Les intérêts ne sont jamais déduits à plus de 38,02 %.`, `Entre ${e(30910)} et ${e(80819)} de revenus, un revenu plus bas augmente aussi votre crédit d’impôt général, de 6,34 %. Le calculateur en tient compte.`, 'Les partenaires fiscaux peuvent répartir la déduction. Le calculateur prend la répartition la plus avantageuse.'] },
                { title: 'Quand les intérêts sont déductibles', conditions: ['C’est votre résidence principale.', 'Vous utilisez le prêt pour acheter, améliorer ou entretenir le logement.', 'Vous remboursez tout le prêt en 30 ans au plus, au moins aussi vite qu’avec une mensualité constante. D’anciennes règles valent pour les prêts d’avant 2013.'] },
                { title: 'Si vous avez vendu un logement avec un gain', text: ['Les intérêts ne sont déductibles que sur le prix du nouveau logement moins l’excédent de l’ancien. Si vous empruntez à nouveau cet excédent, les intérêts sur cette partie ne sont pas déductibles. Le calculateur n’en tient pas compte.'] },
                { title: 'Si votre prêt est petit ou remboursé', text: ['Si le montant ajouté à vos revenus dépasse vos intérêts, 67,067 % de la différence n’est pas imposé en 2027. Cette part baisse de 4,8 points par an.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Zinsabzug in den Niederlanden 2027: Wie viel sparen Sie?',
            intro: 'Sie können die Zinsen des Kredits für die Wohnung abziehen, in der Sie wohnen. Dafür wird ein kleiner Teil des Wohnungswertes zu Ihrem Einkommen gerechnet. Der Abzug zählt mit höchstens 38,02 %.',
            sections: [
                { title: `Beispiel: ein Kredit von ${e(loan)}, Einkommen von ${e(incomes[0])} und ${e(incomes[1])}`, text: ['Sie zahlen jedes Jahr weniger Zinsen, also wird der Vorteil kleiner. Am Ende des Kredits kann die Wohnung Sie Steuern kosten.'], table: reliefTable('de', `${percent(EXAMPLE.rate / 100, 'de')} über 30 Jahre, Wohnungswert ${e(price)}, Steuerregeln von 2027`, ['Jahr', 'Zinsen', 'Zum Einkommen', 'Gesparte Steuer'], (n) => `${n}`) },
                { title: 'So wird gerechnet', list: [`0,35 % des WOZ-Wertes kommen zu Ihrem Einkommen (eigenwoningforfait), bei einem Wert zwischen ${e(75000)} und ${e(1370000)}. Darüber sind es ${e(4795)} plus 2,35 % des Rests.`, `Steuersätze 2027: 35,84 % bis ${e(39337)}, 38,02 % bis ${e(80819)}, danach 49,50 %. Zinsen werden nie mit mehr als 38,02 % abgezogen.`, `Zwischen ${e(30910)} und ${e(80819)} Einkommen erhöht ein niedrigeres Einkommen auch Ihre allgemeine Steuergutschrift, um 6,34 %. Der Rechner berücksichtigt das.`, 'Steuerpartner dürfen den Abzug aufteilen. Der Rechner nimmt die Aufteilung, die am meisten spart.'] },
                { title: 'Wann Zinsen abziehbar sind', conditions: ['Es ist Ihr Hauptwohnsitz.', 'Sie nutzen den Kredit, um die Wohnung zu kaufen, zu verbessern oder zu erhalten.', 'Sie tilgen den Kredit in höchstens 30 Jahren ganz, mindestens so schnell wie bei einer Annuität. Für Kredite von vor 2013 gelten ältere Regeln.'] },
                { title: 'Wenn Sie eine Wohnung mit Gewinn verkauft haben', text: ['Die Zinsen sind nur auf den Preis der neuen Wohnung abzüglich des Überschusses aus der alten abziehbar. Leihen Sie diesen Überschuss wieder, sind die Zinsen auf diesen Teil nicht abziehbar. Der Rechner berücksichtigt das nicht.'] },
                { title: 'Wenn Ihr Kredit klein oder getilgt ist', text: ['Ist der Betrag, der zu Ihrem Einkommen kommt, höher als Ihre Zinsen, bleiben 2027 67,067 % des Unterschieds steuerfrei. Dieser Anteil sinkt jedes Jahr um 4,8 Punkte.'] },
            ],
        }),
    },
    selling: {
        sources: [SOURCES.early, SOURCES.agent, SOURCES.surplus, SOURCES.ownHome],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Selling your home in the Netherlands after a few years: what price do you need?',
            intro: `You bought for ${e(price)} with a loan of ${e(loan)} at ${percent(EXAMPLE.rate / 100, 'en')}, and paid 2% transfer tax. These are the prices at which you get everything back.`,
            sections: [
                { title: 'The price you need, year by year', table: saleTable('en', 'Selling price without a loss', ['Sold after', 'Interest paid', 'Without interest', 'With interest, after tax'], (n) => `${n} ${n === 1 ? 'year' : 'years'}`) },
                { title: 'What the price has to cover', list: ['The price you paid, and all buying costs.', `The selling agent. We count 1.5% of the price you paid plus VAT, ${e(sellingCosts)}. Agents set their own fee, usually 1% to 2% plus VAT.`, 'In the last column: the interest, less the income tax you saved.'] },
                { title: 'Early repayment fee', text: ['Lenders usually ask no fee when you sell and move, so we count none. Check this in your mortgage conditions.', 'If you repay early for another reason, such as switching to another bank, the fee may never be higher than the lender’s real loss. Most lenders let you repay at least 10% of the original loan each year without a fee.'] },
                { title: 'Tax on a profit', text: ['You pay no income tax on the profit when you sell your main home. If you buy again within 3 years, the surplus does limit the interest you can deduct.'] },
                { title: 'With or without interest?', text: ['Interest is the price of living there with borrowed money, much as rent is. If you would have paid rent otherwise, enter that rent in the calculator for a fairer comparison.', 'Upkeep, insurance, renovation and municipal taxes are not included.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Je huis na enkele jaren verkopen: welke prijs heb je nodig?',
            intro: `Je kocht voor ${e(price)} met een lening van ${e(loan)} tegen ${percent(EXAMPLE.rate / 100, 'nl')}, en betaalde 2% overdrachtsbelasting. Bij deze prijzen krijg je alles terug.`,
            sections: [
                { title: 'De prijs die je nodig hebt, per jaar', table: saleTable('nl', 'Verkoopprijs zonder verlies', ['Verkoop na', 'Betaalde rente', 'Zonder rente', 'Met rente, netto'], (n) => `${n} jaar`) },
                { title: 'Wat moet de prijs dekken?', list: ['De prijs die je betaalde en alle kosten koper.', `De verkoopmakelaar. We rekenen 1,5% van je aankoopprijs plus btw, ${e(sellingCosts)}. Makelaars bepalen zelf hun tarief, meestal 1% tot 2% plus btw.`, 'In de laatste kolom: de rente, min de belasting die je bespaarde.'] },
                { title: 'Boeterente', text: ['Bij verkoop en verhuizing vragen geldverstrekkers meestal geen vergoeding. Daarom rekenen we die niet. Kijk dit na in je hypotheekvoorwaarden.', 'Los je om een andere reden vervroegd af, bijvoorbeeld bij oversluiten, dan mag de vergoeding nooit hoger zijn dan het echte nadeel van de geldverstrekker. Bij de meeste geldverstrekkers mag je elk jaar minstens 10% van de oorspronkelijke lening zonder vergoeding aflossen.'] },
                { title: 'Belasting op winst', text: ['Verkoop je je hoofdverblijf, dan betaal je geen inkomstenbelasting over de winst. Koop je binnen 3 jaar opnieuw, dan beperkt de overwaarde wel de rente die je mag aftrekken.'] },
                { title: 'Met of zonder rente?', text: ['Rente is de prijs om er met geleend geld te wonen, net zoals huur. Had je anders huur betaald? Vul die huur dan in de rekenmodule in voor een eerlijkere vergelijking.', 'Onderhoud, verzekeringen, verbouwing en gemeentelijke belastingen zijn niet meegerekend.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Revendre votre logement aux Pays-Bas après quelques années : à quel prix ?',
            intro: `Vous avez acheté à ${e(price)} avec un prêt de ${e(loan)} à ${percent(EXAMPLE.rate / 100, 'fr')}, et payé 2 % de droits de mutation. À ces prix, vous récupérez tout.`,
            sections: [
                { title: 'Le prix nécessaire, année par année', table: saleTable('fr', 'Prix de vente sans perte', ['Vente après', 'Intérêts payés', 'Sans intérêts', 'Avec intérêts, après impôt'], (n) => `${n} ${n === 1 ? 'an' : 'ans'}`) },
                { title: 'Ce que le prix doit couvrir', list: ['Le prix payé et tous les frais d’achat.', `L’agent immobilier. Nous comptons 1,5 % du prix d’achat plus TVA, soit ${e(sellingCosts)}. Les agents fixent leur tarif, en général 1 % à 2 % plus TVA.`, 'Dans la dernière colonne : les intérêts, moins l’impôt économisé.'] },
                { title: 'Indemnité de remboursement anticipé', text: ['En cas de vente et de déménagement, les prêteurs ne demandent généralement pas d’indemnité. Nous n’en comptons donc pas. Vérifiez les conditions de votre prêt.', 'Si vous remboursez plus tôt pour une autre raison, par exemple pour changer de banque, l’indemnité ne peut jamais dépasser la perte réelle du prêteur. La plupart des prêteurs permettent de rembourser chaque année au moins 10 % du prêt initial sans indemnité.'] },
                { title: 'Impôt sur un gain', text: ['Vous ne payez pas d’impôt sur le revenu sur le gain quand vous vendez votre résidence principale. Si vous rachetez dans les 3 ans, l’excédent limite toutefois les intérêts déductibles.'] },
                { title: 'Avec ou sans intérêts ?', text: ['Les intérêts sont le prix pour y habiter avec de l’argent emprunté, un peu comme un loyer. Si vous auriez payé un loyer, indiquez-le dans le calculateur pour une comparaison plus juste.', 'L’entretien, les assurances, les rénovations et les taxes communales ne sont pas compris.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Wohnung in den Niederlanden nach einigen Jahren verkaufen: Welchen Preis brauchen Sie?',
            intro: `Sie kauften für ${e(price)} mit einem Kredit von ${e(loan)} zu ${percent(EXAMPLE.rate / 100, 'de')} und zahlten 2 % Grunderwerbsteuer. Bei diesen Preisen erhalten Sie alles zurück.`,
            sections: [
                { title: 'Der nötige Preis, Jahr für Jahr', table: saleTable('de', 'Verkaufspreis ohne Verlust', ['Verkauf nach', 'Gezahlte Zinsen', 'Ohne Zinsen', 'Mit Zinsen, nach Steuern'], (n) => `${n} ${n === 1 ? 'Jahr' : 'Jahren'}`) },
                { title: 'Was der Preis decken muss', list: ['Den gezahlten Preis und alle Kaufnebenkosten.', `Den Makler. Wir rechnen 1,5 % des Kaufpreises plus MwSt., ${e(sellingCosts)}. Makler legen ihr Honorar selbst fest, meist 1 % bis 2 % plus MwSt.`, 'In der letzten Spalte: die Zinsen, abzüglich der gesparten Steuer.'] },
                { title: 'Vorfälligkeitsentschädigung', text: ['Bei Verkauf und Umzug verlangen Kreditgeber meist keine Entschädigung. Deshalb rechnen wir keine. Prüfen Sie das in Ihren Kreditbedingungen.', 'Tilgen Sie aus einem anderen Grund vorzeitig, zum Beispiel beim Wechsel der Bank, darf die Entschädigung nie höher sein als der wirkliche Verlust des Kreditgebers. Bei den meisten Kreditgebern dürfen Sie jedes Jahr mindestens 10 % des ursprünglichen Kredits ohne Entschädigung tilgen.'] },
                { title: 'Steuer auf einen Gewinn', text: ['Beim Verkauf Ihres Hauptwohnsitzes zahlen Sie keine Einkommensteuer auf den Gewinn. Kaufen Sie innerhalb von 3 Jahren wieder, begrenzt der Überschuss aber die abziehbaren Zinsen.'] },
                { title: 'Mit oder ohne Zinsen?', text: ['Zinsen sind der Preis dafür, mit geliehenem Geld dort zu wohnen, ähnlich wie Miete. Hätten Sie sonst Miete gezahlt, tragen Sie diese im Rechner ein, um fairer zu vergleichen.', 'Unterhalt, Versicherungen, Renovierung und Gemeindesteuern sind nicht enthalten.'] },
            ],
        }),
    },
}
