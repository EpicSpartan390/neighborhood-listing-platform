import { expect, it, vi } from "vitest";

import {
  loadSavedPropertyIds,
  parseSavedPropertyIds,
  SAVED_PROPERTIES_STORAGE_KEY,
  storeSavedPropertyIds,
  toggleSavedPropertyId,
} from "../src/lib/savedProperties";

it("parses unique saved property IDs", () => {
  expect(parseSavedPropertyIds('["one","two","one"]')).toEqual([
    "one",
    "two",
  ]);
});

it.each([null, "not JSON", "{}", "[null,1,\"\"]"])(
  "treats invalid saved data as an empty collection: %j",
  (value) => {
    expect(parseSavedPropertyIds(value)).toEqual([]);
  },
);

it("loads saved property IDs from the application storage key", () => {
  const storage = {
    getItem: vi.fn().mockReturnValue('["property-one"]'),
    setItem: vi.fn(),
  };

  expect(loadSavedPropertyIds(storage)).toEqual(["property-one"]);
  expect(storage.getItem).toHaveBeenCalledWith(SAVED_PROPERTIES_STORAGE_KEY);
});

it("does not crash when browser storage is unavailable", () => {
  const storage = {
    getItem: vi.fn(() => {
      throw new DOMException("Blocked", "SecurityError");
    }),
    setItem: vi.fn(() => {
      throw new DOMException("Blocked", "SecurityError");
    }),
  };

  expect(loadSavedPropertyIds(storage)).toEqual([]);
  expect(storeSavedPropertyIds(storage, ["property-one"])).toBe(false);
});

it("stores a unique collection of property IDs", () => {
  const storage = {
    getItem: vi.fn(),
    setItem: vi.fn(),
  };

  expect(storeSavedPropertyIds(storage, ["one", "one", "two"])).toBe(true);
  expect(storage.setItem).toHaveBeenCalledWith(
    SAVED_PROPERTIES_STORAGE_KEY,
    '["one","two"]',
  );
});

it("adds and removes a property ID without mutating the input", () => {
  const original = ["one"];
  const added = toggleSavedPropertyId(original, "two");

  expect(added).toEqual(["one", "two"]);
  expect(original).toEqual(["one"]);
  expect(toggleSavedPropertyId(added, "one")).toEqual(["two"]);
});
