import { useCallback, useEffect, useRef, useState } from 'react';

import { CENTERED_CAMERA, MAP_ZOOM, centerMapCamera, clamp, constrainMapCamera, zoomMapCamera } from '../components/campusMapViewport';

const DRAG_THRESHOLD = 5;

function pointerPosition(event) {
  return { x: event.clientX, y: event.clientY };
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export default function useMapCamera(viewport, contentSize, onBackgroundPress, focus) {
  const [camera, setCamera] = useState(CENTERED_CAMERA);
  const [isDragging, setIsDragging] = useState(false);
  const surfaceRef = useRef(null);
  const pointers = useRef(new Map());
  const moved = useRef(false);
  const { width, height } = viewport;
  const { width: contentWidth, height: contentHeight } = contentSize;
  const centerX = focus?.x ?? width / 2;
  const centerY = focus?.y ?? height / 2;
  const resetKey = focus?.resetKey;

  useEffect(() => {
    setCamera(CENTERED_CAMERA);
  }, [resetKey]);

  const updateCamera = useCallback((update) => {
    setCamera((previous) => {
      const next = constrainMapCamera(update(previous),
        { width, height }, { width: contentWidth, height: contentHeight });
      return next.zoom === previous.zoom && next.x === previous.x && next.y === previous.y
        ? previous
        : next;
    });
  }, [width, height, contentWidth, contentHeight]);

  useEffect(() => {
    updateCamera((current) => current);
  }, [updateCamera]);

  const pan = (x, y) => {
    updateCamera((current) => ({ ...current, x: current.x + x, y: current.y + y }));
  };

  const zoomBy = useCallback((ratio, from, to) => {
    updateCamera((current) => zoomMapCamera(current, ratio, from, to));
  }, [updateCamera]);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return undefined;

    function onWheel(event) {
      event.preventDefault();
      const bounds = surface.getBoundingClientRect();
      const center = { x: bounds.left + centerX, y: bounds.top + centerY };
      const point = pointerPosition(event);
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1;
      const amount = clamp(event.deltaY * unit, -100, 100);
      zoomBy(Math.exp(-amount * 0.004), { x: point.x - center.x, y: point.y - center.y });
    }

    surface.addEventListener('wheel', onWheel, { passive: false });
    return () => surface.removeEventListener('wheel', onWheel);
  }, [zoomBy, centerX, centerY]);

  const zoomIn = () => zoomBy(MAP_ZOOM.step);
  const zoomOut = () => zoomBy(1 / MAP_ZOOM.step);
  const reset = () => setCamera(CENTERED_CAMERA);
  const centerOn = (frame, point) => updateCamera(current => centerMapCamera(frame, current, point));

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
    from.x -= bounds.left + centerX;
    from.y -= bounds.top + centerY;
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
    centerOn,
    canZoomIn: camera.zoom < MAP_ZOOM.max,
    canZoomOut: camera.zoom > MAP_ZOOM.min,
    isDragging,
  };
}
