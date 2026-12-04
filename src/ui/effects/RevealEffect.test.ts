import { describe, expect, it, beforeEach } from "vitest";
import { DoLater } from "../../lib/DoLater";
import { Tweener } from "../../lib/Tweener";
import { RevealEffect } from "./ParticleExplosion";

describe("RevealEffect timing", () => {
    beforeEach(() => {
        (DoLater as any).list = [];
        (DoLater as any).time = 0;
        (Tweener as any).list = [];
    });

    it("keeps target hidden until delayMs has elapsed", () => {
        const target: any = {
            visible: true,
            position: { x: 100, y: 100 },
            scale: { x: 1, y: 1 },
            pivot: { x: 0, y: 0 },
            getLocalBounds: () => ({ x: -20, y: -20, width: 40, height: 40 }),
        };

        new RevealEffect(target, 1500, "POP", false, 0.9, 0.15);

        expect(target.visible).toBe(false);

        // Advance 1000ms (60 frames of ~16.7ms) - key must still be hidden
        for (let i = 0; i < 60; i++) {
            DoLater.tick(16.67);
            Tweener.tick(0.01667);
        }
        expect(target.visible).toBe(false);

        // Advance another 600ms (past 1500ms) - key should now become visible and start popping
        for (let i = 0; i < 36; i++) {
            DoLater.tick(16.67);
            Tweener.tick(0.01667);
        }
        expect(target.visible).toBe(true);
    });
});
