// The guides about Germany. Amounts in the tables and examples come from the calculator's own rules, so they cannot differ from it.
// Rates and conditions in the sentences are written by hand: check them when a rule in rules.js changes.
import {
    DE_RULES, ESTIMATES, chargeDeed, earlyRepaymentFee, hesseGrant, maxLoanByIncome, priceBeforeGainTax, purchaseDeed, releaseCost, sum, transferTax,
} from './rules.js'
import { breakEven, fixedPeriodTable } from '../../mortgage.js'
import { euro, euroCents, percent } from '../../format.js'

// Rate: new home loans with a rate fixed for 5 to 10 years cost 4.03% in October 2026 (effective rate), which is 3.96% before monthly compounding:
// https://api.statistiken.bundesbank.de/rest/download/BBIM1/M.DE.B.A2C.O.R.A.2250.EUR.N
// First repayment and fixed period: averages of the broker Dr. Klein in the summer of 2026, 1.91% and 10 years and 5 months:
// https://www.drklein.de/durchschnittlicher-tilgungssatz-auf-rekordtief.html
export const EXAMPLE = {
    price: 400000, loan: 320000, rate: 3.96, startRepayment: 2, fixedYears: 10,
    sellingCosts: Math.round((400000 * ESTIMATES.agent.share) / 100), state: 'NW', income: 4500,
}

const { price, loan, rate, startRepayment, fixedYears, sellingCosts, state: code } = EXAMPLE
const plan = (changes = {}) => fixedPeriodTable(changes.loan ?? loan, { rate, startRepayment, fixedMonths: (changes.fixedYears ?? fixedYears) * 12, laterRate: rate, ...changes })
const table = plan()
const payment = table[0].payment
const owed = table[fixedYears * 12 - 1].balance
const years = (rows) => Math.ceil(rows.length / 12)
const agent = (value) => (value * ESTIMATES.agent.share) / 100

function costTable(lang, caption, head, labels) {
    const lines = [['BY', 'NW'].map((id) => transferTax(price, id)), ...[sum(purchaseDeed(price)), agent(price), sum(chargeDeed(loan))].map((v) => [v, v])]
    const total = [0, 1].map((i) => lines.reduce((all, line) => all + line[i], 0))
    return {
        caption,
        head,
        rows: [...lines, total, total.map((v) => v + price - loan)].map((line, i) => [labels[i], ...line.map((v) => euro(v, lang))]),
        strongFrom: lines.length,
    }
}

const stateTable = (lang, caption, head) => ({
    caption,
    head,
    rows: DE_RULES.transferTax.states.map(([id, name, share]) => [name, percent(share / 100, lang), euro(transferTax(price, id), lang)]),
})

const deedTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [200000, 300000, 400000, 500000, 750000].map((v) => [v, sum(purchaseDeed(v)), sum(chargeDeed(v * 0.8))].map((n) => euro(n, lang))),
})

const repaymentTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [1, 2, 3, 4].map((share) => {
        const rows = plan({ startRepayment: share })
        return [percent(share / 100, lang), euro(rows[0].payment, lang), euro(rows[119].balance, lang), String(years(rows))]
    }),
})

const laterTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [2, 4, 6, 8].map((laterRate) => {
        const later = plan({ laterRate })[fixedYears * 12].payment
        return [percent(laterRate / 100, lang), euro(later, lang), `${later >= payment ? '+' : '−'}${euro(Math.abs(later - payment), lang)}`]
    }),
})

const INCOME_RATES = [3.5, 4, 4.5]
const incomeTable = (lang, caption, first) => ({
    caption,
    head: [first, ...INCOME_RATES.map((v) => percent(v / 100, lang))],
    rows: [2500, 3500, 4500, 6000, 8000].map((income) => [income, ...INCOME_RATES.map((v) => maxLoanByIncome({ income, rate: v, startRepayment }))].map((v) => euro(v, lang))),
})
const EXTRA = 5000
const withExtra = plan({ extra: EXTRA })[fixedYears * 12 - 1].balance

const { amounts, income: familyIncome, incomePerChild } = DE_RULES.familyLoan
const familyTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [1, 2, 3, 4].map((children) => [String(children), euro(familyIncome + incomePerChild * (children - 1), lang), euro(amounts[Math.min(children, 3) - 1], lang)]),
})
const hesseTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [[250000, 1, 0], [250000, 2, 1], [400000, 2, 0], [400000, 2, 2]].map(([value, buyers, children]) => [euro(value, lang), `${buyers} + ${children}`, euro(transferTax(value, 'HE'), lang), euro(hesseGrant({ price: value, buyers, children }), lang)]),
})

const purchaseCosts = transferTax(price, code) + sum(purchaseDeed(price)) + agent(price)
const charge = (soldAfter, shift = 0) => earlyRepaymentFee({ table, fixedYears, years: soldAfter, shift })
const saleAt = (soldAfter, { ownHome = true } = {}) => breakEven({
    price,
    buyingCosts: purchaseCosts + sum(chargeDeed(loan)),
    sellingCosts: sellingCosts + releaseCost(loan),
    table,
    penaltyOn: () => charge(soldAfter),
    years: soldAfter,
    beforeTax: ownHome ? undefined : (needed) => priceBeforeGainTax(needed, {
        price, buyingCosts: purchaseCosts, sellingCosts: sellingCosts + releaseCost(loan) + charge(soldAfter),
        buildingShare: ESTIMATES.buildingShare, taxRate: ESTIMATES.taxRate, years: soldAfter,
    }),
})
const saleTable = (lang, caption, head, name) => ({
    caption,
    head,
    rows: [1, 2, 5, 10].map((n) => {
        const sale = saleAt(n)
        return [name(n), ...[sale.interest, sale.withoutInterest, sale.withInterest].map((v) => euro(v, lang))]
    }),
})
const chargeTable = (lang, caption, head, name) => ({
    caption,
    head,
    rows: [2, 5, 8].map((n) => [name(n), ...[0, -1, -2].map((shift) => euro(charge(n, shift), lang))]),
})

const SOURCES = {
    tax: ['Finanztip, Grunderwerbsteuer', DE_RULES.transferTax.source],
    taxLaw: ['§ 11 GrEStG', DE_RULES.transferTax.lawSource],
    fees: ['GNotKG, Tabelle B', DE_RULES.fees.source],
    feeList: ['GNotKG, Kostenverzeichnis', DE_RULES.fees.listSource],
    agentLaw: ['§ 656c BGB', DE_RULES.agent.source],
    agent: ['Haufe, Maklerprovision', ESTIMATES.agent.source],
    notice: ['§ 489 BGB', DE_RULES.loan.source],
    charge: ['§ 502 BGB', DE_RULES.loan.feeSource],
    rate: ['Bundesbank, Zinssätze', 'https://www.bundesbank.de/de/statistiken/geld-und-kapitalmaerkte/zinssaetze-und-renditen'],
    average: ['Dr. Klein, Tilgungssatz', 'https://www.drklein.de/durchschnittlicher-tilgungssatz-auf-rekordtief.html'],
    income: ['Verbraucherzentrale', ESTIMATES.lending.source],
    family: ['KfW 308', DE_RULES.familyLoan.source],
    familyRate: ['BMWSB, Jung kauft Alt', 'https://www.bmwsb.bund.de/SharedDocs/pressemitteilungen/DE/2026/07/Verbesserte-F%C3%B6rderbedingungen-f%C3%BCr-Jung-kauft-Alt.html'],
    owner: ['KfW 124', DE_RULES.ownerLoan.source],
    hesse: ['Hessengeld (PDF)', DE_RULES.hesse.source],
    bonds: ['Bundesbank, Pfandbriefe', ESTIMATES.bondYields.source],
    method: ['Verbraucherzentralen, Vorfälligkeitsentschädigung (PDF)', ESTIMATES.saved.source],
    gain: ['§ 23 EStG', DE_RULES.gain.source],
    divorce: ['Jahressteuergesetz 2026', 'https://www.recht.bund.de/bgbl/1/2026/408/regelungstext.pdf?__blob=publicationFile&v=1'],
}

export const guides = {
    costs: {
        sources: [SOURCES.tax, SOURCES.taxLaw, SOURCES.fees, SOURCES.feeList, SOURCES.agentLaw, SOURCES.agent],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'What does buying a home in Germany cost on top of the price?',
            intro: 'With an agent, count on about 8% to 12% of the price. The largest part is transfer tax, and that depends on the state. Banks usually want you to pay these costs yourself.',
            sections: [
                { title: `Example: a home of ${e(price)} with a loan of ${e(loan)}`, table: costTable('en', 'Buying costs in the cheapest and in the most expensive states', ['', 'Bavaria', 'North Rhine-Westphalia'], ['Transfer tax', 'Notary and land registry, purchase', 'Agent, 3.57% (usual share)', 'Notary and land registry, loan', 'Total costs', 'With your own money for the price']) },
                { title: 'Transfer tax in each state', text: ['The rate on the day you sign at the notary counts. The tax office sends a bill, and you become the owner only after you paid it. Germany has no lower rate for a first home.', 'We found no state that has decided on a new rate for 2027. In North Rhine-Westphalia, parliament is discussing a proposal for 5%, but it was not adopted when we last read about it, in December 2026.'], table: stateTable('en', `Grunderwerbsteuer on ${e(price)}`, ['State', 'Rate', 'Tax']) },
                { title: 'How to pay less tax', text: ['Movable things such as a fitted kitchen or furniture are not taxed. The contract must name each item with a realistic value.', 'You also pay no transfer tax if you buy from your spouse, your parents or your children.'] },
                { title: 'Notary and land registry follow the law', text: ['Every notary charges the same fees. They depend only on the price and on the amount of the loan. The amounts below include VAT and the usual steps, from the contract to your name in the register.'], table: deedTable('en', 'Notary and land registry, with a loan of 80% of the price', ['Price', 'For the purchase', 'For the loan']) },
                { title: 'The agent', text: ['For a flat or a single-family house, you never pay more than the seller when the seller hired the agent or when the agent works for both. A study in 2023 found that buyers paid 3.57% in most states, VAT included, and a little less in Hesse, Lower Saxony, Thuringia and Schleswig-Holstein. You can negotiate.', 'Without an agent, this cost disappears.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Welke kosten komen in Duitsland bovenop de prijs van een woning?',
            intro: 'Reken met een makelaar op ongeveer 8% tot 12% van de prijs. Het grootste deel is overdrachtsbelasting, en die hangt af van de deelstaat. Banken willen meestal dat je deze kosten zelf betaalt.',
            sections: [
                { title: `Voorbeeld: een woning van ${e(price)} met een lening van ${e(loan)}`, table: costTable('nl', 'Aankoopkosten in de goedkoopste en de duurste deelstaten', ['', 'Beieren', 'Noordrijn-Westfalen'], ['Overdrachtsbelasting', 'Notaris en grondregister, aankoop', 'Makelaar, 3,57% (gebruikelijk deel)', 'Notaris en grondregister, lening', 'Totale kosten', 'Met je eigen geld voor de prijs']) },
                { title: 'Overdrachtsbelasting per deelstaat', text: ['Het tarief op de dag dat je bij de notaris tekent, telt. De belastingdienst stuurt een rekening, en pas nadat je die hebt betaald, word je eigenaar. Duitsland heeft geen lager tarief voor een eerste woning.', 'We vonden geen deelstaat die een nieuw tarief voor 2027 heeft beslist. In Noordrijn-Westfalen bespreekt het parlement een voorstel voor 5%, maar het was niet aangenomen toen we er in december 2026 voor het laatst over lazen.'], table: stateTable('nl', `Grunderwerbsteuer op ${e(price)}`, ['Deelstaat', 'Tarief', 'Belasting']) },
                { title: 'Zo betaal je minder belasting', text: ['Losse zaken zoals een inbouwkeuken of meubels zijn niet belast. Het contract moet elk stuk noemen, met een realistische waarde.', 'Je betaalt ook geen overdrachtsbelasting als je koopt van je echtgenoot, je ouders of je kinderen.'] },
                { title: 'Notaris en grondregister volgen de wet', text: ['Elke notaris rekent dezelfde bedragen. Ze hangen alleen af van de prijs en van het bedrag van de lening. De bedragen hieronder zijn inclusief btw en de gewone stappen, van het contract tot je naam in het register.'], table: deedTable('nl', 'Notaris en grondregister, met een lening van 80% van de prijs', ['Prijs', 'Voor de aankoop', 'Voor de lening']) },
                { title: 'De makelaar', text: ['Voor een appartement of eengezinswoning betaal je nooit meer dan de verkoper, als de verkoper de makelaar inschakelde of als de makelaar voor beiden werkt. Volgens een studie uit 2023 betaalden kopers in de meeste deelstaten 3,57%, inclusief btw, en iets minder in Hessen, Nedersaksen, Thüringen en Sleeswijk-Holstein. Je kunt onderhandelen.', 'Zonder makelaar vallen deze kosten weg.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Quels frais s’ajoutent au prix d’un logement en Allemagne ?',
            intro: 'Avec une agence, comptez environ 8 % à 12 % du prix. La plus grande part est la taxe d’achat, qui dépend du Land. Les banques veulent en général que vous payiez ces frais vous-même.',
            sections: [
                { title: `Exemple : un logement de ${e(price)} avec un prêt de ${e(loan)}`, table: costTable('fr', 'Frais d’achat dans les Länder les moins chers et les plus chers', ['', 'Bavière', 'Rhénanie-du-Nord-Westphalie'], ['Taxe d’achat', 'Notaire et registre foncier, achat', 'Agence, 3,57 % (part habituelle)', 'Notaire et registre foncier, prêt', 'Total des frais', 'Avec votre apport pour le prix']) },
                { title: 'La taxe d’achat dans chaque Land', text: ['C’est le taux du jour de la signature chez le notaire qui compte. L’administration fiscale envoie un avis, et vous ne devenez propriétaire qu’après l’avoir payé. L’Allemagne n’a pas de taux réduit pour un premier logement.', 'Nous n’avons trouvé aucun Land qui ait décidé d’un nouveau taux pour 2027. En Rhénanie-du-Nord-Westphalie, le parlement examine une proposition à 5 %, mais elle n’était pas adoptée à notre dernière lecture, en décembre 2026.'], table: stateTable('fr', `Grunderwerbsteuer sur ${e(price)}`, ['Land', 'Taux', 'Taxe']) },
                { title: 'Comment payer moins de taxe', text: ['Les biens meubles, comme une cuisine équipée ou des meubles, ne sont pas taxés. Le contrat doit citer chaque objet avec une valeur réaliste.', 'Vous ne payez pas non plus cette taxe si vous achetez à votre conjoint, à vos parents ou à vos enfants.'] },
                { title: 'Le notaire et le registre foncier suivent la loi', text: ['Tous les notaires demandent les mêmes montants. Ils dépendent seulement du prix et du montant du prêt. Les montants ci-dessous comprennent la TVA et les étapes habituelles, du contrat à votre nom dans le registre.'], table: deedTable('fr', 'Notaire et registre foncier, avec un prêt de 80 % du prix', ['Prix', 'Pour l’achat', 'Pour le prêt']) },
                { title: 'L’agence', text: ['Pour un appartement ou une maison individuelle, vous ne payez jamais plus que le vendeur si c’est lui qui a engagé l’agence, ou si elle travaille pour les deux. Selon une étude de 2023, les acheteurs payaient 3,57 % TVA comprise dans la plupart des Länder, et un peu moins en Hesse, en Basse-Saxe, en Thuringe et dans le Schleswig-Holstein. Vous pouvez négocier.', 'Sans agence, ces frais disparaissent.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Kaufnebenkosten: Was zahlen Sie zusätzlich zum Preis?',
            intro: 'Rechnen Sie mit Makler mit etwa 8 % bis 12 % des Preises. Der größte Teil ist die Grunderwerbsteuer, und die hängt vom Bundesland ab. Banken erwarten meist, dass Sie diese Kosten selbst zahlen.',
            sections: [
                { title: `Beispiel: eine Immobilie für ${e(price)} mit einem Kredit von ${e(loan)}`, table: costTable('de', 'Nebenkosten in den günstigsten und teuersten Ländern', ['', 'Bayern', 'Nordrhein-Westfalen'], ['Grunderwerbsteuer', 'Notar und Grundbuch, Kauf', 'Makler, 3,57 % (üblicher Anteil)', 'Notar und Grundbuch, Kredit', 'Kosten insgesamt', 'Mit Ihrem Eigenanteil am Preis']) },
                { title: 'Grunderwerbsteuer je Bundesland', text: ['Es zählt der Satz am Tag des Notartermins. Das Finanzamt schickt einen Bescheid, und erst nach der Zahlung werden Sie Eigentümer. Einen niedrigeren Satz für das erste Eigenheim gibt es nicht.', 'Wir haben kein Land gefunden, das für 2027 einen neuen Satz beschlossen hat. In Nordrhein-Westfalen berät der Landtag über einen Vorschlag für 5 %. Er war nicht beschlossen, als wir im Dezember 2026 zuletzt davon lasen.'], table: stateTable('de', `Grunderwerbsteuer auf ${e(price)}`, ['Bundesland', 'Satz', 'Steuer']) },
                { title: 'So zahlen Sie weniger Steuer', text: ['Bewegliche Dinge wie Einbauküche oder Möbel werden nicht besteuert. Der Vertrag muss jedes Stück mit einem realistischen Wert nennen.', 'Sie zahlen auch keine Grunderwerbsteuer, wenn Sie von Ihrem Ehepartner, Ihren Eltern oder Ihren Kindern kaufen.'] },
                { title: 'Notar und Grundbuch stehen im Gesetz', text: ['Jeder Notar verlangt dieselben Gebühren. Sie hängen nur vom Preis und von der Höhe des Kredits ab. Die Beträge unten enthalten die MwSt. und die üblichen Schritte, vom Vertrag bis zu Ihrem Namen im Grundbuch.'], table: deedTable('de', 'Notar und Grundbuch, mit einem Kredit von 80 % des Preises', ['Preis', 'Für den Kauf', 'Für den Kredit']) },
                { title: 'Der Makler', text: ['Bei einer Wohnung oder einem Einfamilienhaus zahlen Sie nie mehr als der Verkäufer, wenn er den Makler beauftragt hat oder der Makler für beide arbeitet. Laut einer Auswertung von 2023 zahlten Käufer in den meisten Ländern 3,57 % inklusive MwSt., etwas weniger in Hessen, Niedersachsen, Thüringen und Schleswig-Holstein. Sie können verhandeln.', 'Ohne Makler fallen diese Kosten weg.'] },
            ],
        }),
    },
    borrowing: {
        sources: [SOURCES.notice, SOURCES.income, SOURCES.rate, SOURCES.average],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'How does a German home loan work?',
            intro: 'In Germany the rate is usually fixed for 10 or 15 years, but the loan takes much longer to repay. At the end of the fixed period you still owe a large amount, and you need a new rate for it.',
            sections: [
                { title: 'The first repayment sets your payment', text: [`Your payment is the interest plus a first repayment, both as a share of the loan. With a loan of ${e(loan)} at ${percent(rate / 100, 'en')} and a first repayment of 2%, you pay ${euroCents(payment, 'en')} a month. The payment stays the same, so you repay more as the interest falls.`, 'In the summer of 2026, customers of the broker Dr. Klein chose 1.91% on average, a record low.'], table: repaymentTable('en', `Loan of ${e(loan)} at ${percent(rate / 100, 'en')}`, ['First repayment', 'Monthly payment', 'Still owed after 10 years', 'Years to repay']) },
                { title: 'What if the rate is higher afterwards?', text: [`After 10 years you still owe ${e(owed)} in this example. The table shows the new payment if you keep the same end date. Can you pay the amount at 6%? If not, a longer fixed period or a higher repayment is safer.`], table: laterTable('en', 'New payment after 10 years', ['New rate', 'Per month', 'Difference']) },
                { title: 'You can always leave after ten years', text: ['Ten years after the bank has paid out the full loan, you may end it with six months’ notice. You pay no charge, even if the rate is fixed for 15 or 20 years. The bank does not have this right.'] },
                { title: 'Extra repayments', text: [`Many contracts allow 5% of the loan a year without a charge. If you repay ${e(EXTRA)} extra every year in this example, you owe ${e(withExtra)} after 10 years, instead of ${e(owed)}.`] },
                { title: 'How much can you borrow?', text: ['No law sets a limit. Many banks advise that the payment takes at most 40% of your net income, but they also look at what you have left to live on.'], table: incomeTable('en', 'Loan at 40% of the income, with a first repayment of 2%', 'Net income per month') },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Hoe werkt een Duitse hypotheek?',
            intro: 'In Duitsland staat de rente meestal 10 of 15 jaar vast, maar het duurt veel langer om de lening af te lossen. Aan het einde van de vaste periode heb je nog een grote schuld, en daarvoor heb je een nieuwe rente nodig.',
            sections: [
                { title: 'De eerste aflossing bepaalt je maandlast', text: [`Je maandlast is de rente plus een eerste aflossing, allebei als deel van de lening. Bij een lening van ${e(loan)} tegen ${percent(rate / 100, 'nl')} en een eerste aflossing van 2% betaal je ${euroCents(payment, 'nl')} per maand. Dat bedrag blijft gelijk, dus je lost meer af naarmate de rente daalt.`, 'In de zomer van 2026 kozen klanten van bemiddelaar Dr. Klein gemiddeld 1,91%, het laagste ooit.'], table: repaymentTable('nl', `Lening van ${e(loan)} tegen ${percent(rate / 100, 'nl')}`, ['Eerste aflossing', 'Maandlast', 'Schuld na 10 jaar', 'Jaren tot het einde']) },
                { title: 'Wat als de rente daarna hoger is?', text: [`Na 10 jaar is je schuld in dit voorbeeld nog ${e(owed)}. De tabel toont de nieuwe maandlast als je dezelfde einddatum houdt. Kun je het bedrag bij 6% betalen? Zo niet, dan is een langere vaste periode of een hogere aflossing veiliger.`], table: laterTable('nl', 'Nieuwe maandlast na 10 jaar', ['Nieuwe rente', 'Per maand', 'Verschil']) },
                { title: 'Na tien jaar kun je altijd weg', text: ['Tien jaar nadat de bank de hele lening heeft uitbetaald, mag je opzeggen met een termijn van zes maanden. Je betaalt geen vergoeding, ook niet als de rente 15 of 20 jaar vaststaat. De bank heeft dit recht niet.'] },
                { title: 'Extra aflossen', text: [`Veel contracten laten 5% van de lening per jaar toe zonder vergoeding. Los je in dit voorbeeld elk jaar ${e(EXTRA)} extra af, dan is je schuld na 10 jaar ${e(withExtra)} in plaats van ${e(owed)}.`] },
                { title: 'Hoeveel kun je lenen?', text: ['Geen wet bepaalt een grens. Veel banken raden aan dat de maandlast hoogstens 40% van je netto-inkomen is, maar ze kijken ook naar wat je overhoudt om van te leven.'], table: incomeTable('nl', 'Lening bij 40% van het inkomen, met een eerste aflossing van 2%', 'Netto-inkomen per maand') },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Comment fonctionne un prêt immobilier allemand ?',
            intro: 'En Allemagne, le taux est en général fixe pendant 10 ou 15 ans, mais il faut bien plus de temps pour rembourser le prêt. À la fin de la période fixe, vous devez encore une grosse somme, et il vous faut un nouveau taux.',
            sections: [
                { title: 'Le remboursement initial fixe votre mensualité', text: [`La mensualité comprend les intérêts et un remboursement initial, tous deux en pourcentage du prêt. Pour un prêt de ${e(loan)} à ${percent(rate / 100, 'fr')} avec un remboursement initial de 2 %, vous payez ${euroCents(payment, 'fr')} par mois. Ce montant ne change pas : vous remboursez donc plus quand les intérêts baissent.`, 'À l’été 2026, les clients du courtier Dr. Klein choisissaient 1,91 % en moyenne, un plancher historique.'], table: repaymentTable('fr', `Prêt de ${e(loan)} à ${percent(rate / 100, 'fr')}`, ['Remboursement initial', 'Mensualité', 'Dette après 10 ans', 'Années jusqu’à la fin']) },
                { title: 'Et si le taux est plus élevé ensuite ?', text: [`Après 10 ans, vous devez encore ${e(owed)} dans cet exemple. Le tableau montre la nouvelle mensualité si vous gardez la même date de fin. Pouvez-vous payer le montant à 6 % ? Sinon, une période fixe plus longue ou un remboursement plus élevé est plus sûr.`], table: laterTable('fr', 'Nouvelle mensualité après 10 ans', ['Nouveau taux', 'Par mois', 'Différence']) },
                { title: 'Vous pouvez toujours partir après dix ans', text: ['Dix ans après le versement complet du prêt, vous pouvez le résilier avec six mois de préavis. Vous ne payez pas d’indemnité, même si le taux est fixe pendant 15 ou 20 ans. La banque n’a pas ce droit.'] },
                { title: 'Les remboursements en plus', text: [`Beaucoup de contrats permettent de rembourser 5 % du prêt par an sans indemnité. Si vous remboursez ${e(EXTRA)} de plus chaque année dans cet exemple, vous devez ${e(withExtra)} après 10 ans, au lieu de ${e(owed)}.`] },
                { title: 'Combien pouvez-vous emprunter ?', text: ['Aucune loi ne fixe de limite. Beaucoup de banques conseillent une mensualité de 40 % des revenus nets au plus, mais elles regardent aussi ce qu’il vous reste pour vivre.'], table: incomeTable('fr', 'Prêt à 40 % des revenus, avec un remboursement initial de 2 %', 'Revenus nets par mois') },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Zinsbindung, Tilgung und Restschuld: So funktioniert der Baukredit',
            intro: 'Der Zins ist meist für 10 oder 15 Jahre fest, doch bis der Kredit abbezahlt ist, dauert es viel länger. Am Ende der Zinsbindung bleibt eine hohe Restschuld, für die Sie einen neuen Zins brauchen.',
            sections: [
                { title: 'Die anfängliche Tilgung bestimmt Ihre Rate', text: [`Die Rate besteht aus Zinsen und anfänglicher Tilgung, beides als Anteil des Kredits. Bei ${e(loan)} zu ${percent(rate / 100, 'de')} und 2 % Tilgung zahlen Sie ${euroCents(payment, 'de')} im Monat. Die Rate bleibt gleich. Weil die Zinsen sinken, tilgen Sie jeden Monat etwas mehr.`, 'Im Sommer 2026 wählten Kunden des Vermittlers Dr. Klein im Schnitt 1,91 %, so wenig wie nie.'], table: repaymentTable('de', `Kredit von ${e(loan)} zu ${percent(rate / 100, 'de')}`, ['Anfängliche Tilgung', 'Monatsrate', 'Restschuld nach 10 Jahren', 'Laufzeit in Jahren']) },
                { title: 'Was, wenn der Zins danach höher ist?', text: [`Nach 10 Jahren bleiben in diesem Beispiel ${e(owed)} Restschuld. Die Tabelle zeigt die neue Rate, wenn das Enddatum gleich bleibt. Können Sie den Betrag bei 6 % zahlen? Wenn nicht, ist eine längere Zinsbindung oder eine höhere Tilgung sicherer.`], table: laterTable('de', 'Neue Rate nach 10 Jahren', ['Neuer Zins', 'Im Monat', 'Unterschied']) },
                { title: 'Nach zehn Jahren kommen Sie immer heraus', text: ['Zehn Jahre nach der vollständigen Auszahlung dürfen Sie den Kredit mit einer Frist von sechs Monaten kündigen. Sie zahlen keine Entschädigung, auch wenn der Zins 15 oder 20 Jahre fest ist. Die Bank hat dieses Recht nicht.'] },
                { title: 'Sondertilgung', text: [`Viele Verträge erlauben 5 % des Kredits im Jahr ohne Entschädigung. Zahlen Sie in diesem Beispiel jedes Jahr ${e(EXTRA)} extra, beträgt die Restschuld nach 10 Jahren ${e(withExtra)} statt ${e(owed)}.`] },
                { title: 'Wie viel Kredit ist möglich?', text: ['Kein Gesetz setzt eine Grenze. Viele Banken raten, dass die Rate höchstens 40 % des Nettoeinkommens beträgt. Sie prüfen aber auch, was Ihnen zum Leben bleibt.'], table: incomeTable('de', 'Kredit bei 40 % des Einkommens und 2 % anfänglicher Tilgung', 'Netto im Monat') },
            ],
        }),
    },
    support: {
        sources: [SOURCES.family, SOURCES.familyRate, SOURCES.owner, SOURCES.hesse],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'KfW loans and grants for people who buy a home',
            intro: 'The State bank KfW lends money at a low rate to families who buy an older home and renovate it. Hesse also gives back part of the transfer tax for a first home. Apply for a KfW loan before you sign the purchase contract.',
            sections: [
                { title: '“Jung kauft Alt” (KfW 308): for families', text: ['Renovation means the level “Effizienzhaus 85 EE” for the whole building, or single measures such as a new heating system, new windows or insulation. You have 4.5 years for it.'], conditions: ['At least one child under 18 lives with you.', 'You will live in the home yourself, own at least half of it, and have no other home in Germany.', 'The energy certificate shows class F, G or H.', 'Your taxable income is below the limit.'] },
                { title: 'How much can you borrow?', table: familyTable('en', 'Income limit and highest loan since 3 August 2026', ['Children', 'Income up to', 'Loan up to']), text: ['The rate changes often. The ministry gave this example for 1 July 2026: 0.53% for a loan over 35 years with a rate fixed for 10 years. You cannot make partial extra repayments.'] },
                { title: 'KfW 124: for everyone who will live there', text: [`Up to ${e(DE_RULES.ownerLoan.amount)}, without an income limit, also for the buying costs. The rate is not always lower than at a bank, so compare. Partial extra repayments are not possible here either.`] },
                { title: 'Hessengeld: only in Hesse', text: [`For your first own home, Hesse pays ${e(10000)} for each buyer (at most ${e(20000)}) and ${e(5000)} for each child under 18, but never more than the transfer tax. You pay the tax first. The grant then comes in ten yearly parts. The contract must be from 1 March 2024 or later, and you must move in within three years after you apply.`], table: hesseTable('en', 'Examples', ['Price', 'Buyers + children', 'Transfer tax', 'Hessengeld']) },
                { title: 'New homes, and what the calculator leaves out', text: ['For a new, climate-friendly home KfW has another loan for families, number 300. Its conditions are on the website of KfW.', 'The calculator does not include KfW loans or the Hessengeld. If you get a KfW loan, enter only the loan of your bank and add the KfW payment yourself.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'KfW-leningen en steun voor wie een woning koopt',
            intro: 'De staatsbank KfW leent tegen een lage rente aan gezinnen die een oudere woning kopen en renoveren. Hessen geeft ook een deel van de overdrachtsbelasting terug voor een eerste woning. Vraag een KfW-lening aan voordat je het koopcontract tekent.',
            sections: [
                { title: '“Jung kauft Alt” (KfW 308): voor gezinnen', text: ['Renoveren betekent het niveau “Effizienzhaus 85 EE” voor het hele gebouw, of losse maatregelen zoals een nieuwe verwarming, nieuwe ramen of isolatie. Je hebt er 4,5 jaar voor.'], conditions: ['Er woont minstens één kind onder de 18 bij je.', 'Je gaat zelf in de woning wonen, bent voor minstens de helft eigenaar en hebt geen andere woning in Duitsland.', 'Het energiecertificaat toont klasse F, G of H.', 'Je belastbaar inkomen ligt onder de grens.'] },
                { title: 'Hoeveel kun je lenen?', table: familyTable('nl', 'Inkomensgrens en hoogste lening sinds 3 augustus 2026', ['Kinderen', 'Inkomen tot', 'Lening tot']), text: ['De rente wijzigt vaak. Het ministerie gaf dit voorbeeld voor 1 juli 2026: 0,53% voor een lening over 35 jaar met een rente die 10 jaar vaststaat. Je kunt niet gedeeltelijk extra aflossen.'] },
                { title: 'KfW 124: voor iedereen die er zelf gaat wonen', text: [`Tot ${e(DE_RULES.ownerLoan.amount)}, zonder inkomensgrens, ook voor de aankoopkosten. De rente is niet altijd lager dan bij een bank, dus vergelijk. Ook hier kun je niet gedeeltelijk extra aflossen.`] },
                { title: 'Hessengeld: alleen in Hessen', text: [`Voor je eerste eigen woning betaalt Hessen ${e(10000)} per koper (hoogstens ${e(20000)}) en ${e(5000)} per kind onder de 18, maar nooit meer dan de overdrachtsbelasting. Je betaalt de belasting eerst. Daarna komt de steun in tien jaarlijkse delen. Het contract moet van 1 maart 2024 of later zijn, en je moet er binnen drie jaar na de aanvraag gaan wonen.`], table: hesseTable('nl', 'Voorbeelden', ['Prijs', 'Kopers + kinderen', 'Belasting', 'Hessengeld']) },
                { title: 'Nieuwbouw, en wat de rekenmodule weglaat', text: ['Voor een nieuwe, klimaatvriendelijke woning heeft KfW een andere lening voor gezinnen, nummer 300. De voorwaarden staan op de website van KfW.', 'De rekenmodule telt KfW-leningen en het Hessengeld niet mee. Krijg je een KfW-lening, vul dan alleen de lening van je bank in en tel de maandlast van KfW er zelf bij.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Prêts KfW et aides pour acheter un logement',
            intro: 'La banque publique KfW prête à taux bas aux familles qui achètent un logement ancien et le rénovent. La Hesse rend aussi une partie de la taxe d’achat pour un premier logement. Demandez un prêt KfW avant de signer le contrat d’achat.',
            sections: [
                { title: '« Jung kauft Alt » (KfW 308) : pour les familles', text: ['Rénover signifie atteindre le niveau « Effizienzhaus 85 EE » pour tout le bâtiment, ou faire des travaux isolés : nouveau chauffage, nouvelles fenêtres ou isolation. Vous avez 4,5 ans pour cela.'], conditions: ['Au moins un enfant de moins de 18 ans vit avec vous.', 'Vous habiterez le logement, vous en possédez au moins la moitié et vous n’avez pas d’autre logement en Allemagne.', 'Le certificat énergétique indique la classe F, G ou H.', 'Votre revenu imposable est sous la limite.'] },
                { title: 'Combien pouvez-vous emprunter ?', table: familyTable('fr', 'Limite de revenus et prêt maximal depuis le 3 août 2026', ['Enfants', 'Revenus jusqu’à', 'Prêt jusqu’à']), text: ['Le taux change souvent. Le ministère a donné cet exemple au 1er juillet 2026 : 0,53 % pour un prêt sur 35 ans à taux fixe pendant 10 ans. Les remboursements partiels en plus ne sont pas possibles.'] },
                { title: 'KfW 124 : pour tous ceux qui habiteront le logement', text: [`Jusqu’à ${e(DE_RULES.ownerLoan.amount)}, sans limite de revenus, aussi pour les frais d’achat. Le taux n’est pas toujours plus bas que dans une banque : comparez. Ici non plus, pas de remboursement partiel en plus.`] },
                { title: 'Hessengeld : seulement en Hesse', text: [`Pour votre premier logement, la Hesse verse ${e(10000)} par acheteur (${e(20000)} au plus) et ${e(5000)} par enfant de moins de 18 ans, mais jamais plus que la taxe d’achat. Vous payez d’abord la taxe. L’aide arrive ensuite en dix parts annuelles. Le contrat doit dater du 1er mars 2024 ou après, et vous devez emménager dans les trois ans après la demande.`], table: hesseTable('fr', 'Exemples', ['Prix', 'Acheteurs + enfants', 'Taxe d’achat', 'Hessengeld']) },
                { title: 'Le neuf, et ce que le simulateur ne compte pas', text: ['Pour un logement neuf et écologique, KfW a un autre prêt pour les familles, le numéro 300. Les conditions sont sur le site de KfW.', 'Le simulateur ne compte ni les prêts KfW ni le Hessengeld. Si vous obtenez un prêt KfW, indiquez seulement le prêt de votre banque et ajoutez vous-même la mensualité KfW.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'KfW-Kredite und Hessengeld: Förderung beim Kauf',
            intro: 'Die KfW gibt Familien, die ein älteres Haus kaufen und sanieren, einen Kredit mit niedrigem Zins. Hessen erstattet beim ersten Eigenheim einen Teil der Grunderwerbsteuer. Beantragen Sie den KfW-Kredit, bevor Sie den Kaufvertrag unterschreiben.',
            sections: [
                { title: '„Jung kauft Alt“ (KfW 308): für Familien', text: ['Sanieren heißt: das ganze Gebäude auf „Effizienzhaus 85 EE“ bringen, oder einzelne Maßnahmen wie Heizungstausch, neue Fenster oder Dämmung. Dafür haben Sie 4,5 Jahre Zeit.'], conditions: ['Mindestens ein Kind unter 18 lebt bei Ihnen.', 'Sie wohnen selbst in der Immobilie, Ihnen gehört mindestens die Hälfte, und Sie haben keine andere Wohnimmobilie in Deutschland.', 'Der Energieausweis zeigt Klasse F, G oder H.', 'Ihr zu versteuerndes Einkommen liegt unter der Grenze.'] },
                { title: 'Wie hoch ist der Kredit?', table: familyTable('de', 'Einkommensgrenze und höchster Kredit seit 3. August 2026', ['Kinder', 'Einkommen bis', 'Kredit bis']), text: ['Der Zins ändert sich oft. Das Ministerium nannte zum 1. Juli 2026 dieses Beispiel: 0,53 % bei 35 Jahren Laufzeit und 10 Jahren Zinsbindung. Sondertilgungen sind nicht möglich.'] },
                { title: 'KfW 124: für alle, die selbst einziehen', text: [`Bis zu ${e(DE_RULES.ownerLoan.amount)}, ohne Einkommensgrenze, auch für die Nebenkosten. Der Zins ist nicht immer niedriger als bei einer Bank, also vergleichen Sie. Auch hier sind keine Sondertilgungen möglich.`] },
                { title: 'Hessengeld: nur in Hessen', text: [`Für das erste Eigenheim zahlt Hessen ${e(10000)} je Käufer (höchstens ${e(20000)}) und ${e(5000)} je Kind unter 18, aber nie mehr als die Grunderwerbsteuer. Sie zahlen zuerst die Steuer. Danach kommt das Geld in zehn jährlichen Teilen. Der Vertrag muss vom 1. März 2024 oder später sein, und Sie müssen innerhalb von drei Jahren nach dem Antrag einziehen.`], table: hesseTable('de', 'Beispiele', ['Preis', 'Käufer + Kinder', 'Steuer', 'Hessengeld']) },
                { title: 'Neubau, und was der Rechner nicht enthält', text: ['Für klimafreundlichen Neubau hat die KfW einen anderen Kredit für Familien, die Nummer 300. Die Bedingungen stehen auf der Website der KfW.', 'Der Rechner enthält weder KfW-Kredite noch das Hessengeld. Bekommen Sie einen KfW-Kredit, tragen Sie nur den Kredit Ihrer Bank ein und rechnen Sie die KfW-Rate selbst dazu.'] },
            ],
        }),
    },
    selling: {
        sources: [SOURCES.charge, SOURCES.notice, SOURCES.method, SOURCES.bonds, SOURCES.gain, SOURCES.divorce, SOURCES.agent],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Selling a home in Germany after a few years: which price do you need?',
            intro: `Buying costs are high, so an early sale often loses money. This example is a home of ${e(price)} in North Rhine-Westphalia where you live yourself, with a loan of ${e(loan)} at ${percent(rate / 100, 'en')}, fixed for 10 years.`,
            sections: [
                { title: 'The price without a loss', table: saleTable('en', 'Example: your own home', ['Sold after', 'Interest paid', 'Price without interest', 'Price with interest'], (n) => (n === 1 ? '1 year' : `${n} years`)), text: [`This includes ${e(sellingCosts)} for your share of the agent, ${e(releaseCost(loan))} to remove the land charge, and the estimated early repayment charge. Property tax, upkeep and the rent you save are not included.`] },
                { title: 'The early repayment charge', text: ['If you sell during the fixed period, the bank may ask for the interest it loses. The law gives no fixed percentage for home loans. Banks compare your rate with the yield of mortgage bonds (Pfandbriefe). If market rates fall, the charge rises quickly.', `Our estimate uses the yields of 28 December 2026, and deducts 0.06% a year for risk and ${e(ESTIMATES.saved.work)} a year for work, as banks often do. A right to extra repayments lowers the charge. Some banks also ask a fee for the calculation.`], table: chargeTable('en', 'Estimated charge in the example, by interest rates at the sale', ['Sold after', 'As today', '1 point lower', '2 points lower'], (n) => `${n} years`) },
                { title: 'When does the bank get nothing?', list: ['Ten years after the full payout, if you give six months’ notice.', 'At the end of the fixed period.', 'If the contract does not explain well enough how long it runs, how you can end it or how the charge is calculated.'] },
                { title: 'Tax on the profit within ten years', text: ['You pay no tax if you always lived in the home yourself, or lived there in the year of the sale and the two years before. For a home that you let, the profit is taxed at your own income tax rate if no more than ten years lie between the two contracts. The depreciation you deducted is added to the profit.', `In the example, a home that was let must sell for ${e(saleAt(5, { ownHome: false }).withInterest)} after 5 years to cover everything, instead of ${e(saleAt(5).withInterest)}. This assumes a tax rate of 42% and a building that is 75% of the price.`] },
                { title: 'New: selling after a divorce', text: ['Since 23 December 2026, a sale that follows from a divorce is also free of this tax. The seller must have lived there until the couple separated, or in the year of the separation and the two years before.', 'A plan to tax the profit after ten years too was rejected in the Bundestag on 8 October 2026. On 29 December 2026 the ten-year limit was still in force.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Je woning in Duitsland verkopen na enkele jaren: welke prijs heb je nodig?',
            intro: `De aankoopkosten zijn hoog, dus wie vroeg verkoopt, verliest vaak geld. Dit voorbeeld is een woning van ${e(price)} in Noordrijn-Westfalen waar je zelf woont, met een lening van ${e(loan)} tegen ${percent(rate / 100, 'nl')}, 10 jaar vast.`,
            sections: [
                { title: 'De prijs zonder verlies', table: saleTable('nl', 'Voorbeeld: je eigen woning', ['Verkoop na', 'Betaalde rente', 'Prijs zonder rente', 'Prijs met rente'], (n) => `${n} jaar`), text: [`Hierin zitten ${e(sellingCosts)} voor jouw deel van de makelaar, ${e(releaseCost(loan))} voor de doorhaling van de hypotheek en de geschatte vergoeding voor vervroegde terugbetaling. Grondbelasting, onderhoud en bespaarde huur zijn niet inbegrepen.`] },
                { title: 'De vergoeding voor vervroegde terugbetaling', text: ['Verkoop je tijdens de vaste periode, dan mag de bank de rente vragen die ze verliest. De wet noemt geen vast percentage voor hypotheken. Banken vergelijken je rente met de opbrengst van hypotheekobligaties (Pfandbriefe). Daalt de marktrente, dan stijgt de vergoeding snel.', `Onze schatting gebruikt de rente van 28 december 2026 en trekt 0,06% per jaar af voor risico en ${e(ESTIMATES.saved.work)} per jaar voor werk, zoals banken vaak doen. Een recht op extra aflossingen verlaagt de vergoeding. Sommige banken vragen ook geld voor de berekening.`], table: chargeTable('nl', 'Geschatte vergoeding in het voorbeeld, volgens de rente bij verkoop', ['Verkoop na', 'Zoals vandaag', '1 punt lager', '2 punten lager'], (n) => `${n} jaar`) },
                { title: 'Wanneer krijgt de bank niets?', list: ['Tien jaar na de volledige uitbetaling, als je zes maanden vooraf opzegt.', 'Aan het einde van de vaste periode.', 'Als het contract niet goed uitlegt hoelang het loopt, hoe je kunt opzeggen of hoe de vergoeding wordt berekend.'] },
                { title: 'Belasting op de winst binnen tien jaar', text: ['Je betaalt geen belasting als je altijd zelf in de woning woonde, of er zelf woonde in het jaar van de verkoop en de twee jaren ervoor. Bij een verhuurde woning wordt de winst belast tegen je eigen tarief als er niet meer dan tien jaar tussen de twee contracten ligt. De afschrijving die je hebt afgetrokken, komt bij de winst.', `In het voorbeeld moet een verhuurde woning na 5 jaar ${e(saleAt(5, { ownHome: false }).withInterest)} opbrengen om alles te dekken, in plaats van ${e(saleAt(5).withInterest)}. We rekenen met een belastingtarief van 42% en een gebouw dat 75% van de prijs is.`] },
                { title: 'Nieuw: verkopen na een scheiding', text: ['Sinds 23 december 2026 is ook een verkoop door een scheiding vrij van deze belasting. De verkoper moet er gewoond hebben tot het paar uit elkaar ging, of in het jaar van de scheiding van tafel en bed en de twee jaren ervoor.', 'Een plan om de winst ook na tien jaar te belasten, is op 8 oktober 2026 in de Bondsdag verworpen. Op 29 december 2026 gold de grens van tien jaar nog.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Revendre un logement en Allemagne après quelques années : à quel prix ?',
            intro: `Les frais d’achat sont élevés : revendre tôt coûte souvent de l’argent. Cet exemple est un logement de ${e(price)} en Rhénanie-du-Nord-Westphalie que vous habitez, avec un prêt de ${e(loan)} à ${percent(rate / 100, 'fr')}, fixe pendant 10 ans.`,
            sections: [
                { title: 'Le prix de vente sans perte', table: saleTable('fr', 'Exemple : votre propre logement', ['Vente après', 'Intérêts payés', 'Prix sans intérêts', 'Prix avec intérêts'], (n) => (n === 1 ? '1 an' : `${n} ans`)), text: [`Ce prix comprend ${e(sellingCosts)} pour votre part de l’agence, ${e(releaseCost(loan))} pour la mainlevée de l’hypothèque et l’indemnité estimée de remboursement anticipé. La taxe foncière, l’entretien et le loyer économisé ne sont pas compris.`] },
                { title: 'L’indemnité de remboursement anticipé', text: ['Si vous vendez pendant la période fixe, la banque peut demander les intérêts qu’elle perd. La loi ne fixe pas de pourcentage pour les prêts immobiliers. Les banques comparent votre taux au rendement des obligations hypothécaires (Pfandbriefe). Si les taux du marché baissent, l’indemnité monte vite.', `Notre estimation utilise les taux du 28 décembre 2026 et déduit 0,06 % par an pour le risque et ${e(ESTIMATES.saved.work)} par an pour la gestion, comme le font souvent les banques. Un droit à des remboursements en plus réduit l’indemnité. Certaines banques facturent aussi le calcul.`], table: chargeTable('fr', 'Indemnité estimée dans l’exemple, selon les taux au moment de la vente', ['Vente après', 'Comme aujourd’hui', '1 point de moins', '2 points de moins'], (n) => `${n} ans`) },
                { title: 'Quand la banque ne reçoit-elle rien ?', list: ['Dix ans après le versement complet, avec un préavis de six mois.', 'À la fin de la période fixe.', 'Si le contrat n’explique pas assez bien sa durée, votre droit de résiliation ou le calcul de l’indemnité.'] },
                { title: 'L’impôt sur la plus-value dans les dix ans', text: ['Vous ne payez pas d’impôt si vous avez toujours habité le logement, ou si vous y avez habité l’année de la vente et les deux années précédentes. Pour un logement loué, la plus-value est imposée à votre taux si dix ans au plus séparent les deux contrats. L’amortissement que vous avez déduit s’ajoute à la plus-value.', `Dans l’exemple, un logement loué doit se vendre ${e(saleAt(5, { ownHome: false }).withInterest)} après 5 ans pour tout couvrir, au lieu de ${e(saleAt(5).withInterest)}. Nous comptons un taux d’impôt de 42 % et un bâtiment qui vaut 75 % du prix.`] },
                { title: 'Nouveau : vendre après un divorce', text: ['Depuis le 23 décembre 2026, une vente liée à un divorce échappe aussi à cet impôt. Le vendeur doit y avoir habité jusqu’à la séparation du couple, ou l’année de la séparation et les deux années précédentes.', 'Un projet pour imposer la plus-value aussi après dix ans a été rejeté au Bundestag le 8 octobre 2026. Le 29 décembre 2026, la limite de dix ans était toujours en vigueur.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Immobilie nach einigen Jahren verkaufen: Welchen Preis brauchen Sie?',
            intro: `Die Kaufnebenkosten sind hoch, deshalb kostet ein früher Verkauf oft Geld. Dieses Beispiel ist eine selbst bewohnte Immobilie für ${e(price)} in Nordrhein-Westfalen mit einem Kredit von ${e(loan)} zu ${percent(rate / 100, 'de')} und 10 Jahren Zinsbindung.`,
            sections: [
                { title: 'Der Verkaufspreis ohne Verlust', table: saleTable('de', 'Beispiel: Ihr Eigenheim', ['Verkauf nach', 'Gezahlte Zinsen', 'Preis ohne Zinsen', 'Preis mit Zinsen'], (n) => (n === 1 ? '1 Jahr' : `${n} Jahren`)), text: [`Darin stecken ${e(sellingCosts)} für Ihren Anteil am Makler, ${e(releaseCost(loan))} für die Löschung der Grundschuld und die geschätzte Vorfälligkeitsentschädigung. Grundsteuer, Instandhaltung und gesparte Miete sind nicht enthalten.`] },
                { title: 'Die Vorfälligkeitsentschädigung', text: ['Verkaufen Sie während der Zinsbindung, darf die Bank die Zinsen verlangen, die ihr entgehen. Das Gesetz nennt für Immobilienkredite keinen festen Prozentsatz. Banken vergleichen Ihren Zins mit der Rendite von Hypothekenpfandbriefen. Fallen die Marktzinsen, steigt die Entschädigung schnell.', `Unsere Schätzung nutzt die Renditen vom 28. Dezember 2026 und zieht 0,06 % im Jahr für das Risiko und ${e(ESTIMATES.saved.work)} im Jahr für die Verwaltung ab, wie es Banken oft tun. Ein Recht auf Sondertilgung senkt die Entschädigung. Manche Banken verlangen auch eine Gebühr für die Berechnung.`], table: chargeTable('de', 'Geschätzte Entschädigung im Beispiel, je nach Zinsen beim Verkauf', ['Verkauf nach', 'Wie heute', '1 Punkt niedriger', '2 Punkte niedriger'], (n) => `${n} Jahren`) },
                { title: 'Wann bekommt die Bank nichts?', list: ['Zehn Jahre nach der vollständigen Auszahlung, wenn Sie mit sechs Monaten Frist kündigen.', 'Am Ende der Zinsbindung.', 'Wenn der Vertrag Laufzeit, Kündigungsrecht oder Berechnung der Entschädigung nicht ausreichend erklärt.'] },
                { title: 'Spekulationssteuer innerhalb von zehn Jahren', text: ['Sie zahlen keine Steuer, wenn Sie immer selbst dort gewohnt haben, oder im Jahr des Verkaufs und in den beiden Jahren davor. Bei einer vermieteten Immobilie wird der Gewinn mit Ihrem Steuersatz besteuert, wenn nicht mehr als zehn Jahre zwischen den beiden Verträgen liegen. Die abgezogene Abschreibung erhöht den Gewinn.', `Im Beispiel muss eine vermietete Immobilie nach 5 Jahren ${e(saleAt(5, { ownHome: false }).withInterest)} bringen, um alles zu decken, statt ${e(saleAt(5).withInterest)}. Wir rechnen mit einem Steuersatz von 42 % und einem Gebäudeanteil von 75 %.`] },
                { title: 'Neu: Verkauf nach einer Scheidung', text: ['Seit dem 23. Dezember 2026 ist auch ein Verkauf im Rahmen einer Scheidung von dieser Steuer frei. Der Verkäufer muss bis zur Trennung dort gewohnt haben, oder im Jahr der Trennung und in den beiden Jahren davor.', 'Ein Vorschlag, den Gewinn auch nach zehn Jahren zu besteuern, wurde am 8. Oktober 2026 im Bundestag abgelehnt. Am 29. Dezember 2026 galt die Zehnjahresfrist weiter.'] },
            ],
        }),
    },
}
