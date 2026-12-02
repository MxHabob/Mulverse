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

  const sentinel = "#ff00ff";
  context.fillStyle = sentinel;
  context.fillStyle = value;
  if (
    context.fillStyle === sentinel &&
    value.toLowerCase() !== sentinel &&
    value.toLowerCase() !== "magenta"
  ) {
    throw new Error(`Invalid color token: ${name}`);
  }

  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return new Vector3(red / 255, green / 255, blue / 255);
}
