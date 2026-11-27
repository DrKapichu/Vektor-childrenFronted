import { Point } from "pixi.js";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { InsetFrame } from "../lib/graphics/ui/InsetFrame";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { ClickableBehavior } from "../lib/graphics/behaviors/ClickableBehavior";

export class Checkbox extends ContainerBase{
    private _value = false;
    public get value() { return this._value; }
    public set value(newValue: boolean) {
        this._value = newValue;
        this.checkbox.visible = newValue;
    }

    private background: InsetFrame;
    private checkbox: SimpleBitmap;
    private labelTextfield: SimpleText;

    constructor(private initialValue = false, private textLabel = "", private onClickHandler?: (value: boolean, sender: Checkbox) => void, private boxWidth = 25, private boxHeight = 25) {
        super();

        this.background = new InsetFrame(this.boxWidth, this.boxHeight);
        this.addChild(this.background);

        this.checkbox=new SimpleBitmap("checkbox01.psd");
        this.checkbox.anchor = new Point(0.5, 0.5);
        this.checkbox.scale = this.boxWidth * 0.8 / this.checkbox.width;
        this.checkbox.x = this.boxWidth * 0.5;
        this.checkbox.y = this.boxHeight * 0.5;
        this.addChild(this.checkbox);

        this.labelTextfield = new SimpleText(this.textLabel); //Styles.font_ui_texts
        this.labelTextfield.x = this.boxWidth + 5;
        this.addChild(this.labelTextfield);

        this.value = this.initialValue;

        const clickBehavior = new ClickableBehavior(this, this);
        clickBehavior.clicked.add(this.onClick, this);
    }

    public onClick() {
        this.value = !this.value;
        this.onClickHandler && this.onClickHandler(this.value, this);
    }
}
