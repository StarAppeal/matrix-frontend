// Service address for the imprint; never put a private home address here
export const OPERATOR = {
    name: "Oliver Meis",
    addressLines: ["c/o Autorenglück #14454", "Albert-Einstein-Straße 47", "02977 Hoyerswerda", "Deutschland"],
    email: "info@starappeal.tech",
} as const;

export const operatorAddress = () => [OPERATOR.name, ...OPERATOR.addressLines];

export const hasOperatorPlaceholders = () => operatorAddress().some((line) => /\[[^\]]*\]/.test(line));
