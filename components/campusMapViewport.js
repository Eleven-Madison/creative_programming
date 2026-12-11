export const MAP_ZOOM = { min: 0.75, max: 5, step: 1.35 };
export const CENTERED_CAMERA = { zoom: 1, x: 0, y: 0 };

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createMapFrame(map, viewport, {
  isHome = false, isRouteMap = false, topInset = 0, projectedRoute = [],
} = {}) {
  const { width, height } = viewport;
  const inset = isRouteMap ? clamp(topInset, 0, Math.max(0, height - 80)) : 0;
  const visibleHeight = height - inset;
  const centerX = width / 2;
  const centerY = inset + visibleHeight / 2;
  const compactControls = isRouteMap && visibleHeight < 240;
  if (!map) return { scale: 0, centerX, centerY, originX: centerX, originY: centerY, topInset: inset, compactControls };

  const routePaddingX = isRouteMap ? 36 : 18;
  const routePaddingY = isRouteMap ? 36 : isHome ? 84 : 18;
  const availableWidth = Math.max(1, width - routePaddingX * 2);
  const availableHeight = Math.max(1, visibleHeight - routePaddingY * 2);
  const { focusSize } = map;
  let scale = Math.min(availableWidth / focusSize.width, availableHeight / focusSize.height);
  let targetX = 0;
  let targetY = 0;

  if (projectedRoute.length) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const { x, y } of projectedRoute) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    targetX = (left + right) / 2;
    targetY = (top + bottom) / 2;
    scale = Math.min(
      availableWidth / Math.max(right - left, 1),
      availableHeight / Math.max(bottom - top, 1),
      width / (focusSize.width * 0.7),
    );
  }

  return {
    scale: width > 0 && height > 0 ? scale : 0,
    centerX,
    centerY,
    originX: centerX - targetX * scale,
    originY: centerY - targetY * scale,
    topInset: inset,
    compactControls,
  };
}

export function mapTransform(frame, camera) {
  const scale = frame.scale * camera.zoom;
  const x = frame.centerX + (frame.originX - frame.centerX) * camera.zoom + camera.x;
  const y = frame.centerY + (frame.originY - frame.centerY) * camera.zoom + camera.y;
  return { scale, x, y, toScreen: point => ({ x: x + point.x * scale, y: y + point.y * scale }) };
}

export function centerMapCamera(frame, camera, point) {
  const position = mapTransform(frame, camera).toScreen(point);
  return {
    ...camera,
    x: camera.x + frame.centerX - position.x,
    y: camera.y + frame.centerY - position.y,
  };
}

export function constrainMapCamera(camera, viewport, contentSize) {
  const { zoom, x, y } = camera;
  const panLimit = (area, content) => Math.max(0, (content - area) / 2) + Math.min(area * 0.22, content * 0.3);
  const xLimit = panLimit(viewport.width, contentSize.width * zoom);
  const yLimit = panLimit(viewport.height, contentSize.height * zoom);
  return { zoom, x: clamp(x, -xLimit, xLimit), y: clamp(y, -yLimit, yLimit) };
}

export function zoomMapCamera(camera, ratio, from = CENTERED_CAMERA, to = from) {
  const zoom = clamp(camera.zoom * ratio, MAP_ZOOM.min, MAP_ZOOM.max);
  const factor = zoom / camera.zoom;
  return { zoom, x: to.x + (camera.x - from.x) * factor, y: to.y + (camera.y - from.y) * factor };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function visibleLabels(labels, toScreen, viewport, markers, zoom, {
  isHome = false, controlsHidden = false, topInset = 0, compactControls = false, controlSize = 44,
} = {}) {
  const { width, height } = viewport;
  const occupied = markers.map(({ x, y, radius }) => radius
    ? { left: x - radius, top: y - radius, right: x + radius, bottom: y + radius }
    : { left: x - 15, top: y - 43, right: x + 15, bottom: y + 3 });
  if (!controlsHidden) {
    const controlWidth = compactControls ? 198 : isHome ? controlSize : 63;
    const controlHeight = compactControls ? 77 : isHome ? controlSize * 4 : 210;
    const right = width - (isHome ? 16 : 0);
    const bottom = isHome ? (height + controlHeight) / 2 : height;
    occupied.push({
      left: right - controlWidth,
      top: isHome ? (height - controlHeight) / 2 : bottom - controlHeight,
      right,
      bottom,
    });
  }
  const result = [];

  for (const [labelIndex, label] of labels.entries()) {
    const { text, shortText, kind, priority, anchors } = label;
    if (priority < 40 && width < 600 && zoom < 1.5) continue;
    const isRoad = kind === 'road';
    const name = shortText && width < 600 && zoom < 1.9 ? shortText : text;
    const fontSize = isRoad ? 11 : 13;
    const halfWidth = name.length * fontSize * (isRoad ? 0.27 : 0.28) + 4;
    const halfHeight = fontSize / 2 + 3;
    const offsets = isRoad ? [[0, 0]]
      : kind === 'poi' ? [[0, -16], [0, 16], [0, -29], [0, 29]]
        : [[0, 0], [0, -17], [0, 17], [-18, 0], [18, 0], [0, -29], [0, 29]];
    for (const anchor of anchors) {
      const point = toScreen(anchor);
      const angle = anchor.angle ?? 0;
      const radians = angle * Math.PI / 180;
      const boundX = Math.abs(Math.cos(radians)) * halfWidth + Math.abs(Math.sin(radians)) * halfHeight;
      const boundY = Math.abs(Math.sin(radians)) * halfWidth + Math.abs(Math.cos(radians)) * halfHeight;
      let placed = false;

      for (const [offsetX, offsetY] of offsets) {
        const x = point.x + offsetX + (isRoad ? 8 * Math.sin(radians) : 0);
        const y = point.y + offsetY - (isRoad ? 8 * Math.cos(radians) : 0);
        const box = { left: x - boundX, right: x + boundX, top: y - boundY, bottom: y + boundY };
        if (box.left < 8 || box.right > width - 8 || box.top < Math.max(isHome ? 82 : 8, topInset + 4) ||
          box.bottom > height - (isHome ? 93 : 20) || occupied.some(other => overlaps(box, other))) continue;
        occupied.push(box);
        result.push({ labelIndex, name, x, y, angle, fontSize, isRoad, kind, anchor: point });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  return result;
}
