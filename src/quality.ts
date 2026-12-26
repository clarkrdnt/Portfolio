// Limit GPU work on entry-level devices and honor browser data saving.
const device = navigator as Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};
export const lightGraphics = Boolean(
  device.connection?.saveData ||
  matchMedia("(pointer: coarse) and (max-width: 760px)").matches ||
  (device.deviceMemory ?? 8) <= 4 ||
  (device.hardwareConcurrency ?? 8) <= 4,
);

export const compactView = matchMedia("(max-width: 600px)");
