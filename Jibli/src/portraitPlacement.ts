import type { FaceDetector } from "@mediapipe/tasks-vision";

export type PortraitFace = { x: number; y: number; width: number; height: number };
export function portraitFaceVisible(placement:{x:number;y:number;width:number;height:number}, face?:PortraitFace): boolean {
  if (!face) return true;
  return placement.x+face.x*placement.width>=-1 && placement.y+face.y*placement.height>=-1 &&
    placement.x+(face.x+face.width)*placement.width<=101 && placement.y+(face.y+face.height)*placement.height<=101;
}
let detector: Promise<FaceDetector> | undefined;

/** Face locations stay on the device; no client image is uploaded for detection. */
export async function portraitFace(image: HTMLImageElement): Promise<PortraitFace | undefined> {
  if (!detector) detector = (async () => {
    const { FaceDetector, FilesetResolver } = await import("@mediapipe/tasks-vision");
    return FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks("/photo-cutout/wasm"), {
      baseOptions: { modelAssetPath: "/photo-cutout/blaze_face_short_range.tflite" },
      runningMode: "IMAGE", minDetectionConfidence: .6,
    });
  })().catch(error => { detector = undefined; throw error; });
  const result = (await detector).detect(image);
  // A group photo is ambiguous: retain the full image and the client's crop controls.
  if (result.detections.length !== 1) return;
  const face = result.detections[0].boundingBox;
  if (!face || face.width <= 0 || face.height <= 0) return;
  return { x: face.originX / image.naturalWidth, y: face.originY / image.naturalHeight,
    width: face.width / image.naturalWidth, height: face.height / image.naturalHeight };
}

export function portraitPlacement(photoRatio: number, targetRatio: number, zoom: number, px: number, py: number, face?: PortraitFace, framed = false, headAnchor?: [number, number]) {
  const fit = framed ? Math.max : Math.min;
  let width = fit(100, 100 * photoRatio / targetRatio) * zoom;
  let height = fit(100, 100 * targetRatio / photoRatio) * zoom;
  if (face) {
    // Wide, shallow frames need a height limit as well as a width limit.
    // Otherwise a correctly centered face can still lose its forehead or chin.
    width = Math.min(600, (framed ? 68 : 32) / face.width,
      (framed ? 80 : 60) * photoRatio / (targetRatio * face.height)) * zoom;
    height = width * targetRatio / photoRatio;
    // A face detector excludes the hair. Leave a quarter-face of headroom
    // beneath the hat's brim, and keep that contact point stable while zooming.
    return { width, height, x: (headAnchor?.[0] ?? 50) - (face.x + face.width / 2) * width + (50 - px) * Math.max(1, width / 100),
      y: headAnchor
        ? headAnchor[1] - (face.y - face.height * .25) * height + (50 - py) * Math.max(1, height / 100)
        : (framed ? 46 : 40) - (face.y + face.height / 2) * height + (50 - py) * Math.max(1, height / 100) };
  }
  return { width, height, x: (100 - width) * px / 100, y: (100 - height) * py / 100 };
}
