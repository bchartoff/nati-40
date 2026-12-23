// Turns pointer and wheel input on an element into pan / pinch-zoom gestures (and taps).
// Used by the upload page's crop box and by the mosaic.
//
//   new PanPinchTracker(element, {
//     onGesture({ centerX, centerY, zoomFactor, panX, panY }) { ... },  // positions relative to element
//     onTap(pointerEvent) { ... },                                        // optional
//   });

const TAP_MOVE_TOLERANCE = 3; // pixels a finger can drift and still count as a tap

export class PanPinchTracker {
  constructor(element, { onGesture, onTap = null }) {
    this.element = element;
    this.onGesture = onGesture;
    this.onTap = onTap;
    this.activePointers = new Map();
    this.previousSnapshot = null;
    this.movedSincePointerDown = false;

    element.addEventListener("pointerdown", (event) =>
      this.handlePointerDown(event),
    );
    element.addEventListener("pointermove", (event) =>
      this.handlePointerMove(event),
    );
    element.addEventListener("pointerup", (event) =>
      this.handlePointerUp(event),
    );
    element.addEventListener("pointercancel", (event) =>
      this.handlePointerUp(event),
    );
    element.addEventListener("wheel", (event) => this.handleWheel(event), {
      passive: false,
    });
  }

  // Center of all touching fingers (relative to the element) and the distance between the first two.
  takeSnapshot() {
    const points = [...this.activePointers.values()];
    if (!points.length) return null;
    const bounds = this.element.getBoundingClientRect();
    const averageX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
    const averageY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
    return {
      pointerCount: points.length,
      centerX: averageX - bounds.left,
      centerY: averageY - bounds.top,
      fingerDistance:
        points.length > 1
          ? Math.hypot(points[0][0] - points[1][0], points[0][1] - points[1][1])
          : 0,
    };
  }

  handlePointerDown(event) {
    this.element.setPointerCapture(event.pointerId);
    this.activePointers.set(event.pointerId, [event.clientX, event.clientY]);
    this.movedSincePointerDown = false;
    this.previousSnapshot = this.takeSnapshot();
  }

  handlePointerMove(event) {
    if (!this.activePointers.has(event.pointerId)) return;
    this.activePointers.set(event.pointerId, [event.clientX, event.clientY]);
    const snapshot = this.takeSnapshot();
    const previous = this.previousSnapshot;
    this.previousSnapshot = snapshot;
    if (!previous || snapshot.pointerCount !== previous.pointerCount) return;

    const panX = snapshot.centerX - previous.centerX;
    const panY = snapshot.centerY - previous.centerY;
    if (
      Math.hypot(panX, panY) > TAP_MOVE_TOLERANCE ||
      snapshot.fingerDistance !== previous.fingerDistance
    ) {
      this.movedSincePointerDown = true;
    }
    const zoomFactor =
      snapshot.pointerCount === 2 && previous.fingerDistance
        ? snapshot.fingerDistance / previous.fingerDistance
        : 1;
    this.onGesture({
      centerX: snapshot.centerX,
      centerY: snapshot.centerY,
      zoomFactor,
      panX,
      panY,
    });
  }

  handlePointerUp(event) {
    this.activePointers.delete(event.pointerId);
    this.previousSnapshot = this.takeSnapshot();
    const wasTap =
      this.activePointers.size === 0 &&
      !this.movedSincePointerDown &&
      event.type === "pointerup";
    if (wasTap && this.onTap) this.onTap(event);
  }

  handleWheel(event) {
    event.preventDefault();
    const bounds = this.element.getBoundingClientRect();
    this.onGesture({
      centerX: event.clientX - bounds.left,
      centerY: event.clientY - bounds.top,
      zoomFactor: Math.exp(-event.deltaY * 0.002),
      panX: 0,
      panY: 0,
    });
  }
}
