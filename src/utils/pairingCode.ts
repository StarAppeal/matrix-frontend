export const PAIRING_CODE_LENGTH = 6;

// Same normalization as the backend, so "k7f 2qx" and "K7F-2QX" are both accepted.
export const normalizePairingCode = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, "");

export const isCompletePairingCode = (input: string) =>
    normalizePairingCode(input).length === PAIRING_CODE_LENGTH;
