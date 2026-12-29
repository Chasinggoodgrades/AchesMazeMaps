const PATH_WIDTH = 34;
const LANE_SPACING = 74;
const RUNNER_SPEED = 120;

type Point = [x: number, y: number];

interface Wisp {
  x: number;
  y: number;
  /** Up and down its lane, rather than across it. */
  isAlong: boolean;
  reach: number;
  speed: number;
  phase: number;
}

interface Scene {
  width: number;
  height: number;
  points: Point[];
  wisps: Wisp[];
  /** The path, drawn once. */
  ground: HTMLCanvasElement;
}

/** The same numbers every time, so the path doesn't change as the window does. */
function randomFrom(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function planScene(width: number, height: number, scale: number): Scene {
  const random = randomFrom(7);
  const points: Point[] = [[-60, height * 0.3]];
  const wisps: Wisp[] = [];
  // Every lane is there between these heights.
  const from = height * 0.32;
  const to = height * 0.7;
  let y = height * 0.3;
  let isDown = true;
  for (let x = LANE_SPACING * 0.4; x < width + LANE_SPACING; x += LANE_SPACING) {
    points.push([x, y]);
    y = height * (isDown ? 0.72 + 0.22 * random() : 0.06 + 0.24 * random());
    points.push([x, y]);
    isDown = !isDown;
    wisps.push(
      { x, y: from + (to - from) * random(), isAlong: false, reach: PATH_WIDTH * 0.9, speed: 0.5 + 0.6 * random(), phase: 6 * random() },
      { x, y: (from + to) / 2, isAlong: true, reach: (to - from) * (0.3 + 0.2 * random()), speed: 0.5 + 0.6 * random(), phase: 6 * random() },
    );
  }

  return { width, height, points, wisps, ground: drawGround(points, width, height, scale) };
}

function drawGround(points: Point[], width: number, height: number, scale: number) {
  const ground = document.createElement("canvas");
  ground.width = Math.max(1, width * scale);
  ground.height = Math.max(1, height * scale);
  const context = ground.getContext("2d")!;
  context.scale(scale, scale);
  context.lineJoin = "round";
  const layers: [width: number, colour: string][] = [
    [PATH_WIDTH + 16, "#090b12"],
    [PATH_WIDTH + 5, "#4f86b0"],
    [PATH_WIDTH, "#275273"],
    [PATH_WIDTH * 0.35, "#2f6188"],
  ];
  for (const [lineWidth, colour] of layers) {
    context.beginPath();
    for (const [x, y] of points) context.lineTo(x, y);
    context.lineWidth = lineWidth;
    context.strokeStyle = colour;
    context.stroke();
  }

  return ground;
}

/** The point this far along the path, which starts again at its end. */
function pointAt(points: Point[], distance: number): Point {
  const pieces = points.slice(1).map((to, i) => {
    const from = points[i]!;
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });
  let left = distance % pieces.reduce((sum, piece) => sum + piece.length, 0);
  for (const { from, to, length } of pieces) {
    if (left < length) return [from[0] + ((to[0] - from[0]) * left) / length, from[1] + ((to[1] - from[1]) * left) / length];
    left -= length;
  }

  return points[0]!;
}

function drawGlow(context: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string) {
  const light = context.createRadialGradient(x, y, 0, x, y, size);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.25, colour);
  light.addColorStop(1, "transparent");
  context.fillStyle = light;
  context.fillRect(x - size, y - size, 2 * size, 2 * size);
}

function drawScene(context: CanvasRenderingContext2D, { width, height, points, wisps, ground }: Scene, seconds: number) {
  context.clearRect(0, 0, width, height);
  context.drawImage(ground, 0, 0, width, height);
  for (const { x, y, isAlong, reach, speed, phase } of wisps) {
    const off = Math.sin(seconds * speed + phase) * reach;
    drawGlow(context, isAlong ? x : x + off, isAlong ? y + off : y, 20, "#86c8ff88");
  }

  const [x, y] = pointAt(points, seconds * RUNNER_SPEED);
  drawGlow(context, x, y, 26, "#ec5441aa");
}

/** Draws until the function it returns is called. Stands still out of view, and for who prefers less motion. */
export function startPath(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d")!;
  const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");
  let scene: Scene | null = null;
  let isInView = true;
  let request = 0;

  function draw(ms: number) {
    if (scene) drawScene(context, scene, ms / 1000);
    request = isInView && !prefersStill.matches ? requestAnimationFrame(draw) : 0;
  }

  function redraw() {
    cancelAnimationFrame(request);
    request = requestAnimationFrame(draw);
  }

  const resized = new ResizeObserver(() => {
    const scale = Math.min(2, devicePixelRatio || 1);
    const { clientWidth: width, clientHeight: height } = canvas;
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    scene = planScene(width, height, scale);
    redraw();
  });
  const scrolled = new IntersectionObserver((entries) => {
    isInView = entries.at(-1)!.isIntersecting;
    redraw();
  });
  resized.observe(canvas);
  scrolled.observe(canvas);
  prefersStill.addEventListener("change", redraw);

  return () => {
    cancelAnimationFrame(request);
    resized.disconnect();
    scrolled.disconnect();
    prefersStill.removeEventListener("change", redraw);
  };
}
