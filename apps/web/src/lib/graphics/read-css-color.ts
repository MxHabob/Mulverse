import { Vector3 } from "three";

export function readCssColor(name: string): Vector3 {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  if (!value) throw new Error(`Missing color token: ${name}`);

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error(`Unable to resolve color token: ${name}`);

  context.fillStyle = "#000000";
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;

  if (
    red === 0 &&
    green === 0 &&
    blue === 0 &&
    value !== "#000000" &&
    value !== "rgb(0, 0, 0)"
  ) {
    throw new Error(`Invalid color token: ${name}`);
  }

  return new Vector3(red / 255, green / 255, blue / 255);
}
