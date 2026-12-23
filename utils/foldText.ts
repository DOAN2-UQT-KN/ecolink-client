/** Ignores case and Vietnamese diacritics (đ = d). */
export const fold = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d").trim();
