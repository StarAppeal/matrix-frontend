// A string is a paragraph, an array a bullet list
export type LegalBlock = string | readonly string[];

export type LegalSection = {
    heading?: string;
    blocks: readonly LegalBlock[];
};

export type LegalDocument = {
    title: string;
    updated: string;
    note?: string;
    sections: readonly LegalSection[];
};

export type LegalLanguage = "de" | "en";
