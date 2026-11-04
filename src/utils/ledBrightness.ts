// Same quadratic curve as the controller (render/display.rs::brightness_to_pwm)
export function brightnessToPwm(percent: number): number {
    const p = Math.min(100, Math.max(0, Math.round(percent)));
    if (p === 0) return 0;
    return Math.max(1, Math.floor((255 * p * p) / 10_000));
}

// The browser view is never dimmed below a quarter, otherwise low settings would look black
export function displayBrightnessFactor(percent: number): number {
    return 0.25 + 0.75 * (brightnessToPwm(percent) / 255);
}
