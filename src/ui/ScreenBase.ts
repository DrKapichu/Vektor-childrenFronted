import { AssetDef, AssetLoader } from "../lib/AssetLoader";
import { ContainerBase } from "../lib/graphics/ContainerBase";


export abstract class ScreenBase extends ContainerBase {
    assetsToLoad: AssetDef[] = [];
    abstract init(): void;
    async preload() {
        await AssetLoader.preload(this.assetsToLoad);
        this.loadComplete();
    }
    protected abstract loadComplete(): void;
}
