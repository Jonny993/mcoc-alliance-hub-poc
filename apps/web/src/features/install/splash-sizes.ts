/** Launch screen background: the default theme's page colour, same as the web manifest. */
export const SPLASH_BACKGROUND = "#0a0e24";

/** One iPhone or iPad portrait screen: size in CSS pixels and device pixel ratio. */
interface SplashDevice {
  width: number;
  height: number;
  ratio: number;
}

/** Every iOS screen size the home-screen app can launch on (iOS wants an exact match per size). */
export const splashDevices: readonly SplashDevice[] = [
  { width: 440, height: 956, ratio: 3 },
  { width: 420, height: 912, ratio: 3 },
  { width: 402, height: 874, ratio: 3 },
  { width: 430, height: 932, ratio: 3 },
  { width: 393, height: 852, ratio: 3 },
  { width: 428, height: 926, ratio: 3 },
  { width: 390, height: 844, ratio: 3 },
  { width: 414, height: 896, ratio: 3 },
  { width: 414, height: 896, ratio: 2 },
  { width: 375, height: 812, ratio: 3 },
  { width: 414, height: 736, ratio: 3 },
  { width: 375, height: 667, ratio: 2 },
  { width: 320, height: 568, ratio: 2 },
  { width: 1024, height: 1366, ratio: 2 },
  { width: 834, height: 1194, ratio: 2 },
  { width: 834, height: 1112, ratio: 2 },
  { width: 820, height: 1180, ratio: 2 },
  { width: 810, height: 1080, ratio: 2 },
  { width: 768, height: 1024, ratio: 2 },
  { width: 744, height: 1133, ratio: 2 },
];

/** Pixel size of the launch image for a device. */
export function splashPixels(device: SplashDevice): { width: number; height: number } {
  return { width: device.width * device.ratio, height: device.height * device.ratio };
}

export function splashUrl(device: SplashDevice): string {
  const { width, height } = splashPixels(device);
  return `/api/splash?w=${width}&h=${height}`;
}

/** True when w x h is one of the declared launch images (stops arbitrary sizes being rendered). */
export function isSplashSize(width: number, height: number): boolean {
  return splashDevices.some((d) => {
    const px = splashPixels(d);
    return px.width === width && px.height === height;
  });
}

/** `startupImage` entries for the page metadata: iOS picks the one whose media query matches. */
export const splashStartupImages = splashDevices.map((device) => ({
  url: splashUrl(device),
  media: `(device-width: ${device.width}px) and (device-height: ${device.height}px) and (-webkit-device-pixel-ratio: ${device.ratio}) and (orientation: portrait)`,
}));
