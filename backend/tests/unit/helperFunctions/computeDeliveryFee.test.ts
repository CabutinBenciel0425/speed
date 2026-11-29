import { describe, expect, test } from "vitest";
import { computeDeliveryFee } from "../../../services/delivery.service";
import {
  BASE_DELIVERY_FEE,
  MINIMUM_DISTANCE,
  MINIMUM_DISTANCE_WITH_ADDITIONAL,
  PRICE_PER_MINIMUM_DISTANCE,
} from "../../../config/constants";

describe("Flat Fee", () => {
  test("zero distance", () => {
    const computedFee = computeDeliveryFee(0);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("small positive distance below minimum", () => {
    const computedFee = computeDeliveryFee(1.3);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("exactly equal to minimum", () => {
    const computedFee = computeDeliveryFee(4);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("exactly equal to minimum", () => {
    const computedFee = computeDeliveryFee(4);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });
});

describe("Boundary Transition", () => {
  test("just barely above minimum", () => {
    const computedFee = computeDeliveryFee(4.00001);

    expect(computedFee).toBe(BASE_DELIVERY_FEE + 5);
  });

  test("minimum with added exactly 1 block", () => {
    const distanceKm = 5;
    const computedFee = computeDeliveryFee(distanceKm);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });
  test("minimum with an epsilon sign", () => {
    const distanceKm = 5;
    const computedFee = computeDeliveryFee(distanceKm + Number.EPSILON);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });
});

describe("Extra Blocks", () => {
  test("exactly two blocks over the minimum", () => {
    const distanceKm = 6;
    const computedFee = computeDeliveryFee(6);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });

  test("exactly N blocks over the minimum", () => {
    const distanceKm = 20;
    const computedFee = computeDeliveryFee(20);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });

  test("distance in the middle of the block", () => {
    const distanceKm = 8.5;
    const computedFee = computeDeliveryFee(8.5);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });

  test("a hair under a whole block", () => {
    const distanceKm = 9.999;
    const computedFee = computeDeliveryFee(9.999);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });

  test("a hair over a whole block", () => {
    const distanceKm = 6.001;
    const computedFee = computeDeliveryFee(6.001);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });
});

describe("Large Distance", () => {
  test("very large distance", () => {
    const distanceKm = 100;
    const computedFee = computeDeliveryFee(distanceKm);

    expect(computedFee).toBe(
      BASE_DELIVERY_FEE +
        Math.ceil(distanceKm - MINIMUM_DISTANCE) * PRICE_PER_MINIMUM_DISTANCE,
    );
  });
  test("monotonicity", () => {
    const distanceKm1 = 15;
    const distanceKm2 = 20;
    const distanceKm3 = 25;
    const computedFee1 = computeDeliveryFee(distanceKm1);
    const computedFee2 = computeDeliveryFee(distanceKm2);
    const computedFee3 = computeDeliveryFee(distanceKm3);

    expect(computedFee3).toBeGreaterThan(computedFee2);
    expect(computedFee2).toBeGreaterThan(computedFee1);
  });
  test("step function shape", () => {
    const distanceKm1 = 8.001;
    const distanceKm2 = 8.501;
    const computedFee1 = computeDeliveryFee(distanceKm1);
    const computedFee2 = computeDeliveryFee(distanceKm2);

    expect(computedFee1).toBe(computedFee2);
  });
});

describe("Defensive Cases", () => {
  test("zero distance", () => {
    const computedFee = computeDeliveryFee(0);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("negative distance", () => {
    const computedFee = computeDeliveryFee(-2);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("NaN distance", () => {
    const computedFee = computeDeliveryFee(NaN);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });

  test("infinity distance", () => {
    const computedFee = computeDeliveryFee(Infinity);

    expect(computedFee).toBe(BASE_DELIVERY_FEE);
  });
});
