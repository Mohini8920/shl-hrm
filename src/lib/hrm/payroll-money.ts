export function toMinorUnits(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

export function formatMinorUnits(value: bigint): string {
  const unit = BigInt(100);
  return `${value / unit}.${(value % unit).toString().padStart(2, "0")}`;
}
