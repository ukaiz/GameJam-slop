/**
 * Pixi v8 Application factory — configured for crisp nearest-neighbor pixel art.
 */
import { Application, TextureStyle } from 'pixi.js';

TextureStyle.defaultOptions.scaleMode = 'nearest';

export async function createPixiApp(host: HTMLElement): Promise<Application> {
    const app = new Application();
    await app.init({
        resizeTo: host,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        backgroundAlpha: 0,
        antialias: false,
        roundPixels: true,
    });
    host.appendChild(app.canvas);
    return app;
}
