/**
 * Design-resolution stage (Landscape): height is fixed at DESIGN_HEIGHT (720),
 * and width scales proportionally with the aspect ratio via designWidth().
 */
import { Container, type Application } from 'pixi.js';

export const DESIGN_HEIGHT = 720;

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
    let _designWidth = 1280;

    const layout = () => {
        const s = Math.max(0.01, app.screen.height / DESIGN_HEIGHT);
        root.scale.set(s);
        _designWidth = app.screen.width / s;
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
