import { Point, Rectangle } from "pixi.js";
import { StimuliWord } from "../verbal/StimuliWord";
import { CrosswordWord } from "./ProblemCrossword";


export class CrosswordDefinition {
    public words: CrosswordWord[] = [];
    public difficulty = 0;
    public id = 0;

    constructor(def: any = null) {
        this.words = [];
        if (def != null) {
            this.loadXml(def);
        }
    }

    public loadXml(xml: any): void {
        // console.log(xml);
        this.words = [];
        let tmp = "" + xml["difficulty"];
        this.difficulty = tmp.length > 0 ? parseInt(tmp) : -1;

        tmp = "" + xml.id;
        this.id = tmp.length > 0 ? parseInt(tmp) : -1;

        if (xml.words != null) {
            const words = (xml.words as any[]).map(o => {
                const img = o.imagePath as string;
                const loc = new Point(o.startX as number, o.startY as number);
                const stimuliWord = new StimuliWord(o.word as string, undefined, o.imagePath);
                const horizontal = o.isHorizontal as boolean;
                return new CrosswordWord(stimuliWord, loc.x, loc.y, horizontal, img);
            });
            words.forEach(w => this.addWord(w));
        } else {
            for (let i = 0; i < xml["Word"].length; i++) {
                const item = (<any>xml)["Word"][i];
                const img: string = item["img"];
                const s: string = item["loc"];
                const spl: Array<string> = s.split(",");
                const loc: Point = new Point(Number(spl[0]), Number(spl[1]));
                const stimuliWord = new StimuliWord(item["text"]); // WordList.getWord(item["text"]);
                const horizontal = item["v"] == null;
                this.addWord(new CrosswordWord(stimuliWord, loc.x, loc.y, horizontal, img));
            }
        }
    }

    public addWord(word: CrosswordWord): void {
        this.words.push(word);
    }

    public get letters() {
        // TODO: only those in words? language?
        return [...Array(26).keys()].map(o => 65 + o).concat([197, 196, 214]).map(o => String.fromCharCode(o));
    } 

    public get bounds() {
        const addImgSlot = true;
        const tl = new Point(99999, 99999);
        const br = new Point(-99999, -99999);
        for (let i = 0; i < this.words.length; i++) {
            const w = this.words[i];
            tl.x = Math.min(tl.x, w.startX - (addImgSlot && w.isHorizontal ? 1 : 0));
            tl.y = Math.min(tl.y, w.startY - (addImgSlot && !w.isHorizontal ? 1 : 0));
            if (w.isHorizontal) {
                br.x = Math.max(br.x, w.startX + w.word.word.length);
                br.y = Math.max(br.y, w.startY);
            } else {
                br.x = Math.max(br.x, w.startX);
                br.y = Math.max(br.y, w.startY + w.word.word.length);
            }
        }
        return new Rectangle(tl.x, tl.y, Math.max(br.x - tl.x, 1), Math.max(br.y - tl.y, 1));
    }

    public renderToString(): string {
        const rct = this.bounds;
        let i: number;
        let j: number;
        let rows: string[][] = [[]];
        for (i = 0; i < rct.height; i++) {
            const tmpRow: string[] = [];
            for (j = 0; j < rct.width; j++) {
                tmpRow.push("");
            }
            rows.push(tmpRow);
        }
        for (let w of this.words) {
            let tmpX = w.startX - rct.x;
            let tmpY = w.startY - rct.y;
            for (i = 0; i < w.word.word.length; i++) {
                const existing = rows[tmpY][tmpX];
                const toSet = w.word.word.substr(i, 1);
                if (existing.length == 0) {
                    rows[tmpY][tmpX] = toSet;
                } else if (existing == toSet) {
                } else {
                    console.log("Incorrect crossing: " + existing + " " + toSet);
                }
                if (w.isHorizontal) { tmpX++; }
                else { tmpY++; }
            }
        }
        let result = "";
        for (i = 0; i < rct.height; i++) {
            const tmpRow = rows[i];
            let tmp = "";
            for (j = 0; j < tmpRow.length; j++) {
                tmp += tmpRow[j].length == 0 ? " " : tmpRow[j];
            }
            result += tmp + "\n";
        }
        return result;
    }

    public dispose() {
        // for(let i = 0; i < this.words.length; i++){
        //     this.words[i].dispose();
        // }
        // this.words = null;
        // this.difficulty = null;
        // this.id = null;
    }
}
