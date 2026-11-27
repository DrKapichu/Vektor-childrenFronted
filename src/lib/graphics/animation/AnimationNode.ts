import { NodeData } from "./AnimData";
import { SimpleBitmap } from "../SimpleBitmap";
import { Tweener } from "../../Tweener";
import { DoLater } from "../../DoLater";
import { Logger } from "../../Logger";
import { TrackData } from "./TrackData";
import { ContainerBase } from "../ContainerBase";
import { Point } from "pixi.js";


export class AnimationNode extends ContainerBase {
    public tracks: TrackData[] = [];
    public childNodes: AnimationNode[] = [];
    public blendData: { trackIndex: number; weight: number; startTime: number; animationSpeed: number; }[] = [];
    private elapsedTime: number = 0;
    constructor() {
        super();
    }

    private hasWarned = false;
    public play(trackIndex: number, blendTime: number, animationLength: number, animationSpeed: number = 1) {
        if (!this.blendData) {
            return; //Something broke previously
        }
        if (this.isDisposed) {
            if (!this.hasWarned) Logger.instance.warn(`AnimationNode disposed: ${this.label}`);
            this.hasWarned = true;
            return;
        }

        const track = this.tracks[trackIndex];
        if (track == null) {
            if (!this.hasWarned) Logger.instance.warn(`Animation node track is missing on: ${this.label}`, trackIndex, this.tracks, this.isDisposed);
            this.hasWarned = true;
            return;
        }
        for (let i = 0; i < this.childNodes.length; i++) {
            this.childNodes[i].play(trackIndex, blendTime, animationLength, animationSpeed);
        }
        if (track.x.length == 0) {
            Logger.instance.warn(`Missing data for node: ${this.label}`);
        }
        const blend = {
            trackIndex: trackIndex,
            weight: 0,
            startTime: this.elapsedTime, //Date.now(),
            animationSpeed: animationSpeed
        };
        this.blendData.push(blend);

        if (blendTime > 0)
            Tweener.addTween(blend, { weight: 1, time: blendTime });
        else
            blend.weight = 1;
    }

    // public getSceneGraphInfo(): any {
    //     let animRoot = <AnimationNode>this;
    //     const result = { onStage: true, animRoot: null as (AnimationData | AnimationNode | null), path: "" };
    //     while (true) {
    //         const par = animRoot.parent;
    //         if (par && (par instanceof AnimationNode || par instanceof AnimationData)) {
    //             animRoot = <AnimationNode>par;
    //         } else {
    //             break;
    //         }
    //     }
    //     result.animRoot = animRoot;
    //     const root = SceneGraphUtils.getRoot(animRoot);
    //     result.onStage = PixelMagic.App.instance.rendererManager.stage === root;
    //     if (root) {
    //         result.path = SceneGraphUtils.getAncestors(this, true).map(_ => "" + _.name + "/" + ObjectUtils.getClassName(_)).join("\n");
    //     }
    //     return result;
    // }
    // static previousCrashes: any[] = [];
    public updateAnimation(delta: number) {
        // console.log("up", this.name);
        this.elapsedTime += delta;
        // const now = Date.now();
        let animationWeight = 0;
        let posX = 0;
        let posY = 0;
        let rotation = 0;
        let scaleX = 0;
        let scaleY = 0;

        if (this.blendData) {
            for (let i = this.blendData.length - 1; i >= 0; i--) {
                let currentWeight = Math.max(Math.min(this.blendData[i].weight, 1 - animationWeight), 0);
                if (i == 0) currentWeight = 1 - animationWeight;
                animationWeight += currentWeight;

                const track = this.tracks[this.blendData[i].trackIndex];
                if (!track) {
                    // if (AnimationNode.previousCrashes && AnimationNode.previousCrashes.length < 3) {
                    //     let debugInfo = this.getSceneGraphInfo();
                    //     let currentScreenName = "Map";
                    //     //if (ExerciseScreen.isRunning) {
                    //     if (App.instance.currentPage && ObjectUtils.isOfType(App.instance.currentPage, ExerciseScreen)) {
                    //     //if ((<ExerciseScreen>App.instance.currentPage).pr) {
                    //         currentScreenName = (<ExerciseScreen>App.instance.currentPage).id; //.pr.id;
                    //     }
                    //     //}
                    //     let allAnimationNodes = SceneGraphUtils.getDescendantsByType(AnimationData, App.instance.rendererManager.stage);
                    //     let allAnimPaths = allAnimationNodes.map(_ => SceneGraphUtils.getPath(_, true).join("\n"));
                    //     let extraInfo = currentScreenName + "\nBlendData length:" + this.blendData.length + "\nonStage animationNodes: " + allAnimPaths;
                    //     Logger.warn("Animation track missing (onStage:" + debugInfo.onStage + ") in " + debugInfo.path, extraInfo);
                    //     AnimationNode.previousCrashes.push(debugInfo);
                    //     this.blendData.splice(i, 1);
                    //     if (this.blendData.length == 0) {
                    //         this.blendData = null;
                    //         break;
                    //     }
                    // }
                    continue;
                }
                const animationTime = (this.elapsedTime - this.blendData[i].startTime) / 1000 * this.blendData[i].animationSpeed;

                posX += track.x[this.getFrame(track.x, animationTime)][1] * currentWeight;
                posY += track.y[this.getFrame(track.y, animationTime)][1] * currentWeight;
                scaleX += track.scaleX[this.getFrame(track.scaleX, animationTime)][1] * currentWeight;
                scaleY += track.scaleY[this.getFrame(track.scaleY, animationTime)][1] * currentWeight;
                rotation += track.r[this.getFrame(track.r, animationTime)][1] * currentWeight;

                if (Math.abs(currentWeight - 1) < 0.01 && i > 0) {
                    this.blendData.splice(0, i);
                    break;
                }
            }
        }

        this.position.x = posX;
        this.position.y = posY;
        this.rotation = rotation;
        this.scale.x = scaleX;
        this.scale.y = scaleY;
        if (this.childNodes) {
            for (let i = 0; i < this.childNodes.length; i++) {
                this.childNodes[i].updateAnimation(this.elapsedTime);
            }
        }
    }

    private getFrame(track: number[][], elapsedtime: number, lastFrame: number = 0): number {
        for (let i = lastFrame; i < track.length; i++) {
            if (track[i][0] > elapsedtime)
                return i - 1;
        }
        return track.length - 1;
    }

    public addTrack(animationName: string, obj: NodeData, scale: number) {
        let existingTrack = this.tracks.findIndex(o => o.animationName == animationName);
        if (existingTrack == -1) {
            this.tracks.push(new TrackData(animationName));
            existingTrack = this.tracks.length - 1;
        }
        this.tracks[existingTrack].fromJson(obj, scale);
        if (obj.children) {
            for (let i = 0; i < obj.children.length; i++) {
                if (this.childNodes[i] == null) {
                    Logger.instance.warn("track doesnt exist for animation node: " + this.label + " in animation: " + animationName);
                }
                this.childNodes[i].addTrack(animationName, obj.children[i], scale);
            }
        }
    }

    public fromJson(obj: NodeData, bitmapReplacementMap?: { [key: string]: string; }) {
        this.label = obj.name;
        if (this.label.indexOf(".psd") != -1 || this.label.indexOf(".png") != -1) { //TODO: add support for different file types
            let bitmapname = this.label;

            if (bitmapReplacementMap && bitmapReplacementMap[this.label]) { // replace bitmap
                bitmapname = bitmapReplacementMap[this.label];
            }
            const simpleBitmap = new SimpleBitmap(bitmapname);
            simpleBitmap.anchor = new Point(0.5, 0.5); // { x: 0.5, y: 0.5 }; //TODO: add support for different reg point
            this.addChildAt(simpleBitmap, 0);
        }

        this.childNodes = [];
        if (obj.children) {
            for (let i = 0; i < obj.children.length; i++) {
                this.childNodes[i] = new AnimationNode();
                this.addChildAt(this.childNodes[i], 0);
                this.childNodes[i].fromJson(obj.children[i], bitmapReplacementMap);
            }
        }
    }

    public findNodeByName(label: string): AnimationNode | null {
        if (this.label == label) {
            return this;
        }
        for (let i = 0; i < this.childNodes.length; i++) {
            const node = this.childNodes[i];
            const result = node.findNodeByName(label);
            if (result) {
                return result;
            }
        }
        return null;
    }

    public dispose() {
        DoLater.removeAllObjectFunctions(this);
        super.dispose();
        this.tracks = [];
        this.childNodes = [];
        this.blendData = [];
    }
}
