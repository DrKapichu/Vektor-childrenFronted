import { NodeData } from "./AnimData";


export class TrackData {
    public r: number[][] = [];
    public x: number[][] = [];
    public y: number[][] = [];
    public z: number[][] = [];
    public scaleX: number[][] = [];
    public scaleY: number[][] = [];

    constructor(public animationName: string) { }

    public fromJson(obj: NodeData, scale: number) {
        this.r = [];
        for (let i = 0; i < obj.r.length; i++) {
            this.r.push([obj.r[i][0] * scale, obj.r[i][1] * scale]);
        }
        for (let i = 1; i < this.r.length; i++) {
            while (Math.abs(this.r[i - 1][1] - this.r[i][1]) > Math.PI) {
                this.r[i][1] += Math.PI * 2 * (this.r[i - 1][1] - this.r[i][1] >= 0 ? 1 : -1);
            }
        }

        this.x = [];
        for (let i = 0; i < obj.x.length; i++) {
            this.x.push([obj.x[i][0] * scale, obj.x[i][1] * scale]);
        }

        this.y = [];
        for (let i = 0; i < obj.y.length; i++) {
            this.y.push([obj.y[i][0] * scale, obj.y[i][1] * scale * -1]); // NOTE: y is inverted should this be set in file format instead?
        }

        this.z = [];
        for (let i = 0; i < obj.z.length; i++) {
            this.z.push([obj.z[i][0] * scale, obj.z[i][1] * scale]);
        }

        this.scaleX = [];
        for (let i = 0; i < obj.scaleX.length; i++) {
            this.scaleX.push([obj.scaleX[i][0] * scale, obj.scaleX[i][1] * scale]);
        }

        this.scaleY = [];
        for (let i = 0; i < obj.scaleY.length; i++) {
            this.scaleY.push([obj.scaleY[i][0] * scale, obj.scaleY[i][1] * scale]);
        }
    }
}
