// The guides. Amounts in the tables and examples come from the calculator's own rules, so they cannot differ from it.
// Rates and conditions in the sentences are written by hand: check them when a rule in rules.js changes.
// test/texts.test.js fails when a new rate is missing from the text.
import { BE_RULES, earlyRepaymentFee, mortgageDeedCosts, purchaseDeedCosts, registrationDuty } from './rules.js'
import { belgianMonthlyRate, breakEven, instalment, repaymentTable } from '../../mortgage.js'
import { euro, euroCents, percent } from '../../format.js'

const EXAMPLE = { price: 300000, loan: 270000, rate: 2.57, years: 20, date: '2027-01-01', adminFee: 350, sellingCosts: 1000 }

const OWN = ['flandersOwnHome', 'brusselsOwnHome', 'walloniaOwnHome']
const OTHER = ['flandersOther', 'brusselsOther', 'walloniaOther']
const duty = (regime, price, date = EXAMPLE.date) => registrationDuty(regime, price, date)

const REGIONS = {
    en: ['Flanders', 'Brussels', 'Wallonia'],
    nl: ['Vlaanderen', 'Brussel', 'Wallonië'],
    fr: ['Flandre', 'Bruxelles', 'Wallonie'],
    de: ['Flandern', 'Brüssel', 'Wallonie'],
}

function dutyTable(lang, caption, first) {
    const [flanders, brussels, wallonia] = REGIONS[lang]
    return {
        caption,
        head: [first, `${flanders} 2026`, `${flanders} 2027`, brussels, wallonia],
        rows: [200000, 300000, 400000, 500000, 700000].map((price) => [
            price,
            duty('flandersOwnHome', price, '2026-12-31'),
            ...OWN.map((regime) => duty(regime, price)),
        ].map((v) => euro(v, lang))),
    }
}

function costTable(lang, caption, labels) {
    const { price, loan, adminFee } = EXAMPLE
    const deed = purchaseDeedCosts(price, true), credit = mortgageDeedCosts(loan, true)
    const lines = [
        OWN.map((regime) => duty(regime, price)),
        OWN.map(() => deed),
        OWN.map(() => credit),
        OWN.map(() => adminFee),
    ]
    const total = OWN.map((_, i) => lines.reduce((sum, line) => sum + line[i], 0))
    return {
        caption,
        head: ['', ...REGIONS[lang]],
        rows: [...lines, total, total.map((v) => v + price - loan)].map((line, i) => [labels[i], ...line.map((v) => euro(v, lang))]),
        strongFrom: lines.length,
    }
}

const monthlyRate = belgianMonthlyRate(EXAMPLE.rate)
const months = EXAMPLE.years * 12
const saleAt = (years) => breakEven({
    price: EXAMPLE.price,
    buyingCosts: duty('flandersOwnHome', EXAMPLE.price) + purchaseDeedCosts(EXAMPLE.price, true) + mortgageDeedCosts(EXAMPLE.loan, true) + EXAMPLE.adminFee,
    sellingCosts: EXAMPLE.sellingCosts,
    table: repaymentTable(EXAMPLE.loan, monthlyRate, months),
    penaltyOn: (balance) => earlyRepaymentFee({ balance, monthlyRate }),
    years,
    rentSaved: 0,
})

const saleTable = (lang, caption, head, years) => ({
    caption,
    head,
    rows: [1, 2, 3, 5, 10].map((n) => {
        const sale = saleAt(n)
        return [years(n), ...[sale.interest, sale.withoutInterest, sale.withInterest].map((v) => euro(v, lang))]
    }),
})

const { registration, deeds, notaryFees, earlyRepayment } = BE_RULES
const SOURCES = {
    flanders2027: ['Vlaamse Codex, art. 2.9.4.2.11 (2027)', 'https://codex.opendata.api.vlaanderen.be/api/WetgevingArtikelVersie/1555788'],
    flanders: ['Vlaams Parlement', registration.flandersOwnHome.source],
    brussels: ['be.brussels', registration.brusselsOwnHome.source],
    wallonia: ['notaire.be', registration.walloniaOwnHome.source],
    deeds: ['notaire.be', deeds.source],
    fees: ['Tariefbesluit / Arrêté tarifaire 2026 (PDF)', notaryFees.source],
    early: ['Wikifin (FSMA)', earlyRepayment.source],
}

const { price, loan } = EXAMPLE
const payment = instalment(loan, monthlyRate, months)
const flanders2026 = duty('flandersOwnHome', price, '2026-12-31')
const flanders2027 = duty('flandersOwnHome', price)
const cap = registration.brusselsOwnHome.versions[0].exemptMaxPrice
const brusselsAtCap = duty('brusselsOwnHome', cap), brusselsAboveCap = duty('brusselsOwnHome', cap + 1)
const { modest } = registration.flandersOwnHome
const inscription = deeds.loan.inscriptionFee
const inscriptionLoan = inscription.upTo / (1 + deeds.loan.accessories)

export const guides = {
    duties: {
        sources: [SOURCES.flanders2027, SOURCES.flanders, SOURCES.brussels, SOURCES.wallonia],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Registration duties in Belgium in 2027',
            intro: `When you buy an existing home in Belgium, you pay registration duties to your region. For your only own home, the rate is 3% in Flanders from 1 January 2027, 3% in Wallonia, and 12.5% in Brussels with the first ${e(200000)} exempt.`,
            sections: [
                { title: 'What you pay for your only own home', table: dutyTable('en', 'Registration duties by price and region', 'Price') },
                {
                    title: 'Flanders: from 2% to 3% on 1 January 2027',
                    text: [
                        `The date of your sales agreement (compromis) decides. Sign before 1 January 2027 and you pay 2%, even if the deed follows in 2027. From 1 January you pay 3%. On a home of ${e(price)} that is ${e(flanders2027)} instead of ${e(flanders2026)}.`,
                        'If you and the seller only signed mutual options to buy and sell, the date of the deed counts instead.',
                        `A modest home gets a reduction of ${e(modest.reduction)}. The price may be at most ${e(modest.maxPrice)}, or ${e(modest.maxPriceCoreCity)} in a core city or the Flemish periphery of Brussels.`,
                    ],
                    conditions: ['You buy as a private person and buy the whole home in full ownership.', 'You own no other home or building land in full, or you sell it within two years of the deed.', 'You register your address there within three years of the deed and keep it for at least one year.'],
                },
                {
                    title: 'Brussels: 12.5%, with an exemption',
                    text: [`You pay nothing on the first ${e(200000)}, if the price including charges is at most ${e(cap)}. Above that price the exemption is lost completely: the duty goes from ${e(brusselsAtCap)} to ${e(brusselsAboveCap)}.`],
                    conditions: ['You own no other home in full, or you sell it within two years.', 'You move in within three years and stay for five years without a break. If you leave earlier, you repay a part.'],
                },
                {
                    title: 'Wallonia: 3%',
                    conditions: ['You own no other home in full, or you commit to selling it within three years.', 'You move in within three years, or within five years for building land and new builds.', 'You stay for at least three years.'],
                },
                { title: 'Second home or investment', text: [`The normal rate is 12% in Flanders and 12.5% in Brussels and Wallonia. On ${e(price)}, that is ${OTHER.map((r) => e(duty(r, price))).join(', ')} in that order.`] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Registratierechten in 2027 in Vlaanderen, Brussel en Wallonië',
            intro: `Koop je een bestaande woning in België, dan betaal je registratierechten aan je gewest. Voor je enige eigen woning is dat 3% in Vlaanderen vanaf 1 januari 2027, 3% in Wallonië, en 12,5% in Brussel met een vrijstelling op de eerste ${e(200000)}.`,
            sections: [
                { title: 'Wat betaal je voor je enige eigen woning?', table: dutyTable('nl', 'Registratierechten per prijs en gewest', 'Prijs') },
                {
                    title: 'Vlaanderen: van 2% naar 3% op 1 januari 2027',
                    text: [
                        `De datum van je compromis is bepalend. Teken je vóór 1 januari 2027, dan betaal je 2%, ook als de akte pas in 2027 volgt. Vanaf 1 januari betaal je 3%. Voor een woning van ${e(price)} is dat ${e(flanders2027)} in plaats van ${e(flanders2026)}.`,
                        'Hebben jij en de verkoper alleen wederzijdse aan- en verkoopopties getekend? Dan telt de datum van de akte.',
                        `Voor een bescheiden woning krijg je een vermindering van ${e(modest.reduction)}. De prijs is dan maximaal ${e(modest.maxPrice)}, of ${e(modest.maxPriceCoreCity)} in een kernstad of de Vlaamse Rand rond Brussel.`,
                    ],
                    conditions: ['Je koopt als natuurlijke persoon de hele woning in volle eigendom.', 'Je hebt geen andere woning of bouwgrond volledig in volle eigendom, of je verkoopt die binnen twee jaar na de akte.', 'Je schrijft je binnen drie jaar na de akte in op het adres en blijft er minstens één jaar ingeschreven.'],
                },
                {
                    title: 'Brussel: 12,5% met abattement',
                    text: [`Op de eerste ${e(200000)} betaal je niets, als de prijs inclusief lasten hoogstens ${e(cap)} is. Daarboven vervalt het abattement volledig: de belasting stijgt dan van ${e(brusselsAtCap)} naar ${e(brusselsAboveCap)}.`],
                    conditions: ['Je hebt geen andere woning volledig in volle eigendom, of je verkoopt die binnen twee jaar.', 'Je gaat er binnen drie jaar wonen en blijft er vijf jaar zonder onderbreking. Vertrek je vroeger, dan betaal je een deel terug.'],
                },
                {
                    title: 'Wallonië: 3%',
                    conditions: ['Je hebt geen andere woning volledig in volle eigendom, of je verbindt je ertoe die binnen drie jaar te verkopen.', 'Je gaat er binnen drie jaar wonen, of binnen vijf jaar bij bouwgrond en nieuwbouw.', 'Je blijft er minstens drie jaar wonen.'],
                },
                { title: 'Tweede woning of investering', text: [`Het gewone tarief is 12% in Vlaanderen en 12,5% in Brussel en Wallonië. Op ${e(price)} is dat, in die volgorde, ${OTHER.map((r) => e(duty(r, price))).join(', ')}.`] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Droits d’enregistrement en 2027 à Bruxelles, en Wallonie et en Flandre',
            intro: `À l’achat d’un logement existant en Belgique, vous payez des droits d’enregistrement à votre région. Pour votre habitation propre et unique, le taux est de 3 % en Wallonie, de 3 % en Flandre à partir du 1er janvier 2027, et de 12,5 % à Bruxelles avec un abattement sur les premiers ${e(200000)}.`,
            sections: [
                { title: 'Combien payez-vous pour votre habitation propre et unique ?', table: dutyTable('fr', 'Droits d’enregistrement par prix et par région', 'Prix') },
                {
                    title: 'Wallonie : 3 %',
                    conditions: ['Vous ne possédez pas d’autre logement en totalité et en pleine propriété, ou vous vous engagez à le vendre dans les trois ans.', 'Vous y emménagez dans les trois ans, ou dans les cinq ans pour un terrain à bâtir ou une construction neuve.', 'Vous y habitez au moins trois ans.'],
                },
                {
                    title: 'Bruxelles : 12,5 % avec abattement',
                    text: [`Vous ne payez rien sur les premiers ${e(200000)}, si le prix charges comprises ne dépasse pas ${e(cap)}. Au-delà, l’abattement est entièrement perdu : les droits passent de ${e(brusselsAtCap)} à ${e(brusselsAboveCap)}.`],
                    conditions: ['Vous ne possédez pas d’autre logement en totalité et en pleine propriété, ou vous le vendez dans les deux ans.', 'Vous y emménagez dans les trois ans et y restez cinq ans sans interruption. Si vous partez plus tôt, vous remboursez une partie.'],
                },
                {
                    title: 'Flandre : de 2 % à 3 % le 1er janvier 2027',
                    text: [
                        `C’est la date du compromis qui compte. Signé avant le 1er janvier 2027, il donne droit au taux de 2 %, même si l’acte suit en 2027. À partir du 1er janvier, vous payez 3 %. Pour un logement de ${e(price)}, cela fait ${e(flanders2027)} au lieu de ${e(flanders2026)}.`,
                        'Si vous et le vendeur avez seulement signé des options d’achat et de vente réciproques, c’est la date de l’acte qui compte.',
                        `Une habitation modeste donne droit à une réduction de ${e(modest.reduction)}. Le prix ne peut pas dépasser ${e(modest.maxPrice)}, ou ${e(modest.maxPriceCoreCity)} dans une ville-centre ou en périphérie flamande de Bruxelles.`,
                    ],
                    conditions: ['Vous achetez en tant que personne physique la totalité du logement en pleine propriété.', 'Vous ne possédez pas d’autre logement ni terrain à bâtir en totalité et en pleine propriété, ou vous le vendez dans les deux ans suivant l’acte.', 'Vous vous domiciliez à l’adresse dans les trois ans suivant l’acte et y restez domicilié au moins un an.'],
                },
                { title: 'Seconde résidence ou investissement', text: [`Le taux normal est de 12 % en Flandre et de 12,5 % à Bruxelles et en Wallonie. Sur ${e(price)}, cela fait, dans cet ordre, ${OTHER.map((r) => e(duty(r, price))).join(', ')}.`] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Registrierungsgebühren 2027 in der Wallonie, in Brüssel und in Flandern',
            intro: `Beim Kauf einer bestehenden Wohnung in Belgien zahlen Sie Registrierungsgebühren an Ihre Region. Für Ihre einzige eigene Wohnung sind das 3 % in der Wallonie, 3 % in Flandern ab dem 1. Januar 2027 und 12,5 % in Brüssel, wobei die ersten ${e(200000)} frei sind.`,
            sections: [
                { title: 'Was zahlen Sie für Ihre einzige eigene Wohnung?', table: dutyTable('de', 'Registrierungsgebühren nach Preis und Region', 'Preis') },
                {
                    title: 'Wallonie: 3 %',
                    text: ['Diese Regeln gelten auch in der Deutschsprachigen Gemeinschaft, denn sie gehört zur Wallonischen Region.'],
                    conditions: ['Sie besitzen keine andere Wohnung ganz und in Volleigentum, oder Sie verpflichten sich, sie innerhalb von drei Jahren zu verkaufen.', 'Sie ziehen innerhalb von drei Jahren ein, bei Bauland und Neubauten innerhalb von fünf Jahren.', 'Sie wohnen dort mindestens drei Jahre.'],
                },
                {
                    title: 'Brüssel: 12,5 % mit Freibetrag',
                    text: [`Auf die ersten ${e(200000)} zahlen Sie nichts, wenn der Preis einschließlich Lasten höchstens ${e(cap)} beträgt. Darüber entfällt der Freibetrag (Abattement) ganz: Die Gebühren steigen dann von ${e(brusselsAtCap)} auf ${e(brusselsAboveCap)}.`],
                    conditions: ['Sie besitzen keine andere Wohnung ganz und in Volleigentum, oder Sie verkaufen sie innerhalb von zwei Jahren.', 'Sie ziehen innerhalb von drei Jahren ein und bleiben fünf Jahre ohne Unterbrechung. Ziehen Sie früher aus, zahlen Sie einen Teil zurück.'],
                },
                {
                    title: 'Flandern: von 2 % auf 3 % am 1. Januar 2027',
                    text: [
                        `Entscheidend ist das Datum Ihres Kaufvertrags (Compromis). Unterschreiben Sie vor dem 1. Januar 2027, zahlen Sie 2 %, auch wenn die Urkunde erst 2027 folgt. Ab dem 1. Januar zahlen Sie 3 %. Bei einer Wohnung für ${e(price)} sind das ${e(flanders2027)} statt ${e(flanders2026)}.`,
                        'Haben Sie und der Verkäufer nur gegenseitige Kauf- und Verkaufsoptionen unterschrieben, zählt das Datum der Urkunde.',
                        `Für eine bescheidene Wohnung werden ${e(modest.reduction)} abgezogen. Der Preis darf dann höchstens ${e(modest.maxPrice)} betragen, oder ${e(modest.maxPriceCoreCity)} in einer Kernstadt oder im flämischen Rand um Brüssel.`,
                    ],
                    conditions: ['Sie kaufen als Privatperson die ganze Wohnung in Volleigentum.', 'Sie besitzen keine andere Wohnung und kein anderes Bauland ganz und in Volleigentum, oder Sie verkaufen es innerhalb von zwei Jahren nach der Urkunde.', 'Sie melden Ihren Wohnsitz innerhalb von drei Jahren nach der Urkunde dort an und behalten ihn mindestens ein Jahr.'],
                },
                { title: 'Zweitwohnung oder Geldanlage', text: [`Der normale Satz beträgt 12 % in Flandern und 12,5 % in Brüssel und der Wallonie. Auf ${e(price)} sind das, in dieser Reihenfolge, ${OTHER.map((r) => e(duty(r, price))).join(', ')}.`] },
            ],
        }),
    },

    costs: {
        sources: [SOURCES.deeds, SOURCES.fees, SOURCES.flanders, SOURCES.brussels, SOURCES.wallonia],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'What does buying a home in Belgium cost on top of the price?',
            intro: `You pay registration duties, a purchase deed and a mortgage deed. Banks usually lend no more than 90% of the price, so these costs come out of your own savings, together with your deposit.`,
            sections: [
                {
                    title: `Example: a home of ${e(price)} with a loan of ${e(loan)}`,
                    table: costTable('en', 'Costs for an only own home, sales agreement signed in 2027', ['Registration duties', 'Purchase deed', 'Mortgage deed', 'Bank admin fee', 'Total costs', 'With your deposit']),
                },
                { title: 'Purchase deed', text: ['The notary’s fee is fixed by law, so every notary charges the same fee for the same price. The deed also includes administrative costs, small duties and 21% VAT. For an only own home the fee is lower.'] },
                {
                    title: 'Mortgage deed',
                    text: [
                        `You pay 1% registration duty and 0.3% mortgage duty on the loan plus the bank’s extra security, usually 10% of the loan. Then come the notary’s fee and the costs of registering the mortgage.`,
                        `That last cost jumps from ${e(inscription.low)} to ${e(inscription.high)} once the secured amount passes ${e(inscription.upTo)}. With 10% extra security, this is a loan of about ${e(inscriptionLoan)}.`,
                    ],
                },
                { title: 'New homes', text: ['On a new home you usually pay 21% VAT on the building instead of registration duties. The calculator covers existing homes only.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Welke kosten betaal je bovenop de prijs van een woning?',
            intro: 'Je betaalt registratierechten, een aankoopakte en een kredietakte. Banken lenen meestal niet meer dan 90% van de prijs. Die kosten betaal je dus met eigen spaargeld, samen met je eigen inbreng.',
            sections: [
                {
                    title: `Voorbeeld: een woning van ${e(price)} met een lening van ${e(loan)}`,
                    table: costTable('nl', 'Kosten voor een enige eigen woning, compromis getekend in 2027', ['Registratierechten', 'Aankoopakte', 'Kredietakte', 'Dossierkosten bank', 'Totale kosten', 'Met je eigen inbreng']),
                },
                { title: 'Aankoopakte', text: ['Het ereloon van de notaris ligt wettelijk vast. Voor dezelfde prijs rekent elke notaris dus hetzelfde ereloon. Daar komen administratieve kosten, kleine rechten en 21% btw bij. Voor een enige eigen woning is het ereloon lager.'] },
                {
                    title: 'Kredietakte',
                    text: [
                        'Je betaalt 1% registratierecht en 0,3% hypotheekrecht op de lening plus de extra waarborg van de bank, meestal 10% van de lening. Daarbij komen het ereloon van de notaris en de kosten om de hypotheek in te schrijven.',
                        `Die laatste kost springt van ${e(inscription.low)} naar ${e(inscription.high)} zodra het gewaarborgde bedrag boven ${e(inscription.upTo)} komt. Met 10% extra waarborg is dat bij een lening van ongeveer ${e(inscriptionLoan)}.`,
                    ],
                },
                { title: 'Nieuwbouw', text: ['Voor nieuwbouw betaal je meestal 21% btw op het gebouw in plaats van registratierechten. De rekenmodule geldt alleen voor bestaande woningen.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Quels frais payez-vous en plus du prix d’un logement ?',
            intro: 'Vous payez des droits d’enregistrement, un acte d’achat et un acte de crédit. Les banques prêtent rarement plus de 90 % du prix. Ces frais sortent donc de votre épargne, en plus de votre apport.',
            sections: [
                {
                    title: `Exemple : un logement de ${e(price)} avec un crédit de ${e(loan)}`,
                    table: costTable('fr', 'Frais pour une habitation propre et unique, compromis signé en 2027', ['Droits d’enregistrement', 'Acte d’achat', 'Acte de crédit', 'Frais de dossier', 'Total des frais', 'Avec votre apport']),
                },
                { title: 'Acte d’achat', text: ['Les honoraires du notaire sont fixés par la loi : pour un même prix, tous les notaires demandent les mêmes honoraires. S’y ajoutent des frais administratifs, de petits droits et 21 % de TVA. Les honoraires sont réduits pour une habitation propre et unique.'] },
                {
                    title: 'Acte de crédit',
                    text: [
                        'Vous payez 1 % de droit d’enregistrement et 0,3 % de droit d’hypothèque sur le crédit, augmenté de la garantie supplémentaire de la banque, en général 10 % du crédit. S’y ajoutent les honoraires du notaire et les frais d’inscription de l’hypothèque.',
                        `Ces derniers passent de ${e(inscription.low)} à ${e(inscription.high)} dès que le montant garanti dépasse ${e(inscription.upTo)}. Avec 10 % de garantie supplémentaire, cela correspond à un crédit d’environ ${e(inscriptionLoan)}.`,
                    ],
                },
                { title: 'Construction neuve', text: ['Pour un logement neuf, vous payez en général 21 % de TVA sur le bâtiment au lieu des droits d’enregistrement. Le calculateur concerne uniquement les logements existants.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Welche Kosten kommen beim Wohnungskauf in Belgien zum Preis hinzu?',
            intro: 'Sie zahlen Registrierungsgebühren, eine Kaufurkunde und eine Krediturkunde. Banken finanzieren selten mehr als 90 % des Preises. Diese Kosten zahlen Sie also aus Ihrem Ersparten, zusammen mit Ihrem Eigenanteil.',
            sections: [
                {
                    title: `Beispiel: eine Wohnung für ${e(price)} mit einem Kredit von ${e(loan)}`,
                    table: costTable('de', 'Kosten für eine einzige eigene Wohnung, Kaufvertrag 2027 unterschrieben', ['Registrierungsgebühren', 'Kaufurkunde', 'Krediturkunde', 'Bearbeitungsgebühr der Bank', 'Kosten insgesamt', 'Mit Ihrem Eigenanteil']),
                },
                { title: 'Kaufurkunde', text: ['Das Honorar des Notars ist gesetzlich festgelegt: Für denselben Preis verlangt jeder Notar dasselbe Honorar. Hinzu kommen Verwaltungskosten, kleine Gebühren und 21 % MwSt. Für eine einzige eigene Wohnung ist das Honorar niedriger.'] },
                {
                    title: 'Krediturkunde',
                    text: [
                        'Sie zahlen 1 % Registrierungsgebühr und 0,3 % Hypothekengebühr auf den Kredit zuzüglich der zusätzlichen Sicherheit der Bank, meist 10 % des Kredits. Dazu kommen das Honorar des Notars und die Kosten für die Eintragung der Hypothek.',
                        `Diese letzten Kosten springen von ${e(inscription.low)} auf ${e(inscription.high)}, sobald der gesicherte Betrag ${e(inscription.upTo)} übersteigt. Mit 10 % zusätzlicher Sicherheit entspricht das einem Kredit von etwa ${e(inscriptionLoan)}.`,
                    ],
                },
                { title: 'Neubau', text: ['Bei einem Neubau zahlen Sie auf das Gebäude meist 21 % MwSt. statt Registrierungsgebühren. Der Rechner gilt nur für bestehende Wohnungen.'] },
            ],
        }),
    },

    selling: {
        sources: [SOURCES.early, SOURCES.deeds],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Selling your home after a few years: what price do you need?',
            intro: `If you sell soon after buying, the price has to cover more than the loan. In our example, a home bought for ${e(price)} must sell for ${e(saleAt(5).withInterest)} after five years to give back everything you paid.`,
            sections: [
                {
                    title: 'The price you need, year by year',
                    text: [`Example: an only own home in Flanders bought in 2027 for ${e(price)}, with a loan of ${e(loan)} over 20 years at ${percent(EXAMPLE.rate / 100, 'en')}. The monthly payment is ${euroCents(payment, 'en')}.`],
                    table: saleTable('en', 'Selling price without a loss', ['Sold after', 'Interest paid', 'Without interest', 'With interest'], (n) => `${n} ${n === 1 ? 'year' : 'years'}`),
                },
                {
                    title: 'What the price has to cover',
                    list: ['The price you paid and all buying costs: registration duties, deeds and bank fees.', 'The interest you paid until the sale.', 'The early repayment fee: at most three months of interest on the amount you repay early, if your loan contract includes it.', `The costs of selling, such as releasing the mortgage and an agent. We used ${e(EXAMPLE.sellingCosts)} without an agent. This is our estimate.`],
                },
                {
                    title: 'With or without interest?',
                    text: ['Interest is the price of living there with borrowed money, much as rent is. “Without interest” leaves it out. “With interest” counts every euro. If you would have paid rent otherwise, enter that rent in the calculator to see a fairer comparison.', 'Upkeep, insurance, renovation and property tax are not included.'],
                },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Je woning na enkele jaren verkopen: welke prijs heb je nodig?',
            intro: `Verkoop je kort na de aankoop, dan moet de prijs meer dekken dan de lening. In ons voorbeeld moet een woning van ${e(price)} na vijf jaar ${e(saleAt(5).withInterest)} opbrengen om alles terug te krijgen wat je betaalde.`,
            sections: [
                {
                    title: 'De prijs die je nodig hebt, jaar per jaar',
                    text: [`Voorbeeld: een enige eigen woning in Vlaanderen, gekocht in 2027 voor ${e(price)}, met een lening van ${e(loan)} op 20 jaar aan ${percent(EXAMPLE.rate / 100, 'nl')}. De maandlast is ${euroCents(payment, 'nl')}.`],
                    table: saleTable('nl', 'Verkoopprijs zonder verlies', ['Verkoop na', 'Betaalde intrest', 'Zonder intrest', 'Met intrest'], (n) => `${n} jaar`),
                },
                {
                    title: 'Wat moet de prijs dekken?',
                    list: ['De prijs die je betaalde en alle aankoopkosten: registratierechten, aktes en bankkosten.', 'De intresten die je tot de verkoop betaalde.', 'De wederbeleggingsvergoeding: hoogstens drie maanden intrest op het bedrag dat je vervroegd terugbetaalt, als je kredietcontract dat voorziet.', `De verkoopkosten, zoals de handlichting en een makelaar. Wij rekenden met ${e(EXAMPLE.sellingCosts)}, zonder makelaar. Dat is onze schatting.`],
                },
                {
                    title: 'Met of zonder intrest?',
                    text: ['Intrest is de prijs om er met geleend geld te wonen, net zoals huur. “Zonder intrest” laat die weg. “Met intrest” telt elke euro mee. Had je anders huur betaald? Vul die huur dan in de rekenmodule in voor een eerlijkere vergelijking.', 'Onderhoud, verzekeringen, renovatie en onroerende voorheffing zijn niet inbegrepen.'],
                },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Revendre son logement après quelques années : à quel prix ?',
            intro: `Si vous revendez peu après l’achat, le prix doit couvrir plus que le crédit. Dans notre exemple, un logement acheté ${e(price)} doit se vendre ${e(saleAt(5).withInterest)} après cinq ans pour que vous récupériez tout ce que vous avez payé.`,
            sections: [
                {
                    title: 'Le prix nécessaire, année par année',
                    text: [`Exemple : une habitation propre et unique en Flandre, achetée en 2027 pour ${e(price)}, avec un crédit de ${e(loan)} sur 20 ans à ${percent(EXAMPLE.rate / 100, 'fr')}. La mensualité est de ${euroCents(payment, 'fr')}.`],
                    table: saleTable('fr', 'Prix de vente sans perte', ['Vente après', 'Intérêts payés', 'Sans intérêts', 'Avec intérêts'], (n) => `${n} ${n === 1 ? 'an' : 'ans'}`),
                },
                {
                    title: 'Que doit couvrir le prix ?',
                    list: ['Le prix payé et tous les frais d’achat : droits d’enregistrement, actes et frais bancaires.', 'Les intérêts payés jusqu’à la vente.', 'L’indemnité de remploi : au maximum trois mois d’intérêts sur le montant remboursé anticipativement, si votre contrat de crédit la prévoit.', `Les frais de vente, comme la mainlevée et une agence. Nous avons compté ${e(EXAMPLE.sellingCosts)}, sans agence. C’est notre estimation.`],
                },
                {
                    title: 'Avec ou sans les intérêts ?',
                    text: ['Les intérêts sont le prix à payer pour habiter le logement avec de l’argent emprunté, un peu comme un loyer. « Sans intérêts » les laisse de côté. « Avec intérêts » compte chaque euro. Sans cet achat, vous paieriez un loyer ? Indiquez-le dans le calculateur pour une comparaison plus juste.', 'L’entretien, les assurances, les rénovations et le précompte immobilier ne sont pas compris.'],
                },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Die Wohnung nach einigen Jahren verkaufen: Welchen Preis brauchen Sie?',
            intro: `Verkaufen Sie kurz nach dem Kauf, muss der Preis mehr als den Kredit decken. In unserem Beispiel muss eine Wohnung, die für ${e(price)} gekauft wurde, nach fünf Jahren ${e(saleAt(5).withInterest)} einbringen, damit Sie alles zurückbekommen, was Sie bezahlt haben.`,
            sections: [
                {
                    title: 'Der nötige Preis, Jahr für Jahr',
                    text: [`Beispiel: eine einzige eigene Wohnung in Flandern, 2027 für ${e(price)} gekauft, mit einem Kredit von ${e(loan)} über 20 Jahre zu ${percent(EXAMPLE.rate / 100, 'de')}. Die Monatsrate beträgt ${euroCents(payment, 'de')}.`],
                    table: saleTable('de', 'Verkaufspreis ohne Verlust', ['Verkauf nach', 'Gezahlte Zinsen', 'Ohne Zinsen', 'Mit Zinsen'], (n) => `${n} ${n === 1 ? 'Jahr' : 'Jahren'}`),
                },
                {
                    title: 'Was muss der Preis decken?',
                    list: ['Den Kaufpreis und alle Kaufkosten: Registrierungsgebühren, Urkunden und Bankkosten.', 'Die Zinsen, die Sie bis zum Verkauf gezahlt haben.', 'Die Wiederanlageentschädigung: höchstens drei Monate Zinsen auf den Betrag, den Sie vorzeitig zurückzahlen, wenn Ihr Kreditvertrag sie vorsieht.', `Die Verkaufskosten, etwa für die Löschung der Hypothek und einen Makler. Wir haben mit ${e(EXAMPLE.sellingCosts)} ohne Makler gerechnet. Das ist unsere Schätzung.`],
                },
                {
                    title: 'Mit oder ohne Zinsen?',
                    text: ['Zinsen sind der Preis dafür, mit geliehenem Geld zu wohnen, ähnlich wie eine Miete. „Ohne Zinsen“ lässt sie weg. „Mit Zinsen“ zählt jeden Euro. Hätten Sie sonst Miete gezahlt? Dann tragen Sie diese Miete im Rechner ein, um fairer zu vergleichen.', 'Unterhalt, Versicherungen, Renovierung und Immobiliensteuervorabzug sind nicht enthalten.'],
                },
            ],
        }),
    },
}
