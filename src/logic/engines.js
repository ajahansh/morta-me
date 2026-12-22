import { belgianMonthlyRate } from './mortgage.js'

// The names of the Belgian tax options are in src/i18n.js, by `id`.
// Only countries with `enabled: true` are shown. NL and FR stay hidden until their rules are checked.
export const Engines = {
    BE: {
        name: "Belgium",
        code: "BE",
        enabled: true,
        locale: "de-BE",
        flag: "https://flagcdn.com/w80/be.png",
        currency: "€",
        calculateMonthlyRate: belgianMonthlyRate,
        maxLTV: 1.00,
        defaultTaxes: [
            { id: 'be_fl_own', regime: 'flandersOwnHome', ownHome: true },
            { id: 'be_fl_other', regime: 'flandersOther', ownHome: false },
            { id: 'be_bru_own', regime: 'brusselsOwnHome', ownHome: true },
            { id: 'be_bru_other', regime: 'brusselsOther', ownHome: false },
            { id: 'be_wal_own', regime: 'walloniaOwnHome', ownHome: true },
            { id: 'be_wal_other', regime: 'walloniaOther', ownHome: false },
            { id: 'be_custom', regime: null, ownHome: false }
        ]
    },
    NL: {
        name: "Netherlands",
        code: "NL",
        enabled: false,
        locale: "nl-NL",
        flag: "https://flagcdn.com/w80/nl.png",
        currency: "€",
        calculateMonthlyRate: (annualRate) => annualRate > 0 ? (annualRate / 100) / 12 : 0,
        maxLTV: 1.00,
        labels: {
            misc: "Kadaster / Notar",
            tax: "Overdrachtsbelasting",
            regTitle: "Transfer Tax"
        },
        regulations: [
            { label: "Loan-to-Value", value: "Up to 100% of the property value allowed." },
            { label: "Tax Credit", value: "Hypotheekrenteaftrek allows interest deduction from taxable income." },
            { label: "NHG Guarantee", value: "Possible for homes under the price limit, reducing interest rates." }
        ],
        defaultTaxes: [
            { id: 'nl_std', label: 'Standard - 2%', rate: 0.02 },
            { id: 'nl_starter', label: 'Starter (Exempt) - 0%', rate: 0.00 },
            { id: 'nl_invest', label: 'Investor - 10.4%', rate: 0.104 },
            { id: 'nl_custom', label: 'Custom %', rate: null }
        ]
    },
    FR: {
        name: "France",
        code: "FR",
        enabled: false,
        locale: "fr-FR",
        flag: "https://flagcdn.com/w80/fr.png",
        currency: "€",
        calculateMonthlyRate: (annualRate) => annualRate > 0 ? (annualRate / 100) / 12 : 0,
        maxLTV: 1.00,
        labels: {
            misc: "Frais de dossier",
            tax: "TVA",
            regTitle: "Droits d'enregistrement"
        },
        regulations: [
            { label: "Debt Ratio", value: "Strict limit of 35% of household net income." },
            { label: "LTV", value: "Up to 100% possible for 'Prêt à Taux Zéro' (PTZ) eligible homes." },
            { label: "Insurance", value: "Borrower insurance (Assurance Emprunteur) is mandatory and strictly regulated." }
        ],
        defaultTaxes: [
            { id: 'fr_old', label: 'Ancien - 8%', rate: 0.08 },
            { id: 'fr_new', label: 'Neuf - 2%', rate: 0.02 },
            { id: 'fr_custom', label: 'Custom %', rate: null }
        ]
    }
}
