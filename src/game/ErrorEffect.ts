import { ColorMatrixFilter, Container, Filter } from "pixi.js";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SceneGraph } from "../lib/graphics/SceneGraph";
import { DoLater } from "../lib/DoLater";

export class ErrorEffect {
    private errorClone?: SimpleBitmap;
    private startFilters: Filter | Filter[] = [];
    private startTint = 0;

    constructor(private target: Container, duration = 0.7) { //Settings.errorHiliteDelay
        this.startFilters = target?.filters?.map(o => o) || [];

        if (SceneGraph.renderer?.name != "webgl") {
            if (this.target instanceof SimpleBitmap) {
                this.startTint = (<SimpleBitmap>this.target).tint;
                (<SimpleBitmap>this.target).tint = 0xff0000;

            } else if (this.target instanceof ContainerBase) {
                const container = <ContainerBase> this.target;
                const texture = SceneGraph.snapShotWithRenderer(null, this.target);
                // console.log("texture", texture);
                this.errorClone = new SimpleBitmap(texture);
                this.errorClone.tint = 0xff0000;
                container.addChild(this.errorClone);
                const containerBounds = container.getLocalBounds();
                const errorBounds = this.errorClone.getLocalBounds();
                // console.log(containerBounds);
                this.errorClone.position.x = containerBounds.x;
                this.errorClone.position.y = containerBounds.y;
                // console.log(errorBounds);

            } else if (this.target.parent) {
                const parent = this.target.parent;
                const cloneContainer = new ContainerBase();
                cloneContainer.addChild(this.target);

                const texture = SceneGraph.snapShotWithRenderer(null, cloneContainer);
                // console.log("texture", texture);
                this.errorClone = new SimpleBitmap(texture);

                parent.addChild(this.target);
                this.target.parent.addChild(this.errorClone);
                // console.log("this.errorClone", this.errorClone);
                this.target.updateTransform({});
                this.updateErrorPosition();
                // TODO: App.instance.updateManager.updated.add(this.updateErrorPosition, this);
            } else {
            }
        } else {
            // const colorMatrix = <ColorMatrix>[
            //     1,  0,  0,  1.5, 0,
            //     0,  0.8,0,  0,   0,
            //     0,  0,  0.6,0,   0,
            //     0,  0,  0,  1,   0
            // ];
            //const filter = new ColorMatrixFilter({ });
            // const { matrix } = filter;
            const filter = new ColorMatrixFilter();
            filter.matrix[0] = 1;
            filter.matrix[6] = 0;
            filter.matrix[12] = 0;
            this.target.filters = [filter];
        }
        
        new DoLater(this, () => this.errorHiliteComplete(), duration * 1000);
    }

    public updateErrorPosition() {
        if (!this.errorClone) return;
        this.errorClone.pivot.x = this.target.pivot.x;
        this.errorClone.pivot.y = this.target.pivot.y;
        if ((<any>this.target).anchor != null) {
            this.errorClone.anchor.x = (<any>this.target).anchor.x;
            this.errorClone.anchor.y = (<any>this.target).anchor.y;
        }
        this.errorClone.position.x = this.target.position.x;
        this.errorClone.position.y = this.target.position.y;
        this.errorClone.scale.x = this.target.scale.x;
        this.errorClone.scale.y = this.target.scale.y;
        this.errorClone.rotation = this.target.rotation;
        this.errorClone.tint = 0xff0000;
    }

    public errorHiliteComplete() {
        if (this.errorClone) {
            this.errorClone.dispose();
            //TODO: App.instance.updateManager.updated.remove(this.updateErrorPosition, this);
        }
        this.target.filters = this.startFilters;
        if (this.target instanceof SimpleBitmap) {
            this.target.tint = this.startTint;
        }
        // this.target=null;
        // this.startFilters=null;
    }
}
