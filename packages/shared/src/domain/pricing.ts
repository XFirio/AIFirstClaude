/**
 * Pricing and duration lookup logic.
 * Pure functions — no Firebase dependencies.
 */

export interface PriceEntry {
  serviceTypeId: string;
  sizeCategoryId: string;
  priceMXN: number;
}

export interface DurationEntry {
  serviceTypeId: string;
  sizeCategoryId: string;
  durationMinutes: number;
}

export interface PricingLookupResult {
  found: boolean;
  priceMXN?: number;
  reason?: string;
}

export interface DurationLookupResult {
  found: boolean;
  durationMinutes?: number;
  reason?: string;
}

/**
 * Look up the price for a service/size combination.
 */
export function lookupPrice(
  matrix: PriceEntry[],
  serviceTypeId: string,
  sizeCategoryId: string
): PricingLookupResult {
  const entry = matrix.find(
    (e) => e.serviceTypeId === serviceTypeId && e.sizeCategoryId === sizeCategoryId
  );

  if (!entry) {
    return {
      found: false,
      reason: `No se encontró precio para servicio=${serviceTypeId} talla=${sizeCategoryId}`,
    };
  }

  return { found: true, priceMXN: entry.priceMXN };
}

/**
 * Look up the duration for a service/size combination.
 */
export function lookupDuration(
  matrix: DurationEntry[],
  serviceTypeId: string,
  sizeCategoryId: string
): DurationLookupResult {
  const entry = matrix.find(
    (e) => e.serviceTypeId === serviceTypeId && e.sizeCategoryId === sizeCategoryId
  );

  if (!entry) {
    return {
      found: false,
      reason: `No se encontró duración para servicio=${serviceTypeId} talla=${sizeCategoryId}`,
    };
  }

  return { found: true, durationMinutes: entry.durationMinutes };
}

/**
 * Validate a vehicle model -> size category mapping.
 * Returns the size category ID if found.
 */
export interface ModelSizeMapping {
  modelId: string;
  sizeCategoryId: string;
}

export function getVehicleSizeCategory(
  mappings: ModelSizeMapping[],
  modelId: string
): { found: boolean; sizeCategoryId?: string; reason?: string } {
  const mapping = mappings.find((m) => m.modelId === modelId);

  if (!mapping) {
    return {
      found: false,
      reason: `No se encontró categoría de tamaño para el modelo=${modelId}`,
    };
  }

  return { found: true, sizeCategoryId: mapping.sizeCategoryId };
}

/**
 * Build full pricing + duration summary for a vehicle + service combination.
 */
export function getPricingAndDuration(
  priceMatrix: PriceEntry[],
  durationMatrix: DurationEntry[],
  serviceTypeId: string,
  sizeCategoryId: string
): {
  price: PricingLookupResult;
  duration: DurationLookupResult;
  valid: boolean;
} {
  const price = lookupPrice(priceMatrix, serviceTypeId, sizeCategoryId);
  const duration = lookupDuration(durationMatrix, serviceTypeId, sizeCategoryId);
  return {
    price,
    duration,
    valid: price.found && duration.found,
  };
}
