// Same quadratic curve as the controller (render/display.rs::brightness_to_pwm)
export function brightnessToPwm(percent: number): number {
    const p = Math.min(100, Math.max(0, Math.round(percent)));
    if (p === 0) return 0;
    return Math.max(1, Math.floor((255 * p * p) / 10_000));
}

// LEDs emit light linear to the PWM duty cycle, screens expect gamma-encoded values; without the
// encoding 50 % looked like a greyed-out preview. Never dimmed below a quarter, or low settings would look black.
const SCREEN_GAMMA = 2.2;
export function displayBrightnessFactor(percent: number): number {
    return 0.25 + 0.75 * Math.pow(brightnessToPwm(percent) / 255, 1 / SCREEN_GAMMA);
}
