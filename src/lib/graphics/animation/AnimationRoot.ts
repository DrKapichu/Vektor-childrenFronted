import { AnimData } from "./AnimData";
import { DoLater } from "../../DoLater";
import { Signal } from "../../Signal";
import { Logger } from "../../Logger";
import { MangTrackData } from "./MangTrackData";
import { AnimationNode } from "./AnimationNode";
import { ContainerBase } from "../ContainerBase";

export class AnimationRoot extends ContainerBase {
    public hierarchy: AnimationNode[] = [];
    public tracks: MangTrackData[] = [];
    public decimalsMultiplier: number = 1;
    public animationLength: number = 1;
    public completed = new Signal();
    public triggerActivated = new Signal();
    //private startTime = 0;
    // private elapsedTime = 0;
    private playing = false;

    constructor() {
        super();
    }

    public fromJsonString(str: string) {
        this.fromJson(JSON.parse(str));
        this.label = "_root";
    }

    public fromJson(obj: AnimData, autoPlay = true, bitmapReplacementMap: { [s: string]: string; } = {}) {
        if (obj == null) throw new Error("null animData");
        if (Array.isArray(obj.hierarchy) == false) throw new Error(`bad animData: (${typeof obj}) ${Object.keys(obj)}`, { });
        this.hierarchy = [];
        for (let i = 0; i < obj.hierarchy.length; i++) {
            this.hierarchy[i] = new AnimationNode();
            this.addChildAt(this.hierarchy[i], 0);
            this.hierarchy[i].fromJson(obj.hierarchy[i], bitmapReplacementMap);
        }
        this.decimalsMultiplier = obj.decimalsMultiplier;

        if (autoPlay) {
            this.addTrack(obj);
            this.play(obj.name);
        }
    }

    public addTrack(obj: AnimData) {
        let existingTrack = this.tracks.findIndex(o => o.animationName == obj.name);
        if (existingTrack == -1) {
            this.tracks.push(new MangTrackData(obj.name));
            existingTrack = this.tracks.length - 1;
        }
        this.tracks[existingTrack].fromJson(obj);

        if (obj.hierarchy == null) {
            throw new Error(JSON.stringify(obj));
        }
        for (let i = 0; i < obj.hierarchy?.length; i++) {
            this.hierarchy[i].addTrack(obj.name, obj.hierarchy[i], 1 / obj.decimalsMultiplier);
        }
    }

    public play(animationName: string, loop = false, blendTime: number = 1, animationSpeed: number = 1) {
        this.playing = true;
        DoLater.removeAllObjectFunctions(this);

        const trackIndex = this.tracks.findIndex(o => o.animationName == animationName);
        const track = this.tracks[trackIndex];

        for (let i = 0; i < this.hierarchy.length; i++) {
            this.hierarchy[i].play(trackIndex, blendTime, track.animationLength, animationSpeed);
        }

        if (loop) {
            new DoLater(this, () => this.play(animationName, true, 0, animationSpeed), track.animationLength / animationSpeed);
        } else {
            new DoLater(this, () => this.completed.dispatch(this), track.animationLength);
        }

        if (track.triggers?.length > 0) {
            new DoLater(this, () => this.triggerActivated.dispatch(track.triggers[0].name), track.triggers[0].time + 0.05);
        }

        this.update(0);

        // App.instance.updateManager.updated.remove(this.update, this);
        // App.instance.updateManager.updated.add(this.update, this);
    }

    public stop() {
        // App.instance.updateManager.updated.remove(this.update, this);
        DoLater.removeAllObjectFunctions(this);
        this.playing = false;
    }

    public update(delta: number) {
        // console.log("up", delta, this.playing);
        if (!this.playing)
            return;

        //this.elapsedTime += delta; // Date.now() - this.startTime;
        for (let i = 0; i < this.hierarchy.length; i++) {
            this.hierarchy[i].updateAnimation(delta);
        }
    }

    public findNodeByName(label: string): AnimationNode | null {
        for (let i = 0; i < this.hierarchy.length; i++) {
            const node = this.hierarchy[i].findNodeByName(label);
            if (node) {
                return node;
            }
        }
        Logger.instance.warn("name of node not found:", label);
        return null;
    }

    public dispose() {
        this.stop();
        // super.dispose();
    }
}
