import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioMgr } from "./audio";

describe("AudioMgr", () => {
    const originalFetch = globalThis.fetch;
    const originalAudioContext = (globalThis as any).AudioContext;

    let resumeMock: ReturnType<typeof vi.fn>;
    let decodeAudioDataMock: ReturnType<typeof vi.fn>;
    let fetchMock: ReturnType<typeof vi.fn>;
    let mockState: "running" | "suspended";

    beforeEach(() => {
        mockState = "suspended";
        resumeMock = vi.fn(async () => { mockState = "running"; });
        decodeAudioDataMock = vi.fn(async () => ({ duration: 0.2 }));
        fetchMock = vi.fn(async () => ({
            ok: true,
            status: 200,
            arrayBuffer: async () => new ArrayBuffer(8),
        }));

        globalThis.fetch = fetchMock as any;
        (globalThis as any).AudioContext = class {
            get state() { return mockState; }
            currentTime = 0;
            destination = {};
            resume = resumeMock;
            decodeAudioData = decodeAudioDataMock;
            createBufferSource() {
                const node: any = {
                    buffer: null,
                    playbackRate: { value: 1 },
                    connect: vi.fn(),
                    start: vi.fn(() => {
                        setTimeout(() => node.onended?.(), 0);
                    }),
                    onended: undefined,
                };
                return node;
            }
        };

        (AudioMgr as any)._instance = undefined;
    });

    afterEach(() => {
        globalThis.fetch = originalFetch;
        (globalThis as any).AudioContext = originalAudioContext;
    });

    it("caches decoded AudioBuffers across repeated play calls", async () => {
        const mgr = new AudioMgr();
        await mgr.play("drop", { category: "fx" });
        await mgr.play("drop", { category: "fx" });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(decodeAudioDataMock).toHaveBeenCalledTimes(1);
        expect(resumeMock).toHaveBeenCalledTimes(1);
    });

    it("deduplicates concurrent fetches for the same sound", async () => {
        const mgr = new AudioMgr();
        await Promise.all([
            mgr.play("click", { category: "fx" }),
            mgr.play("click", { category: "fx" }),
        ]);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(decodeAudioDataMock).toHaveBeenCalledTimes(1);
    });
});
