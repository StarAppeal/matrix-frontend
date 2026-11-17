// Placeholders until the service address for the imprint is settled; never put a private home address here
export const OPERATOR = {
    name: "[Name]",
    addressLines: ["[Straße und Hausnummer, ggf. c/o]", "[PLZ Ort]", "Deutschland"],
    email: "info@starappeal.tech",
} as const;

export const operatorAddress = () => [OPERATOR.name, ...OPERATOR.addressLines];

export const hasOperatorPlaceholders = () => operatorAddress().some((line) => /\[[^\]]*\]/.test(line));
