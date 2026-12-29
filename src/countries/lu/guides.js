// The guides about Luxembourg. Amounts in the tables and examples come from the calculator's own rules, so they cannot differ from it.
// Rates and conditions in the sentences are written by hand: check them when a rule in rules.js changes.
import { LU_RULES, creditToRepay, earlyRepaymentFee, luxembourgMonthlyRate, mortgageDeedCosts, mortgageReleaseMaximum, purchaseDeedCosts, purchaseDuties } from './rules.js'
import { breakEven, instalment, repaymentTable } from '../../mortgage.js'
import { euro, euroCents, percent } from '../../format.js'

// The rate is the average for new loans fixed for 25 to 30 years in October 2026, by the central bank:
// https://www.bcl.lu/fr/media_actualites/communiques/2026/12/Taux/index.html
// The bank fee is the one in the example of Banque de Luxembourg. The selling costs are the legal maximum for releasing the mortgage.
export const EXAMPLE = { price: 700000, loan: 560000, rate: 4.31, years: 30, adminFee: 250, sellingCosts: mortgageReleaseMaximum() }

const { price, loan, adminFee, sellingCosts } = EXAMPLE
const monthlyRate = luxembourgMonthlyRate(EXAMPLE.rate)
const months = EXAMPLE.years * 12
const payment = instalment(loan, monthlyRate, months)
const { perBuyer, minimumDuty } = LU_RULES.taxCredit
// Up to this price, one buyer pays only the minimum.
const covered = Math.floor(perBuyer / (LU_RULES.purchase.registration + LU_RULES.purchase.transcription) / 1000) * 1000
const deed = purchaseDeedCosts(price), credit = mortgageDeedCosts(loan)
const oneBuyer = purchaseDuties(price)

const dutyTable = (lang, caption, head) => ({
    caption,
    head,
    rows: [500000, 700000, 900000, 1200000, 1500000].map((p) => [p, purchaseDuties(p, { ownHome: false }).due, purchaseDuties(p).due, purchaseDuties(p, { buyers: 2 }).due].map((v) => euro(v, lang))),
})

function costTable(lang, caption, head, labels) {
    const lines = [[oneBuyer.due, purchaseDuties(price, { buyers: 2 }).due], [deed, deed], [credit, credit], [adminFee, adminFee]]
    const total = [0, 1].map((i) => lines.reduce((sum, line) => sum + line[i], 0))
    return {
        caption,
        head,
        rows: [...lines, total, total.map((v) => v + price - loan)].map((line, i) => [labels[i], ...line.map((v) => euro(v, lang))]),
        strongFrom: lines.length,
    }
}

const saleAt = (years) => breakEven({
    price,
    buyingCosts: oneBuyer.due + deed + credit + adminFee,
    sellingCosts: sellingCosts + creditToRepay(oneBuyer.credit, years),
    table: repaymentTable(loan, monthlyRate, months),
    penaltyOn: (balance) => earlyRepaymentFee({ balance, monthlyRate }),
    years,
})

const saleTable = (lang, caption, head, years) => ({
    caption,
    head,
    rows: [1, 2, 3, 5, 10].map((n) => {
        const sale = saleAt(n)
        return [years(n), ...[sale.interest, sale.withoutInterest, sale.withInterest].map((v) => euro(v, lang))]
    }),
})

const deductionTable = (lang, caption, head, [all, ...periods]) => ({
    caption,
    head,
    rows: [[all[0], all[1], all[1], all[1]], ...LU_RULES.interestDeduction.caps.slice(1).map(({ cap }, i) => [periods[i], ...[1, 2, 4].map((n) => euro(cap * n, lang))])],
})

const SOURCES = {
    credit: ['Guichet.lu, Bëllegen Akt', LU_RULES.taxCredit.source],
    duties: ['AED', LU_RULES.purchase.source],
    city: ['AED, surtaxe', 'https://pfi.public.lu/fr/citoyen/enregistrement/surtaxe.html'],
    inscription: ['AED, hypothèques', 'https://pfi.public.lu/fr/citoyen/hypotheques.html'],
    fees: ['Mémorial A 95, 1984 (PDF)', LU_RULES.notaryFees.source],
    lending: ['CSSF 20-08 (PDF)', 'https://www.cssf.lu/wp-content/uploads/RCSSF-20_08.pdf'],
    vat: ['AED, TVA logement', 'https://pfi.public.lu/fr/professionnel/tva/logement.html'],
    interest: ['ACD', LU_RULES.interestDeduction.source],
    subsidy: ['Guichet.lu, subvention d’intérêt', 'https://guichet.public.lu/fr/citoyens/aides/logement-construction/aides-interet/subvention-interet.html'],
    grant: ['Guichet.lu, prime d’accession', 'https://guichet.public.lu/fr/citoyens/aides/logement-construction/aides-capital/prime-construction-acquisition.html'],
    early: ['CSSF', LU_RULES.earlyRepayment.source],
    gain: ['ACD, vente d’un immeuble', 'https://impotsdirects.public.lu/fr/az/v/vente_immeuble.html'],
    rate: ['BCL', 'https://www.bcl.lu/fr/media_actualites/communiques/2026/12/Taux/index.html'],
}

export const guides = {
    duties: {
        sources: [SOURCES.credit, SOURCES.duties, SOURCES.city],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Bëllegen Akt: what tax do you pay on a home in Luxembourg?',
            intro: `On an existing home you pay 7% of the price: 6% registration duty and 1% transcription duty. If you will live there, each buyer gets a tax credit of ${e(perBuyer)}. One buyer pays only the minimum of ${e(minimumDuty)} up to a price of about ${e(covered)}.`,
            sections: [
                { title: 'What you pay', table: dutyTable('en', 'Purchase tax by price', ['Price', 'To let', 'Own home, 1 buyer', 'Own home, 2 buyers']) },
                {
                    title: `The credit is ${e(perBuyer)} per person`,
                    text: [
                        `The credit rose from ${e(40000)} to ${e(perBuyer)} for deeds signed from 16 July 2026. If you signed between that day and 21 December 2026, you can ask the tax administration (AED) for the difference.`,
                        'It is a credit for life. If you do not use it all, you can use the rest for a later home. If you used the old maximum before, the increase is still available.',
                    ],
                    conditions: ['You buy as a private person, and the notary asks for the credit in the deed.', 'You move in within 2 years of the deed, or within 4 years for building land or a home under construction.', 'You live there for at least 2 years without a break, and do not let any part of it.'],
                },
                { title: 'If you leave too early', text: ['If you sell, let or leave the home before 2 years have passed, you pay back the whole credit with legal interest. The administration can make exceptions, for example for illness, divorce or a move for work.'] },
                { title: 'To let, or a second home', text: ['You pay the full 7%. In Luxembourg City a surcharge of 3% of the price can come on top. Single-family houses and buildings with rented homes are exempt. For an apartment, ask your notary before you sign.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Bëllegen Akt: hoeveel belasting betaal je op een woning in Luxemburg?',
            intro: `Voor een bestaande woning betaal je 7% van de prijs: 6% registratierecht en 1% overschrijvingsrecht. Ga je er zelf wonen, dan krijgt elke koper een belastingkrediet van ${e(perBuyer)}. Eén koper betaalt tot een prijs van ongeveer ${e(covered)} alleen het minimum van ${e(minimumDuty)}.`,
            sections: [
                { title: 'Wat betaal je?', table: dutyTable('nl', 'Belasting bij aankoop per prijs', ['Prijs', 'Verhuur', 'Zelf wonen, 1 koper', 'Zelf wonen, 2 kopers']) },
                {
                    title: `Het krediet is ${e(perBuyer)} per persoon`,
                    text: [
                        `Het krediet steeg van ${e(40000)} naar ${e(perBuyer)} voor aktes vanaf 16 juli 2026. Tekende je tussen die dag en 21 december 2026, dan kun je het verschil terugvragen bij de belastingdienst (AED).`,
                        'Het krediet geldt voor je hele leven. Gebruik je het niet helemaal, dan kun je de rest gebruiken voor een volgende woning. Had je het oude maximum al gebruikt, dan heb je nog recht op de verhoging.',
                    ],
                    conditions: ['Je koopt als privépersoon en de notaris vraagt het krediet aan in de akte.', 'Je gaat er wonen binnen 2 jaar na de akte, of binnen 4 jaar bij bouwgrond of een woning in aanbouw.', 'Je woont er minstens 2 jaar zonder onderbreking en verhuurt geen enkel deel.'],
                },
                { title: 'Als je te vroeg vertrekt', text: ['Verkoop, verhuur of verlaat je de woning voordat er 2 jaar voorbij zijn, dan betaal je het hele krediet terug met wettelijke rente. De belastingdienst kan uitzonderingen maken, bijvoorbeeld bij ziekte, scheiding of een verhuizing voor het werk.'] },
                { title: 'Verhuren of een tweede woning', text: ['Je betaalt de volle 7%. In de stad Luxemburg kan daar een toeslag van 3% van de prijs bij komen. Eengezinswoningen en gebouwen met huurwoningen zijn vrijgesteld. Vraag het voor een appartement aan je notaris voordat je tekent.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Bëllegen Akt : quels droits payez-vous sur un logement au Luxembourg ?',
            intro: `Pour un logement existant, vous payez 7 % du prix : 6 % de droits d’enregistrement et 1 % de droits de transcription. Si vous y habitez, chaque acquéreur reçoit un crédit d’impôt de ${e(perBuyer)}. Un acquéreur seul ne paie que le minimum de ${e(minimumDuty)} jusqu’à un prix d’environ ${e(covered)}.`,
            sections: [
                { title: 'Combien payez-vous ?', table: dutyTable('fr', 'Droits à l’achat par prix', ['Prix', 'À louer', 'À habiter, 1 acquéreur', 'À habiter, 2 acquéreurs']) },
                {
                    title: `Le crédit est de ${e(perBuyer)} par personne`,
                    text: [
                        `Le crédit est passé de ${e(40000)} à ${e(perBuyer)} pour les actes signés à partir du 16 juillet 2026. Si vous avez signé entre cette date et le 21 décembre 2026, vous pouvez demander la différence à l’administration (AED).`,
                        'Ce crédit vaut pour toute la vie. Si vous n’utilisez pas tout, le reste peut servir pour un autre logement. Si vous aviez déjà utilisé l’ancien maximum, vous avez encore droit à l’augmentation.',
                    ],
                    conditions: ['Vous achetez en tant que personne physique et le notaire demande le crédit dans l’acte.', 'Vous y emménagez dans les 2 ans suivant l’acte, ou dans les 4 ans pour un terrain à bâtir ou un logement en construction.', 'Vous y habitez au moins 2 ans sans interruption, sans en louer une partie.'],
                },
                { title: 'Si vous partez trop tôt', text: ['Si vous vendez, louez ou quittez le logement avant 2 ans, vous remboursez tout le crédit avec les intérêts légaux. L’administration peut faire des exceptions, par exemple en cas de maladie, de divorce ou de déménagement professionnel.'] },
                { title: 'À louer, ou résidence secondaire', text: ['Vous payez les 7 % en entier. En Ville de Luxembourg, une surtaxe de 3 % du prix peut s’y ajouter. Les maisons unifamiliales et les maisons de rapport sont exonérées. Pour un appartement, demandez à votre notaire avant de signer.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Bëllegen Akt: Welche Gebühren zahlen Sie für eine Wohnung in Luxemburg?',
            intro: `Für eine bestehende Wohnung zahlen Sie 7 % des Preises: 6 % Einregistrierungsgebühr und 1 % Überschreibungsgebühr. Wohnen Sie selbst dort, erhält jeder Käufer eine Steuergutschrift von ${e(perBuyer)}. Ein einzelner Käufer zahlt bis zu einem Preis von etwa ${e(covered)} nur das Minimum von ${e(minimumDuty)}.`,
            sections: [
                { title: 'Was zahlen Sie?', table: dutyTable('de', 'Gebühren beim Kauf nach Preis', ['Preis', 'Vermietung', 'Eigennutzung, 1 Käufer', 'Eigennutzung, 2 Käufer']) },
                {
                    title: `Die Gutschrift beträgt ${e(perBuyer)} pro Person`,
                    text: [
                        `Die Gutschrift stieg von ${e(40000)} auf ${e(perBuyer)} für Urkunden ab dem 16. Juli 2026. Haben Sie zwischen diesem Tag und dem 21. Dezember 2026 unterschrieben, können Sie die Differenz bei der Verwaltung (AED) beantragen.`,
                        'Die Gutschrift gilt für Ihr ganzes Leben. Nutzen Sie nicht alles, können Sie den Rest für eine spätere Wohnung verwenden. Hatten Sie das alte Maximum schon genutzt, steht Ihnen die Erhöhung noch zu.',
                    ],
                    conditions: ['Sie kaufen als Privatperson, und der Notar beantragt die Gutschrift in der Urkunde.', 'Sie ziehen innerhalb von 2 Jahren nach der Urkunde ein, bei Bauland oder einer Wohnung im Bau innerhalb von 4 Jahren.', 'Sie wohnen dort mindestens 2 Jahre ohne Unterbrechung und vermieten keinen Teil davon.'],
                },
                { title: 'Wenn Sie zu früh ausziehen', text: ['Verkaufen, vermieten oder verlassen Sie die Wohnung vor Ablauf von 2 Jahren, zahlen Sie die ganze Gutschrift mit gesetzlichen Zinsen zurück. Die Verwaltung kann Ausnahmen machen, zum Beispiel bei Krankheit, Scheidung oder einem beruflichen Umzug.'] },
                { title: 'Vermietung oder Zweitwohnung', text: ['Sie zahlen die vollen 7 %. In der Stadt Luxemburg kann ein Zuschlag von 3 % des Preises hinzukommen. Einfamilienhäuser und Mietshäuser sind befreit. Fragen Sie bei einer Eigentumswohnung vor der Unterschrift Ihren Notar.'] },
            ],
        }),
    },

    costs: {
        sources: [SOURCES.credit, SOURCES.duties, SOURCES.inscription, SOURCES.fees, SOURCES.lending, SOURCES.vat],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'What does buying a home in Luxembourg cost on top of the price?',
            intro: 'You pay purchase tax, a notary fee for the purchase, and a second deed for the mortgage. Plan to pay these from your own savings, together with your deposit.',
            sections: [
                { title: `Example: a home of ${e(price)} with a loan of ${e(loan)}`, table: costTable('en', 'Costs for a home you will live in, full tax credit available', ['', '1 buyer', '2 buyers'], ['Purchase tax', 'Notary fee for the purchase', 'Mortgage deed', 'Bank admin fee', 'Total costs', 'With your deposit']) },
                { title: 'Notary fee', text: ['The fee is fixed by law: every notary charges the same for the same price. 17% VAT is added. Copies and searches come on top. They have no public price, so ask your notary for an estimate.'] },
                { title: 'Mortgage deed', text: ['You pay 0.24% registration duty and 0.05% to register the mortgage, both on the loan, plus the notary’s fee with VAT. The tax credit does not cover these costs.'] },
                { title: 'How much can you borrow?', text: ['The limits come from the financial regulator, CSSF. For a first main home, a bank may lend up to 100% of its value. For a later main home the limit is normally 90%, and for a home to let 80%. Banks can ask for a larger deposit.'] },
                { title: 'New homes', text: ['On a new home you pay VAT on the building: 17%, or 3% if you live there, within limits. The calculator covers existing homes only.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Welke kosten betaal je bovenop de prijs van een woning in Luxemburg?',
            intro: 'Je betaalt belasting, het honorarium van de notaris voor de aankoop en een tweede akte voor de hypotheek. Reken erop dat je dit met eigen spaargeld betaalt, samen met je eigen inbreng.',
            sections: [
                { title: `Voorbeeld: een woning van ${e(price)} met een lening van ${e(loan)}`, table: costTable('nl', 'Kosten voor een woning waar je zelf gaat wonen, met volledig belastingkrediet', ['', '1 koper', '2 kopers'], ['Belasting bij aankoop', 'Notaris voor de aankoop', 'Kredietakte', 'Dossierkosten bank', 'Totale kosten', 'Met je eigen inbreng']) },
                { title: 'Honorarium van de notaris', text: ['Het honorarium ligt wettelijk vast: voor dezelfde prijs rekent elke notaris hetzelfde. Daar komt 17% btw bij. Kopieën en opzoekingen betaal je apart. Die hebben geen openbaar tarief, dus vraag je notaris om een raming.'] },
                { title: 'Kredietakte', text: ['Je betaalt 0,24% registratierecht en 0,05% om de hypotheek in te schrijven, allebei op de lening, plus het honorarium van de notaris met btw. Het belastingkrediet geldt niet voor deze kosten.'] },
                { title: 'Hoeveel kun je lenen?', text: ['De grenzen komen van de financiële toezichthouder, de CSSF. Voor een eerste hoofdverblijf mag een bank tot 100% van de waarde lenen. Voor een volgend hoofdverblijf is de grens normaal 90%, en voor een woning om te verhuren 80%. Banken mogen meer eigen inbreng vragen.'] },
                { title: 'Nieuwbouw', text: ['Voor nieuwbouw betaal je btw op het gebouw: 17%, of 3% als je er zelf woont, binnen bepaalde grenzen. De rekenmodule geldt alleen voor bestaande woningen.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Quels frais payez-vous en plus du prix d’un logement au Luxembourg ?',
            intro: 'Vous payez des droits, les honoraires du notaire pour l’achat et un second acte pour l’hypothèque. Prévoyez de payer ces frais avec votre épargne, en plus de votre apport.',
            sections: [
                { title: `Exemple : un logement de ${e(price)} avec un prêt de ${e(loan)}`, table: costTable('fr', 'Frais pour un logement que vous habiterez, avec le crédit d’impôt complet', ['', '1 acquéreur', '2 acquéreurs'], ['Droits à l’achat', 'Notaire pour l’achat', 'Acte de prêt', 'Frais de dossier', 'Total des frais', 'Avec votre apport']) },
                { title: 'Honoraires du notaire', text: ['Les honoraires sont fixés par la loi : pour un même prix, tous les notaires demandent le même montant. S’y ajoutent 17 % de TVA. Les copies et recherches sont facturées en plus et n’ont pas de tarif public : demandez une estimation à votre notaire.'] },
                { title: 'Acte de prêt', text: ['Vous payez 0,24 % de droit d’enregistrement et 0,05 % pour inscrire l’hypothèque, tous deux sur le prêt, plus les honoraires du notaire avec TVA. Le crédit d’impôt ne couvre pas ces frais.'] },
                { title: 'Combien pouvez-vous emprunter ?', text: ['Les limites viennent du régulateur financier, la CSSF. Pour une première résidence principale, une banque peut prêter jusqu’à 100 % de la valeur. Pour une résidence principale suivante, la limite est normalement de 90 %, et de 80 % pour un logement à louer. Les banques peuvent demander un apport plus élevé.'] },
                { title: 'Logement neuf', text: ['Pour un logement neuf, vous payez la TVA sur la construction : 17 %, ou 3 % si vous y habitez, dans certaines limites. Le calculateur concerne uniquement les logements existants.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Welche Kosten kommen beim Wohnungskauf in Luxemburg zum Preis hinzu?',
            intro: 'Sie zahlen Gebühren, das Honorar des Notars für den Kauf und eine zweite Urkunde für die Hypothek. Planen Sie ein, dies aus Ihrem Ersparten zu zahlen, zusammen mit Ihrem Eigenanteil.',
            sections: [
                { title: `Beispiel: eine Wohnung für ${e(price)} mit einem Kredit von ${e(loan)}`, table: costTable('de', 'Kosten für eine selbst bewohnte Wohnung, mit voller Steuergutschrift', ['', '1 Käufer', '2 Käufer'], ['Gebühren beim Kauf', 'Notar für den Kauf', 'Krediturkunde', 'Bearbeitungsgebühr der Bank', 'Kosten insgesamt', 'Mit Ihrem Eigenanteil']) },
                { title: 'Honorar des Notars', text: ['Das Honorar ist gesetzlich festgelegt: Für denselben Preis verlangt jeder Notar dasselbe. Hinzu kommen 17 % MwSt. Kopien und Nachforschungen werden extra berechnet. Sie haben keinen öffentlichen Tarif, also bitten Sie Ihren Notar um eine Schätzung.'] },
                { title: 'Krediturkunde', text: ['Sie zahlen 0,24 % Einregistrierungsgebühr und 0,05 % für die Eintragung der Hypothek, beides auf den Kredit, dazu das Honorar des Notars mit MwSt. Die Steuergutschrift gilt nicht für diese Kosten.'] },
                { title: 'Wie viel können Sie leihen?', text: ['Die Grenzen kommen von der Finanzaufsicht CSSF. Für einen ersten Hauptwohnsitz darf eine Bank bis zu 100 % des Wertes finanzieren. Für einen späteren Hauptwohnsitz liegt die Grenze normalerweise bei 90 %, für eine Wohnung zum Vermieten bei 80 %. Banken dürfen mehr Eigenanteil verlangen.'] },
                { title: 'Neubau', text: ['Bei einem Neubau zahlen Sie MwSt. auf das Gebäude: 17 %, oder 3 %, wenn Sie selbst dort wohnen, innerhalb bestimmter Grenzen. Der Rechner gilt nur für bestehende Wohnungen.'] },
            ],
        }),
    },

    support: {
        sources: [SOURCES.interest, SOURCES.subsidy, SOURCES.grant],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Mortgage interest in Luxembourg: tax deduction and state aid',
            intro: 'If you live in the home yourself, you can deduct your mortgage interest from your taxable income, up to a yearly limit. Depending on your income, the State may also pay part of the interest.',
            sections: [
                {
                    title: 'How much interest can you deduct?',
                    text: ['The limit counts per person in the household: you, a partner you are taxed with, and each child for whom you get a tax reduction. Year 1 is the calendar year in which the home is ready for you to use.'],
                    table: deductionTable('en', 'Interest you can deduct per year', ['Year', '1 person', '2 people', '4 people'], [['Years 1 and 2', 'All'], 'Years 3 to 6', 'Years 7 to 11', 'From year 12']),
                },
                { title: 'What it saves you', text: ['A deduction lowers your taxable income, not your tax bill euro for euro. The saving depends on your tax rate, so the calculator does not include it.', 'Before the home is ready for you to use, all interest and the costs of the mortgage deed are deductible.'] },
                { title: 'Interest subsidy', text: [`The State can take over 0.25% to 3.50% of the interest rate, depending on income and household. It counts at most ${e(200000)} of the loan, plus ${e(20000)} per dependent child, up to ${e(280000)}. In July 2026 the government announced higher amounts. On the day of our check, the official page still showed these ones.`] },
                { title: 'Home ownership grant', text: [`The “prime d’accession à la propriété” is a one-time grant of ${e(500)} to ${e(10000)}, depending on income and household. Income limits and other conditions apply.`] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Hypotheekrente in Luxemburg: renteaftrek en overheidssteun',
            intro: 'Woon je zelf in de woning, dan mag je de hypotheekrente aftrekken van je belastbaar inkomen, tot een jaarlijks maximum. Afhankelijk van je inkomen betaalt de staat misschien ook een deel van de rente.',
            sections: [
                {
                    title: 'Hoeveel rente mag je aftrekken?',
                    text: ['Het maximum telt per persoon in het gezin: jij, een partner met wie je samen belast wordt, en elk kind waarvoor je belastingvermindering krijgt. Jaar 1 is het kalenderjaar waarin de woning klaar is voor gebruik.'],
                    table: deductionTable('nl', 'Aftrekbare rente per jaar', ['Jaar', '1 persoon', '2 personen', '4 personen'], [['Jaar 1 en 2', 'Alles'], 'Jaar 3 tot 6', 'Jaar 7 tot 11', 'Vanaf jaar 12']),
                },
                { title: 'Wat levert het op?', text: ['Een aftrek verlaagt je belastbaar inkomen, niet je belasting euro voor euro. Het voordeel hangt af van je belastingtarief. Daarom zit het niet in de rekenmodule.', 'Zolang de woning nog niet klaar is voor gebruik, zijn alle rente en de kosten van de kredietakte aftrekbaar.'] },
                { title: 'Rentesubsidie', text: [`De staat kan 0,25% tot 3,50% van de rentevoet overnemen, afhankelijk van inkomen en gezin. Daarbij telt hoogstens ${e(200000)} van de lening mee, plus ${e(20000)} per kind ten laste, tot ${e(280000)}. In juli 2026 kondigde de regering hogere bedragen aan. Op de dag van onze controle stonden deze bedragen nog op de officiële pagina.`] },
                { title: 'Aankooppremie', text: [`De “prime d’accession à la propriété” is een eenmalige premie van ${e(500)} tot ${e(10000)}, afhankelijk van inkomen en gezin. Er gelden inkomensgrenzen en andere voorwaarden.`] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Intérêts d’un prêt immobilier au Luxembourg : déduction et aides',
            intro: 'Si vous habitez le logement, vous pouvez déduire les intérêts du prêt de votre revenu imposable, jusqu’à un plafond annuel. Selon vos revenus, l’État peut aussi payer une partie des intérêts.',
            sections: [
                {
                    title: 'Combien d’intérêts pouvez-vous déduire ?',
                    text: ['Le plafond compte par personne du ménage : vous, un partenaire imposé avec vous et chaque enfant qui donne droit à une modération d’impôt. L’année 1 est l’année civile où le logement est à votre disposition.'],
                    table: deductionTable('fr', 'Intérêts déductibles par an', ['Année', '1 personne', '2 personnes', '4 personnes'], [['Années 1 et 2', 'Tout'], 'Années 3 à 6', 'Années 7 à 11', 'Dès l’année 12']),
                },
                { title: 'Combien cela vous rapporte-t-il ?', text: ['Une déduction réduit votre revenu imposable, pas votre impôt euro pour euro. Le gain dépend de votre taux d’imposition : le calculateur ne le compte donc pas.', 'Tant que le logement n’est pas à votre disposition, tous les intérêts et les frais de l’acte de prêt sont déductibles.'] },
                { title: 'Subvention d’intérêt', text: [`L’État peut prendre en charge 0,25 % à 3,50 % du taux d’intérêt, selon les revenus et le ménage. Il compte au plus ${e(200000)} du prêt, plus ${e(20000)} par enfant à charge, jusqu’à ${e(280000)}. En juillet 2026, le gouvernement a annoncé des montants plus élevés. Le jour de notre vérification, la page officielle indiquait encore ceux-ci.`] },
                { title: 'Prime d’accession à la propriété', text: [`C’est une prime unique de ${e(500)} à ${e(10000)}, selon les revenus et le ménage. Des plafonds de revenus et d’autres conditions s’appliquent.`] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Hypothekenzinsen in Luxemburg: Steuerabzug und staatliche Beihilfen',
            intro: 'Wohnen Sie selbst in der Wohnung, können Sie die Hypothekenzinsen bis zu einer jährlichen Grenze von Ihrem steuerpflichtigen Einkommen abziehen. Je nach Einkommen zahlt der Staat vielleicht auch einen Teil der Zinsen.',
            sections: [
                {
                    title: 'Wie viel Zinsen können Sie abziehen?',
                    text: ['Die Grenze zählt pro Person im Haushalt: Sie, ein gemeinsam mit Ihnen besteuerter Partner und jedes Kind, für das Sie eine Steuerermäßigung erhalten. Jahr 1 ist das Kalenderjahr, in dem Ihnen die Wohnung zur Verfügung steht.'],
                    table: deductionTable('de', 'Abziehbare Zinsen pro Jahr', ['Jahr', '1 Person', '2 Personen', '4 Personen'], [['Jahr 1 und 2', 'Alles'], 'Jahr 3 bis 6', 'Jahr 7 bis 11', 'Ab Jahr 12']),
                },
                { title: 'Was bringt Ihnen das?', text: ['Ein Abzug senkt Ihr steuerpflichtiges Einkommen, nicht Ihre Steuer Euro für Euro. Der Vorteil hängt von Ihrem Steuersatz ab, deshalb ist er im Rechner nicht enthalten.', 'Solange Ihnen die Wohnung noch nicht zur Verfügung steht, sind alle Zinsen und die Kosten der Krediturkunde abziehbar.'] },
                { title: 'Zinssubvention', text: [`Der Staat kann 0,25 % bis 3,50 % des Zinssatzes übernehmen, je nach Einkommen und Haushalt. Dabei zählen höchstens ${e(200000)} des Kredits, plus ${e(20000)} je unterhaltsberechtigtem Kind, bis ${e(280000)}. Im Juli 2026 kündigte die Regierung höhere Beträge an. Am Tag unserer Prüfung standen auf der amtlichen Seite noch diese.`] },
                { title: 'Prämie für den Wohnungskauf', text: [`Die „prime d’accession à la propriété“ ist eine einmalige Prämie von ${e(500)} bis ${e(10000)}, je nach Einkommen und Haushalt. Es gelten Einkommensgrenzen und weitere Bedingungen.`] },
            ],
        }),
    },

    selling: {
        sources: [SOURCES.credit, SOURCES.early, SOURCES.gain, SOURCES.fees, SOURCES.rate],
        en: (e = (v) => euro(v, 'en')) => ({
            heading: 'Selling your home in Luxembourg after a few years: what price do you need?',
            intro: `If you sell soon after buying, the price has to cover more than the loan. In our example, a home bought for ${e(price)} must sell for ${e(saleAt(5).withInterest)} after five years to give back everything you paid.`,
            sections: [
                {
                    title: 'The price you need, year by year',
                    text: [`Example: one buyer who lives in the home, bought for ${e(price)} with a loan of ${e(loan)} over ${EXAMPLE.years} years at ${percent(EXAMPLE.rate / 100, 'en')}. The monthly payment is ${euroCents(payment, 'en')}.`],
                    table: saleTable('en', 'Selling price without a loss', ['Sold after', 'Interest paid', 'Without interest', 'With interest'], (n) => `${n} ${n === 1 ? 'year' : 'years'}`),
                },
                {
                    title: 'What the price has to cover',
                    list: ['The price you paid and all buying costs: tax, deeds and bank fees.', 'The interest you paid until the sale.', `The tax credit, if you lived there for less than 2 years. Here that is ${e(oneBuyer.credit)}. Legal interest comes on top and is not in the table.`, `The early repayment fee. After 2 years of living there, the law limits it to six months of interest on the first ${e(450000)} you repay. For the rest, and for an earlier sale, it depends on the bank’s loss. We count six months in every case.`, `The release of the mortgage: at most ${e(sellingCosts)} for the notary, with VAT. Add an agent if you use one.`],
                },
                { title: 'Tax on a profit', text: [`You pay no tax on the profit when you sell your main home. For another home sold within 5 years, the profit is taxed as normal income, up to 42%. After 5 years the rate is at most 21%, and the first ${e(50000)} of profit is free, or ${e(100000)} for a couple taxed together, once every 10 years. A contribution to the employment fund is added to the tax.`] },
                { title: 'With or without interest?', text: ['Interest is the price of living there with borrowed money, much as rent is. “Without interest” leaves it out. “With interest” counts every euro. If you would have paid rent otherwise, enter that rent in the calculator to see a fairer comparison.', 'Upkeep, insurance, renovation and property tax are not included.'] },
            ],
        }),
        nl: (e = (v) => euro(v, 'nl')) => ({
            heading: 'Je woning in Luxemburg na enkele jaren verkopen: welke prijs heb je nodig?',
            intro: `Verkoop je kort na de aankoop, dan moet de prijs meer dekken dan de lening. In ons voorbeeld moet een woning van ${e(price)} na vijf jaar ${e(saleAt(5).withInterest)} opbrengen om alles terug te krijgen wat je betaalde.`,
            sections: [
                {
                    title: 'De prijs die je nodig hebt, jaar per jaar',
                    text: [`Voorbeeld: één koper die zelf in de woning woont, gekocht voor ${e(price)} met een lening van ${e(loan)} op ${EXAMPLE.years} jaar aan ${percent(EXAMPLE.rate / 100, 'nl')}. De maandlast is ${euroCents(payment, 'nl')}.`],
                    table: saleTable('nl', 'Verkoopprijs zonder verlies', ['Verkoop na', 'Betaalde rente', 'Zonder rente', 'Met rente'], (n) => `${n} jaar`),
                },
                {
                    title: 'Wat moet de prijs dekken?',
                    list: ['De prijs die je betaalde en alle aankoopkosten: belasting, aktes en bankkosten.', 'De rente die je tot de verkoop betaalde.', `Het belastingkrediet, als je er minder dan 2 jaar woonde. Hier is dat ${e(oneBuyer.credit)}. De wettelijke rente komt erbij en staat niet in de tabel.`, `De vergoeding voor vervroegde terugbetaling. Woonde je er 2 jaar, dan beperkt de wet die tot zes maanden rente op de eerste ${e(450000)} die je terugbetaalt. Voor de rest, en bij een vroegere verkoop, hangt ze af van het verlies van de bank. Wij rekenen altijd met zes maanden.`, `De doorhaling van de hypotheek: hoogstens ${e(sellingCosts)} voor de notaris, inclusief btw. Tel er een makelaar bij als je die gebruikt.`],
                },
                { title: 'Belasting op winst', text: [`Verkoop je je hoofdverblijf, dan betaal je geen belasting op de winst. Voor een andere woning die je binnen 5 jaar verkoopt, wordt de winst belast als gewoon inkomen, tot 42%. Na 5 jaar is het tarief hoogstens 21%, en is de eerste ${e(50000)} winst vrij, of ${e(100000)} voor een koppel dat samen belast wordt, één keer per 10 jaar. Bovenop de belasting komt een bijdrage voor het werkgelegenheidsfonds.`] },
                { title: 'Met of zonder rente?', text: ['Rente is de prijs om er met geleend geld te wonen, net zoals huur. “Zonder rente” laat die weg. “Met rente” telt elke euro mee. Had je anders huur betaald? Vul die huur dan in de rekenmodule in voor een eerlijkere vergelijking.', 'Onderhoud, verzekeringen, renovatie en grondbelasting zijn niet inbegrepen.'] },
            ],
        }),
        fr: (e = (v) => euro(v, 'fr')) => ({
            heading: 'Revendre son logement au Luxembourg après quelques années : à quel prix ?',
            intro: `Si vous revendez peu après l’achat, le prix doit couvrir plus que le prêt. Dans notre exemple, un logement acheté ${e(price)} doit se vendre ${e(saleAt(5).withInterest)} après cinq ans pour que vous récupériez tout ce que vous avez payé.`,
            sections: [
                {
                    title: 'Le prix nécessaire, année par année',
                    text: [`Exemple : un acquéreur seul qui habite le logement, acheté ${e(price)} avec un prêt de ${e(loan)} sur ${EXAMPLE.years} ans à ${percent(EXAMPLE.rate / 100, 'fr')}. La mensualité est de ${euroCents(payment, 'fr')}.`],
                    table: saleTable('fr', 'Prix de vente sans perte', ['Vente après', 'Intérêts payés', 'Sans intérêts', 'Avec intérêts'], (n) => `${n} ${n === 1 ? 'an' : 'ans'}`),
                },
                {
                    title: 'Que doit couvrir le prix ?',
                    list: ['Le prix payé et tous les frais d’achat : droits, actes et frais bancaires.', 'Les intérêts payés jusqu’à la vente.', `Le crédit d’impôt, si vous y avez habité moins de 2 ans. Ici, cela fait ${e(oneBuyer.credit)}. Les intérêts légaux s’y ajoutent et ne sont pas dans le tableau.`, `L’indemnité de remboursement anticipé. Si vous y avez habité 2 ans, la loi la limite à six mois d’intérêts sur les premiers ${e(450000)} remboursés. Pour le reste, et pour une vente plus rapide, elle dépend de la perte de la banque. Nous comptons six mois dans tous les cas.`, `La mainlevée de l’hypothèque : au maximum ${e(sellingCosts)} pour le notaire, TVA comprise. Ajoutez une agence si vous en utilisez une.`],
                },
                { title: 'Impôt sur la plus-value', text: [`La vente de votre résidence principale est exonérée. Pour un autre logement vendu dans les 5 ans, le bénéfice est imposé comme un revenu ordinaire, jusqu’à 42 %. Après 5 ans, le taux est de 21 % au maximum et les premiers ${e(50000)} de bénéfice sont exonérés, ou ${e(100000)} pour un couple imposé ensemble, une fois tous les 10 ans. Une contribution au fonds pour l’emploi s’ajoute à l’impôt.`] },
                { title: 'Avec ou sans les intérêts ?', text: ['Les intérêts sont le prix à payer pour habiter le logement avec de l’argent emprunté, un peu comme un loyer. « Sans intérêts » ne les compte pas. « Avec intérêts » compte chaque euro. Si vous auriez payé un loyer autrement, indiquez-le dans le calculateur pour une comparaison plus juste.', 'L’entretien, les assurances, les rénovations et l’impôt foncier ne sont pas compris.'] },
            ],
        }),
        de: (e = (v) => euro(v, 'de')) => ({
            heading: 'Die Wohnung in Luxemburg nach einigen Jahren verkaufen: Welchen Preis brauchen Sie?',
            intro: `Verkaufen Sie kurz nach dem Kauf, muss der Preis mehr als den Kredit decken. In unserem Beispiel muss eine Wohnung, die für ${e(price)} gekauft wurde, nach fünf Jahren ${e(saleAt(5).withInterest)} einbringen, damit Sie alles zurückbekommen, was Sie bezahlt haben.`,
            sections: [
                {
                    title: 'Der nötige Preis, Jahr für Jahr',
                    text: [`Beispiel: ein einzelner Käufer, der selbst in der Wohnung wohnt, gekauft für ${e(price)} mit einem Kredit von ${e(loan)} über ${EXAMPLE.years} Jahre zu ${percent(EXAMPLE.rate / 100, 'de')}. Die Monatsrate beträgt ${euroCents(payment, 'de')}.`],
                    table: saleTable('de', 'Verkaufspreis ohne Verlust', ['Verkauf nach', 'Gezahlte Zinsen', 'Ohne Zinsen', 'Mit Zinsen'], (n) => `${n} ${n === 1 ? 'Jahr' : 'Jahren'}`),
                },
                {
                    title: 'Was muss der Preis decken?',
                    list: ['Den Kaufpreis und alle Kaufkosten: Gebühren, Urkunden und Bankkosten.', 'Die Zinsen, die Sie bis zum Verkauf gezahlt haben.', `Die Steuergutschrift, wenn Sie weniger als 2 Jahre dort gewohnt haben. Hier sind das ${e(oneBuyer.credit)}. Gesetzliche Zinsen kommen hinzu und stehen nicht in der Tabelle.`, `Die Entschädigung für die vorzeitige Rückzahlung. Haben Sie 2 Jahre dort gewohnt, begrenzt das Gesetz sie auf sechs Monate Zinsen auf die ersten ${e(450000)}, die Sie zurückzahlen. Für den Rest und bei einem früheren Verkauf hängt sie vom Verlust der Bank ab. Wir rechnen immer mit sechs Monaten.`, `Die Löschung der Hypothek: höchstens ${e(sellingCosts)} für den Notar, mit MwSt. Rechnen Sie einen Makler hinzu, wenn Sie einen nutzen.`],
                },
                { title: 'Steuer auf den Gewinn', text: [`Beim Verkauf Ihres Hauptwohnsitzes zahlen Sie keine Steuer auf den Gewinn. Verkaufen Sie eine andere Wohnung innerhalb von 5 Jahren, wird der Gewinn wie normales Einkommen besteuert, mit bis zu 42 %. Nach 5 Jahren beträgt der Satz höchstens 21 %, und die ersten ${e(50000)} Gewinn sind frei, oder ${e(100000)} für ein gemeinsam besteuertes Paar, einmal alle 10 Jahre. Zur Steuer kommt ein Beitrag zum Beschäftigungsfonds hinzu.`] },
                { title: 'Mit oder ohne Zinsen?', text: ['Zinsen sind der Preis dafür, mit geliehenem Geld zu wohnen, ähnlich wie eine Miete. „Ohne Zinsen“ lässt sie weg. „Mit Zinsen“ zählt jeden Euro. Hätten Sie sonst Miete gezahlt? Dann tragen Sie diese Miete im Rechner ein, um fairer zu vergleichen.', 'Unterhalt, Versicherungen, Renovierung und Grundsteuer sind nicht enthalten.'] },
            ],
        }),
    },
}
