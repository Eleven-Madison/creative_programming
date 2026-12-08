import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 5;
const ZOOM_STEP = 1.35;
const DRAG_THRESHOLD = 5;
const CENTERED = { zoom: 1, x: 0, y: 0 };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function panLimit(viewportSize, contentSize) {
  return Math.max(0, (contentSize - viewportSize) / 2) +
    Math.min(viewportSize * 0.22, contentSize * 0.3);
}

function pointerPosition(event) {
  return { x: event.clientX, y: event.clientY };
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export default function useMapCamera(viewport, contentSize, onBackgroundPress) {
  const [camera, setCamera] = useState(CENTERED);
  const [isDragging, setIsDragging] = useState(false);
  const surfaceRef = useRef(null);
  const pointers = useRef(new Map());
  const moved = useRef(false);
  const { width, height } = viewport;
  const { width: contentWidth, height: contentHeight } = contentSize;

  const updateCamera = useCallback((update) => {
    setCamera((previous) => {
      const { zoom, x, y } = update(previous);
      const xLimit = panLimit(width, contentWidth * zoom);
      const yLimit = panLimit(height, contentHeight * zoom);
      const nextX = clamp(x, -xLimit, xLimit);
      const nextY = clamp(y, -yLimit, yLimit);
      return zoom === previous.zoom && nextX === previous.x && nextY === previous.y
        ? previous
        : { zoom, x: nextX, y: nextY };
    });
  }, [width, height, contentWidth, contentHeight]);

  useEffect(() => {
    updateCamera((current) => current);
  }, [updateCamera]);

  const pan = (x, y) => {
    updateCamera((current) => ({ ...current, x: current.x + x, y: current.y + y }));
  };

  const zoomBy = useCallback((ratio, from = CENTERED, to = from) => {
    updateCamera((current) => {
      const zoom = clamp(current.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
      const scale = zoom / current.zoom;
      return {
        zoom,
        x: to.x + (current.x - from.x) * scale,
        y: to.y + (current.y - from.y) * scale,
      };
    });
  }, [updateCamera]);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return undefined;

    function onWheel(event) {
      event.preventDefault();
      const bounds = surface.getBoundingClientRect();
      const center = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
      const point = pointerPosition(event);
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1;
      const amount = clamp(event.deltaY * unit, -100, 100);
      zoomBy(Math.exp(-amount * 0.004), { x: point.x - center.x, y: point.y - center.y });
    }

    surface.addEventListener('wheel', onWheel, { passive: false });
    return () => surface.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const zoomIn = () => zoomBy(ZOOM_STEP);
  const zoomOut = () => zoomBy(1 / ZOOM_STEP);
  const reset = () => setCamera(CENTERED);

  function onPointerDown(event) {
    const active = pointers.current;
    if (event.button !== 0 || active.size >= 2) return;
    if (!active.size) moved.current = false;
    active.set(event.pointerId, pointerPosition(event));
    event.currentTarget.setPointerCapture(event.pointerId);
    if (active.size === 2) {
      moved.current = true;
      setIsDragging(true);
    }
  }

  function onPointerMove(event) {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) return;
    const next = pointerPosition(event);
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    if (!moved.current && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!moved.current) {
      moved.current = true;
      setIsDragging(true);
    }
    active.set(event.pointerId, next);
    if (active.size === 1) {
      pan(dx, dy);
      return;
    }

    const other = [...active].find(([id]) => id !== event.pointerId)[1];
    const previousDistance = Math.hypot(previous.x - other.x, previous.y - other.y);
    const distance = Math.hypot(next.x - other.x, next.y - other.y);
    const bounds = event.currentTarget.getBoundingClientRect();
    const from = midpoint(previous, other);
    from.x -= bounds.left + bounds.width / 2;
    from.y -= bounds.top + bounds.height / 2;
    zoomBy(distance / Math.max(previousDistance, 1), from, { x: from.x + dx / 2, y: from.y + dy / 2 });
  }

  function endPointer(event, canTap = false) {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) return;
    active.delete(event.pointerId);
    if (!active.size) {
      setIsDragging(false);
      const next = pointerPosition(event);
      if (canTap && !moved.current && Math.hypot(next.x - previous.x, next.y - previous.y) < DRAG_THRESHOLD) {
        onBackgroundPress?.();
      }
    }
  }

  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowLeft': pan(44, 0); break;
      case 'ArrowRight': pan(-44, 0); break;
      case 'ArrowUp': pan(0, 44); break;
      case 'ArrowDown': pan(0, -44); break;
      case '=':
      case '+': zoomIn(); break;
      case '-': zoomOut(); break;
      case '0':
      case 'Home': reset(); break;
      default: return;
    }
    event.preventDefault();
  }

  return {
    camera,
    surfaceRef,
    gestureProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event) => endPointer(event, true),
      onPointerCancel: (event) => endPointer(event),
      onLostPointerCapture: (event) => endPointer(event),
      onKeyDown,
    },
    zoomIn,
    zoomOut,
    reset,
    canZoomIn: camera.zoom < MAX_ZOOM,
    canZoomOut: camera.zoom > MIN_ZOOM,
    isDragging,
  };
}
