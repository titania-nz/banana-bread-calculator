type ScaleInput = 'count' | 'weight';
type Customization = 'metric_units' | 'us_units' | 'custom_add_in_added' | 'custom_add_in_removed';

function track(name: string, count: number, details: Record<string, string>) {
  if (!Number.isInteger(count) || count < 1 || count > 100) return;
  const tag = (window as Window & {
    gtag?: (command: 'event', event: string, params: Record<string, string | number>) => void;
  }).gtag;
  // Use the existing tag and its consent settings. Never load another tracker or retry.
  tag?.('event', name, { banana_count: count, banana_quantity: `bananas_${count}`, ...details });
}

export function recordScale(count: number, input: ScaleInput) {
  track('recipe_scaled', count, { scaling_input: input });
}

export function recordCustomization(count: number, customization: Customization) {
  track('recipe_customized', count, { customization_control: customization });
}
