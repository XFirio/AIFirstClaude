import {
  lookupPrice,
  lookupDuration,
  getVehicleSizeCategory,
  getPricingAndDuration,
  PriceEntry,
  DurationEntry,
  ModelSizeMapping,
} from '../pricing';

const priceMatrix: PriceEntry[] = [
  { serviceTypeId: 'scw-express', sizeCategoryId: 'coche', priceMXN: 299 },
  { serviceTypeId: 'scw-express', sizeCategoryId: 'camioneta', priceMXN: 399 },
  { serviceTypeId: 'scw-gold', sizeCategoryId: 'coche', priceMXN: 599 },
  { serviceTypeId: 'scw-gold', sizeCategoryId: 'camioneta', priceMXN: 799 },
];

const durationMatrix: DurationEntry[] = [
  { serviceTypeId: 'scw-express', sizeCategoryId: 'coche', durationMinutes: 45 },
  { serviceTypeId: 'scw-express', sizeCategoryId: 'camioneta', durationMinutes: 60 },
  { serviceTypeId: 'scw-gold', sizeCategoryId: 'coche', durationMinutes: 90 },
  { serviceTypeId: 'scw-gold', sizeCategoryId: 'camioneta', durationMinutes: 120 },
];

const modelMappings: ModelSizeMapping[] = [
  { modelId: 'model-civic', sizeCategoryId: 'coche' },
  { modelId: 'model-highlander', sizeCategoryId: 'camioneta' },
];

describe('lookupPrice', () => {
  it('returns correct price for existing combination', () => {
    const result = lookupPrice(priceMatrix, 'scw-express', 'coche');
    expect(result.found).toBe(true);
    expect(result.priceMXN).toBe(299);
  });

  it('returns not found for missing combination', () => {
    const result = lookupPrice(priceMatrix, 'scw-black', 'coche');
    expect(result.found).toBe(false);
    expect(result.reason).toContain('scw-black');
  });

  it('differentiates by size category', () => {
    const coche = lookupPrice(priceMatrix, 'scw-express', 'coche');
    const camioneta = lookupPrice(priceMatrix, 'scw-express', 'camioneta');
    expect(coche.priceMXN).toBe(299);
    expect(camioneta.priceMXN).toBe(399);
  });
});

describe('lookupDuration', () => {
  it('returns correct duration for existing combination', () => {
    const result = lookupDuration(durationMatrix, 'scw-express', 'coche');
    expect(result.found).toBe(true);
    expect(result.durationMinutes).toBe(45);
  });

  it('returns not found for missing combination', () => {
    const result = lookupDuration(durationMatrix, 'scw-platinum', 'van');
    expect(result.found).toBe(false);
  });
});

describe('getVehicleSizeCategory', () => {
  it('returns size category for known model', () => {
    const result = getVehicleSizeCategory(modelMappings, 'model-civic');
    expect(result.found).toBe(true);
    expect(result.sizeCategoryId).toBe('coche');
  });

  it('returns not found for unknown model', () => {
    const result = getVehicleSizeCategory(modelMappings, 'model-unknown');
    expect(result.found).toBe(false);
    expect(result.reason).toContain('model-unknown');
  });
});

describe('getPricingAndDuration', () => {
  it('returns both price and duration when both exist', () => {
    const result = getPricingAndDuration(priceMatrix, durationMatrix, 'scw-gold', 'coche');
    expect(result.valid).toBe(true);
    expect(result.price.priceMXN).toBe(599);
    expect(result.duration.durationMinutes).toBe(90);
  });

  it('returns invalid when price missing', () => {
    const result = getPricingAndDuration(priceMatrix, durationMatrix, 'scw-black', 'coche');
    expect(result.valid).toBe(false);
    expect(result.price.found).toBe(false);
  });
});
