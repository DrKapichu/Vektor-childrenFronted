import { beforeEach, describe, expect, it, vi } from "vitest";

const loadMock = vi.fn();

vi.mock("pixi.js", () => ({
    Assets: {
        load: (...args: any[]) => loadMock(...args),
        unload: vi.fn(),
    },
    Spritesheet: class {
        textures: Record<string, any> = {};
        async parse() {}
    },
}));

import { AssetLoader } from "./AssetLoader";

describe("AssetLoader", () => {
    beforeEach(() => {
        loadMock.mockReset();
        (AssetLoader as any).loaded = new Map();
        (AssetLoader as any).inFlight = new Map();
    });

    it("loads non-data assets in parallel rather than sequentially", async () => {
        const started: string[] = [];
        const resolvers: Array<() => void> = [];

        loadMock.mockImplementation((url: string) => {
            started.push(url);
            return new Promise((resolve) => {
                resolvers.push(() => resolve({ url }));
            });
        });

        const p = AssetLoader.preload(["intro/intro01.jpg", "intro/intro02.jpg", "intro/intro03.jpg"]);

        // All 3 loads should have started before any resolved
        await Promise.resolve();
        expect(started).toEqual([
            "assets/magical/intro/intro01.jpg",
            "assets/magical/intro/intro02.jpg",
            "assets/magical/intro/intro03.jpg",
        ]);

        resolvers.forEach((r) => r());
        await p;

        expect(AssetLoader.has("intro01")).toBe(true);
        expect(AssetLoader.has("intro02")).toBe(true);
        expect(AssetLoader.has("intro03")).toBe(true);
    });

    it("deduplicates concurrent preload calls for the same asset", async () => {
        let resolveLoad!: (val: any) => void;
        loadMock.mockImplementation(
            () => new Promise((resolve) => { resolveLoad = resolve; })
        );

        const p1 = AssetLoader.preload(["intro/slideA.jpg"]);
        const p2 = AssetLoader.preload(["intro/slideA.jpg"]);

        expect(loadMock).toHaveBeenCalledTimes(1);

        resolveLoad({ ok: true });
        await Promise.all([p1, p2]);

        expect(AssetLoader.has("slideA")).toBe(true);
    });

    it("allows retrying an asset that previously failed", async () => {
        loadMock.mockRejectedValueOnce(new Error("network glitch"));
        await AssetLoader.preload(["intro/retry01.jpg"]);
        expect(AssetLoader.has("retry01")).toBe(false);

        loadMock.mockResolvedValueOnce({ texture: "ok" });
        await AssetLoader.preload(["intro/retry01.jpg"]);
        expect(AssetLoader.has("retry01")).toBe(true);
        expect(loadMock).toHaveBeenCalledTimes(2);
    });

    it("rejects when throwOnError is true and an asset fails", async () => {
        loadMock.mockRejectedValueOnce(new Error("boom"));
        await expect(
            AssetLoader.preload(["intro/fail01.jpg"], { throwOnError: true })
        ).rejects.toThrow("boom");
    });
});
