export const SAVED_PROPERTIES_STORAGE_KEY =
  "neighborhood-listing-platform.saved-property-ids";

type SavedPropertiesStorage = Pick<Storage, "getItem" | "setItem">;

export function parseSavedPropertyIds(value: string | null): string[] {
  if (value === null) return [];

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) return [];

    return [...new Set(
      parsed.filter(
        (propertyId): propertyId is string =>
          typeof propertyId === "string" && propertyId.length > 0,
      ),
    )];
  } catch {
    return [];
  }
}

export function loadSavedPropertyIds(storage: SavedPropertiesStorage): string[] {
  try {
    return parseSavedPropertyIds(storage.getItem(SAVED_PROPERTIES_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function storeSavedPropertyIds(
  storage: SavedPropertiesStorage,
  propertyIds: string[],
): boolean {
  try {
    storage.setItem(
      SAVED_PROPERTIES_STORAGE_KEY,
      JSON.stringify([...new Set(propertyIds)]),
    );
    return true;
  } catch {
    return false;
  }
}

export function toggleSavedPropertyId(
  propertyIds: string[],
  propertyId: string,
): string[] {
  return propertyIds.includes(propertyId)
    ? propertyIds.filter((savedId) => savedId !== propertyId)
    : [...propertyIds, propertyId];
}
