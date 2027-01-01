/**
 * Design-resolution stage (Portrait): width is fixed at DESIGN_WIDTH (720),
 * and height/scale adapts proportionally for portrait viewports.
 */
import { Container, type Application } from 'pixi.js';

export const DESIGN_HEIGHT = 720;
export const DESIGN_WIDTH = 720;

export interface Stage {
    root: Container;
    height: number;
    designWidth(): number;
    scale(): number;
    onResize(cb: () => void): () => void;
    destroy(): void;
}

export function createStage(app: Application): Stage {
    const root = new Container();
    app.stage.addChild(root);

    const resizeCbs = new Set<() => void>();
    let _designWidth = DESIGN_WIDTH;

    const layout = () => {
        // Fit portrait width first so gameplay stays readable on tall mobile screens
        const s = Math.max(0.01, Math.min(app.screen.width / DESIGN_WIDTH, app.screen.height / DESIGN_HEIGHT));
        root.scale.set(s);
        _designWidth = app.screen.width / s;
        // Center vertically on portrait viewports so the top HUD never covers the boss's head
        const slack = Math.max(0, app.screen.height - DESIGN_HEIGHT * s);
        root.y = slack * 0.52;
        for (const cb of resizeCbs) cb();
    };

    app.renderer.on('resize', layout);
    layout();

    return {
        root,
        height: DESIGN_HEIGHT,
        designWidth: () => _designWidth,
        scale: () => root.scale.x,
        onResize(cb) {
            resizeCbs.add(cb);
            return () => resizeCbs.delete(cb);
        },
        destroy() {
            app.renderer.off('resize', layout);
            resizeCbs.clear();
            root.destroy({ children: true });
        },
    };
}
