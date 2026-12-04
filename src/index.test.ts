import { describe, expect, it } from "vitest";
import { AssetLoader } from "./lib/AssetLoader";
import { AudioMgr } from "./logiclib/audio";

describe("Path resolution helpers", () => {
    it("resolves AssetLoader base path", () => {
        expect(AssetLoader.getPath("ui/buttons.json")).toBe("assets/ui/buttons.json");
    });

    it("resolves AudioMgr sound paths by category", () => {
        expect(AudioMgr.resolveIdOrFile("drop", "fx")).toBe("assets/sound/fx/drop.mp3");
        expect(AudioMgr.resolveIdOrFile("hello", "voice")).toBe("assets/sound/voice/sv-SE/hello.mp3");
    });
});
