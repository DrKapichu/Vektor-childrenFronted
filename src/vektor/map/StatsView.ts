import { Point, TextStyle } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { VList } from "../../lib/graphics/ui/VList";
import { VSpace } from "../../lib/graphics/ui/VSpace";
import { ArrayUtils, ObjectUtils } from "../../logiclib/utils";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { HList } from "../../lib/graphics/ui/HList";

class StatView extends ContainerBase {
    icon: string = "";

    private labelText?: SimpleText;
    private _value: any = "";
    get value(): any { return this._value; }
    set value(v: any) {
        this._value = v;
        if (this.labelText) this.labelText.text = this._value;
    }
    
    postDeserialize() {
        const bmp = new SimpleBitmap(this.icon);
        this.addChild(bmp);
        bmp.anchor = new Point(0.5, 0);
        bmp.scale = 0.4;

        this.labelText = new SimpleText(this.value, new TextStyle({ fontFamily: "Oswald Light", fontSize: "18px", fill: "black"}));
        this.labelText.label = "txt";
        this.labelText.anchor = new Point(0.5, 0);
        this.labelText.y = bmp.height + 5;
        this.addChild(this.labelText);
    }
}

export class StatsView extends ContainerBase {
    constructor() {
        super();

        const stack = new VList(10);
        SceneGraph.instantiateSceneGraph({
            playerLevel: {
                _: { _class: StatView, icon: "shield_background.psd" },
            },
            gap2: {
                _: { _class: VSpace, size: 20 },
            },
            stars: {
                _: { _class: StatView, icon: "magic_crystal_1.psd" },
            },
            gap1: {
                _: { _class: VSpace, size: 20 },
            },
            numGold: {
                _: { _class: StatView, icon: "magic_key_3.psd" },
            }
        }, stack);
        this.addChild(stack);
    }
    set stats(value: any) {
        ObjectUtils.getProperties(value).forEach(prop => {
            const d = SceneGraph.getDescendantByName(this, prop);
            if (ObjectUtils.isOfType(d, StatView)) {
                (<StatView>d).value = value[prop];
            }
        });
    }
}

export class TrophyView extends ContainerBase {
    private stack: ContainerBase;
    constructor() {
        super();
        this.stack = new VList(10);
        this.addChild(this.stack);
    }

    set trophies(value: string[]) {
        const numColumns = 7;
        const numRows = Math.ceil(value.length / numColumns);
        ArrayUtils.range(0, numRows - 1).forEach(rowIndex => {
            const hl = new HList(5);
            const arr = value.slice(rowIndex * numColumns, (rowIndex + 1) * numColumns);
            arr.map(item => {
                const container = new ContainerBase();
                const background = new SimpleBitmap("circle_inset.psd");
                background.centerRegistrationPoint();
                background.scale = 0.55;
                container.addChild(background);

                if (item) {
                    const bmp = new SimpleBitmap(item); //"achievement_" + item.properties.gfx + ".png");
                    bmp.anchor = new Point(0.5, 0.5);
                    bmp.scale = 0.38
                    container.addChild(bmp);
                }
                return container;
            }).forEach(_ => hl.addChild(_))
            this.stack.addChild(hl);
        });
    }
}
