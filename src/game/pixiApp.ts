/**
 * Pixi v8 Application factory — configured for crisp nearest-neighbor pixel art.
 */
import { Application, TextureStyle } from 'pixi.js';

TextureStyle.defaultOptions.scaleMode = 'nearest';

const MAX_DPR = 1.5; // Kept in sync with game.config.prod.json ("maxDpr": 1.5)

export async function createPixiApp(host: HTMLElement): Promise<Application> {
    const app = new Application();
    await app.init({
        resizeTo: host,
        resolution: Math.min(window.devicePixelRatio || 1, MAX_DPR),
        autoDensity: true,
        backgroundAlpha: 0,
        antialias: false,
        roundPixels: true,
    });
    host.appendChild(app.canvas);
    return app;
}
