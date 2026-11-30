export function isWithinPastMonth(birthDate, currentDate = new Date()) {
  if (typeof birthDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    return false;
  }

  const productDate = Date.parse(`${birthDate}T00:00:00.000Z`);
  if (!Number.isFinite(productDate)) {
    return false;
  }

  const today = Date.UTC(
    currentDate.getUTCFullYear(),
    currentDate.getUTCMonth(),
    currentDate.getUTCDate()
  );
  const oneMonthAgo = today - (30 * 24 * 60 * 60 * 1000);

  return productDate >= oneMonthAgo && productDate <= today;
}

export function isNewRelease(product, currentDate = new Date()) {
  return Boolean(product?.newRelease) || isWithinPastMonth(product?.birthDate, currentDate);
}
