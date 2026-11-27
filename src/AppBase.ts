import { Application, Assets, Container, FederatedEventMap, FederatedPointerEvent, FederatedWheelEvent, GlobalFederatedEventMap, Point, Renderer } from "pixi.js";
import { SceneGraph } from "./lib/graphics/SceneGraph";
import { Tweener } from "./lib/Tweener";
import { DoLater } from "./lib/DoLater";
import { SceneRoot } from "./lib/graphics/SceneRoot";
import { initDevtools } from "@pixi/devtools";
import { SignalX1 } from "./logiclib/signals";
import { AssetLoader } from "./lib/AssetLoader";
import { ThemeManager } from "./ThemeManager";

export type SizeChangeArgs = { fullscreen: boolean, width: number, height: number };

export abstract class AppBase {
    private static _instance: AppBase;
    static get instance() {
        if (!AppBase._instance) throw new Error("No instance"); // App._instance = new App();
        return AppBase._instance;
    }

    private _root?: SceneRoot;
    get root() { if (this._root == null) throw new Error("Root not set"); return this._root; }
    private _pixi?: Application<Renderer>
    protected get pixi() { if (this._pixi == null) throw new Error("PIXI not set"); return this._pixi;}

    constructor() {
        if (AppBase._instance) throw new Error("singleton");
        AppBase._instance = this;
        
        window.addEventListener("resize", e => {
            this._onSizeChange.dispatch(this.createSizeChangeArgs());
        });

        window.addEventListener("keydown", e => {
            this._onKeyDown.dispatch(e);
        });
    }

    protected createSizeChangeArgs(): SizeChangeArgs {
        const isFullscreen = !(!window.screenTop && !window.screenY);
        return { fullscreen: isFullscreen, width: window.innerWidth, height: window.innerHeight };
    }

    initChromeDevTools() {
        initDevtools({ app: this.pixi });
    }

    protected initPixi(pixi: Application<Renderer>) {
        this._pixi = pixi;
        this._root = new SceneRoot(this);

        pixi.stage.interactive = true;
        SceneGraph.getRendererFunc = () => pixi.renderer;

        pixi.stage.addChild(this._root);

        pixi.ticker.add((time) => {
            DoLater.tick(time.deltaMS); //elapsedMS
            Tweener.tick(time.deltaMS / 1000);
            Array.from(SceneGraph.getDescendants(this.stage)).forEach(o => { 
                if ((<any>o).update) {
                    (<any>o).update(time.deltaMS); //deltaTime
                }
            });
        });
    }

    async init() {
        await AssetLoader.preload(ThemeManager.theme.assets);
        Assets.addBundle("fonts", ThemeManager.theme.getFontsToLoad().map(o => ({ ...o, src: o.src}))); // AssetLoader.getPath(o.src)
        await Assets.loadBundle("fonts");
    }

    private _onKeyDown = new SignalX1<KeyboardEvent>();
    get onKeyDown() { return this._onKeyDown.consumer; }

    private _onSizeChange = new SignalX1<SizeChangeArgs>();
    get onSizeChange() { return this._onSizeChange.consumer; }

    get stage() { return this.pixi.stage; }
    rendererManager = { stageWidth: 1024, stageHeight: 768, stageScale: 1 }

    get stageElement() { return this.pixi.canvas; }

    // getScreenPos(target: Container) {
    //     const scale = this.rendererManager.stageScale;
    //     return new Point(target.worldTransform.tx / scale, target.worldTransform.ty / scale);
    // }

    bindUnbindStageEvents(bindElseUnbind: boolean,
        types: (keyof FederatedEventMap | keyof GlobalFederatedEventMap)[],
        listener: (e: FederatedPointerEvent | FederatedWheelEvent) => any, options?: AddEventListenerOptions)
    {
        for (const type of types)
            this.bindUnbindStageEvent(bindElseUnbind, type, listener);
    }

    bindUnbindStageEvent(bindElseUnbind: boolean,
        type: keyof FederatedEventMap | keyof GlobalFederatedEventMap,
        listener: (e: FederatedPointerEvent | FederatedWheelEvent) => any, options?: AddEventListenerOptions)
    {
        if (bindElseUnbind)
            this.stage.addEventListener(type, listener);
        else
            this.stage.removeListener(type, listener);
    }
}

