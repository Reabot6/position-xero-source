export function calculateRevenue(value, leads, closeRate) {
  if (
    ![value, leads, closeRate].every(Number.isFinite) ||
    value < 0 ||
    leads < 0 ||
    closeRate < 0 ||
    closeRate > 100
  )
    throw new RangeError('Invalid revenue inputs');
  const customers = (leads * closeRate) / 100;
  const monthly = value * customers;
  return { customers, monthly, yearly: monthly * 12 };
}
