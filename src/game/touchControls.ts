/**
 * Touch gesture controller for mobile boxing:
 * - Swipe Left / Right / Down -> Dodge Left / Dodge Right / Guard
 * - Swipe Up / Diagonal Up-Left / Up-Right -> Jab Up / Jab Left / Jab Right
 * - Supports L-curve (swipe Left/Right then flick Up within 260ms -> Jab Left/Right)
 * - When boss is open (isBossOpen() === true), horizontal Left/Right swipes also map
 *   directly to jab_left / jab_right so counter-punches never miss or get dropped.
 * - Ignores non-touch pointers (mouse/pen) so PC controls stay unaffected.
 */
import type { PlayerAction } from './boxingScene.ts';

export interface TrailPoint {
    x: number;
    y: number;
}

export type TrailKind = 'dodge' | 'punch';

export interface TouchController {
    destroy(): void;
}

export function createTouchController(
    element: HTMLElement,
    opts: {
        isActive: () => boolean;
        isBossOpen?: () => boolean;
        onAction: (action: PlayerAction) => void;
        onTrail?: (points: TrailPoint[], kind: TrailKind | null) => void;
    },
): TouchController {
    const prevTouchAction = element.style.touchAction;
    element.style.touchAction = 'none';

    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let maxY = 0;
    let startTime = 0;
    let firedAction: PlayerAction | null = null;
    let horizontalDir: 'left' | 'right' | null = null;
    let trail: TrailPoint[] = [];

    const getMinSwipePx = () => {
        const w = window.innerWidth || 390;
        return Math.max(16, Math.min(28, w * 0.045));
    };

    const classifyAngle = (
        dx: number,
        dy: number,
        bossOpen: boolean,
    ): { action: PlayerAction; kind: TrailKind } => {
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

        // Upward punch zone
        if (angle >= -118 && angle <= -62) {
            return { action: 'jab_up', kind: 'punch' };
        }
        // Widened diagonal zones for left/right punches (easier & faster to hit)
        if (angle >= -168 && angle < -118) {
            return { action: 'jab_left', kind: 'punch' };
        }
        if (angle > -62 && angle <= -12) {
            return { action: 'jab_right', kind: 'punch' };
        }

        // Pure horizontal left/right
        if (angle > 160 || angle < -168) {
            if (bossOpen) return { action: 'jab_left', kind: 'punch' };
            return { action: 'dodge_left', kind: 'dodge' };
        }
        if (angle > -12 && angle <= 20) {
            if (bossOpen) return { action: 'jab_right', kind: 'punch' };
            return { action: 'dodge_right', kind: 'dodge' };
        }

        return { action: 'guard', kind: 'dodge' };
    };

    const fire = (action: PlayerAction, kind: TrailKind) => {
        firedAction = action;
        opts.onTrail?.(trail, kind);
        opts.onAction(action);
    };

    const reset = () => {
        activePointerId = null;
        firedAction = null;
        horizontalDir = null;
        trail = [];
        opts.onTrail?.([], null);
    };

    const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') return;
        if (!opts.isActive()) return;
        if (activePointerId !== null) return;

        activePointerId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        maxY = e.clientY;
        startTime = performance.now();
        firedAction = null;
        horizontalDir = null;
        trail = [{ x: e.clientX, y: e.clientY }];
    };

    const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') return;
        if (e.pointerId !== activePointerId) return;
        if (!opts.isActive()) {
            reset();
            return;
        }

        if (e.clientY > maxY) maxY = e.clientY;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        const upwardTurn = e.clientY - maxY;
        const dist = Math.hypot(dx, dy);
        const minPx = getMinSwipePx();

        trail.push({ x: e.clientX, y: e.clientY });
        if (trail.length > 14) trail.shift();

        // L-curve upgrade: horizontal swipe followed by upward flick within 260ms
        if (
            firedAction &&
            (firedAction === 'dodge_left' || firedAction === 'dodge_right') &&
            horizontalDir &&
            performance.now() - startTime <= 260 &&
            (dy < -14 || upwardTurn < -14)
        ) {
            const upgraded: PlayerAction = horizontalDir === 'left' ? 'jab_left' : 'jab_right';
            fire(upgraded, 'punch');
            return;
        }

        if (!firedAction && dist >= minPx) {
            const bossOpen = opts.isBossOpen?.() ?? false;
            const { action, kind } = classifyAngle(dx, dy, bossOpen);
            if (action === 'dodge_left') horizontalDir = 'left';
            if (action === 'dodge_right') horizontalDir = 'right';
            fire(action, kind);
            return;
        }

        if (firedAction) {
            const kind: TrailKind =
                firedAction === 'jab_left' || firedAction === 'jab_right' || firedAction === 'jab_up'
                    ? 'punch'
                    : 'dodge';
            opts.onTrail?.(trail, kind);
        }
    };

    const onPointerUp = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') return;
        if (e.pointerId !== activePointerId) return;
        reset();
    };

    element.addEventListener('pointerdown', onPointerDown, { passive: true });
    element.addEventListener('pointermove', onPointerMove, { passive: true });
    element.addEventListener('pointerup', onPointerUp, { passive: true });
    element.addEventListener('pointercancel', onPointerUp, { passive: true });

    return {
        destroy() {
            element.removeEventListener('pointerdown', onPointerDown);
            element.removeEventListener('pointermove', onPointerMove);
            element.removeEventListener('pointerup', onPointerUp);
            element.removeEventListener('pointercancel', onPointerUp);
            element.style.touchAction = prevTouchAction;
            reset();
        },
    };
}
