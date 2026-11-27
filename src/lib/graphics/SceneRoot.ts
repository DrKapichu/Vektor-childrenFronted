import { Container, FederatedPointerEvent } from "pixi.js";
import { AppBase } from "../../AppBase";

export class SceneRoot extends Container {
    private static _instance?: SceneRoot;
    public static get instance() {
        if (!SceneRoot._instance) throw new Error("SceneRoot Not instantiated");
        return SceneRoot._instance;
    } 

    pointerPosition = { x: 0, y: 0 };
    constructor(app: AppBase) {
        super();
        SceneRoot._instance = this;
        this.interactive = true;

        const updateMouse = (xOrPE: number | FederatedPointerEvent, y = 0) => {
            if (xOrPE instanceof FederatedPointerEvent) {
                y = xOrPE.globalY;
                xOrPE = xOrPE.globalX;
            }
            const p = this.parent?.scale || { x: 1, y: 1 };
            this.pointerPosition = { x: xOrPE / p.x, y: y / p.y };
        }
        app.stage.on("globalpointermove", e => updateMouse(e));
        app.stage.on("globaltouchmove", e => updateMouse(e));
        // this.on("globalpointermove", e => this.pointerPosition = { x: e.globalX, y: e.globalY });
        this.label = "ROOT";
    }
}