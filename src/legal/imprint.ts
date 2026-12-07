import { OPERATOR, operatorAddress } from "./operator";
import { LegalDocument, LegalLanguage } from "./types";

export const IMPRINT: Record<LegalLanguage, LegalDocument> = {
    de: {
        title: "Impressum",
        updated: "Stand: 28. November 2026",
        sections: [
            {
                heading: "Angaben gemäß § 5 DDG und § 18 Abs. 1 MStV",
                blocks: [operatorAddress().join("\n")],
            },
            {
                heading: "Kontakt",
                blocks: [`E-Mail: ${OPERATOR.email}`],
            },
        ],
    },
    en: {
        title: "Legal notice",
        updated: "Last updated: 28 November 2026",
        note: "This translation is provided for convenience; the German version is legally binding.",
        sections: [
            {
                heading: "Information pursuant to § 5 DDG and § 18 (1) MStV",
                blocks: [operatorAddress().join("\n")],
            },
            {
                heading: "Contact",
                blocks: [`Email: ${OPERATOR.email}`],
            },
        ],
    },
};
