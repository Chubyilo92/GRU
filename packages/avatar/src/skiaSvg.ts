/**
 * Prepares an engine SVG for Skia's SVG module (react-native-skia, ImageSVG).
 *
 * Skia's SVG module gives <ellipse> an empty bounding box, so a gradient fill or a blur on an ellipse
 * comes out black or disappears (checked 15 Dec 2026 against Skia's SVG renderer; circles, rects and
 * paths are fine). Every ellipse is therefore rewritten as the identical shape drawn with two half arcs.
 * The drawing itself does not change: the golden test renders this version too and it must still match.
 *
 * Skia also draws an SVG at the size written on it (300 x 640), whatever the canvas size, so Sam would be
 * cropped on a smaller canvas. The SVG is given the canvas size instead; its viewBox then scales Sam to fit.
 */
const ELLIPSE = /<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)" style="([^"]*)"><\/ellipse>/g;

const ROOT_SIZE = /^(<svg [^>]*?)width="[^"]*" height="[^"]*"/;

export function toSkiaSvg(svg: string, size?: { width: number; height: number }): string {
  const sized = size
    ? svg.replace(ROOT_SIZE, `$1width="${+size.width.toFixed(2)}" height="${+size.height.toFixed(2)}"`)
    : svg;
  return sized.replace(ELLIPSE, (_m, cxs: string, cys: string, rxs: string, rys: string, style: string) => {
    const [cx, cy, rx, ry] = [cxs, cys, rxs, rys].map(Number) as [number, number, number, number];
    if (!(rx > 0 && ry > 0)) return ''; // SVG draws nothing for a zero or negative radius
    const d = `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
    return `<path d="${d}" style="${style}"></path>`;
  });
}
