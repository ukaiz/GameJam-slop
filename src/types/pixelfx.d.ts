declare module 'pixelfx' {
    export interface PixelFrame {
        w: number;
        h: number;
        color: Uint32Array;
        light: Uint32Array;
    }

    export interface FxInstance {
        update(dt: number): void;
        draw(frame: PixelFrame, layer?: 'back' | 'front'): void;
        stop?(): void;
        done?(): boolean;
        readonly t?: number;
    }

    export interface FxOptions {
        x?: number;
        y?: number;
        flip?: boolean;
        angle?: number;
        seed?: number;
        palette?: string[];
        upper?: string[];
        light?: number;
        loop?: boolean;
        speed?: number;
        reach?: number;
        height?: number;
        count?: number;
        stars?: string[];
        stone?: string | boolean;
        core?: string[];
        shafts?: number;
    }

    export type FxModule = Record<string, unknown>;

    export function createFrame(w: number, h: number): PixelFrame;
    export function clearFrame(frame: PixelFrame): void;
    export function createFx(mod: FxModule, opts?: FxOptions): FxInstance;
    export function composite(
        frame: PixelFrame,
        out: Uint8ClampedArray,
        bg?: number | Uint32Array | null,
        lightK?: number
    ): Uint8ClampedArray;
}

declare module 'pixelfx/fx/*' {
    const mod: Record<string, unknown>;
    export default mod;
    export * from 'pixelfx';
}
