import { Point, Graphics, Container, TextStyle } from "pixi.js";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { Signal } from "../../lib/Signal";
import { ObjectUtils } from "../../logiclib/utils";
import { Trigonometry } from "../../utilsPixi";
import { IAttack } from "../characters/battleTypes";
import { BodyItemType } from "../characters/hero/BodyItemType";
import { CharacterModel } from "../characters/hero/CharacterModel";
import { Staff } from "../characters/hero/CharacterModelHero";
import { CharacterPartsRepository } from "../characters/hero/CharacterPartsRepository";
import { ICharacterPartModel } from "../characters/hero/ICharacterPartModel";
import { ItemType, ItemTypeStaff } from "../characters/hero/ItemType";
import { ThemeManager } from "../../ThemeManager";

export class CharacterPartList extends ContainerBase {
    public iconDistancePercentage=1.2;
    constructor(private alternatives: ICharacterPartModel[], private currentIndex: number, private iconSize=80, 
        private callback: (selectedAlternative: ICharacterPartModel) => void) {
        super();
        if (this.alternatives) {
            this.addAlternatives();
        }
    }
    postDeserialize() {
        this.addAlternatives();
    }
    private addAlternatives() {
        const hl = new ContainerBase();
        this.addChild(hl);

        const altIcons = this.alternatives.map((item, i) => {
            const isSelected = this.currentIndex == i;
            const itemButton = CharacterItemIcon.create(item, this.iconSize, isSelected, i*0.05);
            itemButton.x = i*(this.iconSize *this.iconDistancePercentage);
            hl.addChild(itemButton);
            itemButton.clicked.add(()=>{this.callback(this.alternatives[i])});
            return itemButton;
        });

        const bgScale = 2;
        const buffer = 10;
        const background = new Sprite9(
            ThemeManager.theme.dialogConfig.backgroundName,
            new Point((this.iconSize*this.iconDistancePercentage*altIcons.length +buffer*2)*bgScale, (this.iconSize+buffer*2 +8)*bgScale),
            ThemeManager.theme.dialogConfig.backgroundScale9Rect
        );
        background.scale.x = 1 / bgScale;
        background.scale.y = 1 / bgScale;
        background.x = -this.iconSize * 0.5 - buffer -7;
        background.y = -this.iconSize * 0.5 - buffer;
        this.addChildAt(background, 0);
    }

}

export class CharacterPartSelector extends ContainerBase { //ContainerBase
    constructor(model: CharacterModel,
                types: ItemType[],
                private callback: (selector: CharacterPartSelector, selected: ICharacterPartModel) => void,
                targetPosition?: Point,
                iconSize = 80)
    {
        super();

        if (targetPosition) {
            const edgePosition = Trigonometry.normalized(targetPosition, 38);
            this.once("added", ()=>{
                const arrow = new Graphics();
                arrow.setStrokeStyle({ width: 2, color: "#000000", alpha: 0.3 });
                arrow.fill({ color: "#000000", alpha: 0 });
                arrow.moveTo(this.x + edgePosition.x, this.y + edgePosition.y);
                arrow.lineTo(this.x + targetPosition.x, this.y + targetPosition.y);
                if (this.parent) this.parent.addChildAt(arrow, 0);
            });
        }

        let current: ICharacterPartModel | null = null;
        let available: ICharacterPartModel[];
        const isBodyPart = ObjectUtils.isOfType(types[0], BodyItemType);
        if (isBodyPart) {
            const found = model.bodyParameters.find(_ => types.indexOf(_.type) >= 0);
            if (!found) {
                throw new Error(`Body part not found: ${JSON.stringify(types)}`);
            }
            current = <ICharacterPartModel>found;
            available = CharacterPartsRepository.instance.registered.filter(_ => types.indexOf(_.type) >= 0);
        } else {
            current = model.equipped.filter(_ => types.indexOf(_.type) >= 0)[0];
            if (!current) {
                console.log("no current", model.equipped, types);
                throw new Error(`Non-body part not found: ${JSON.stringify(types)}`);
            }
            available = model.inventory.filter(_ => types.indexOf(_.type) >= 0);
            available.splice(0, 0, current);
        }
        this.init(current, available, iconSize);
    }
    private itemList?: CharacterPartList;

    init(item: ICharacterPartModel, alternatives: ICharacterPartModel[], iconSize: number) {
        const buttonGroup = new ContainerBase();
        this.addChild(buttonGroup);
        
        const itemButton = CharacterItemIcon.create(item, 80, alternatives.length>1);
        buttonGroup.addChild(itemButton);

        itemButton.clicked.add(() => {
            // SoundManager.instance.playEffect("input_button_3");
            if (alternatives.length == 1) { return; }

            if (this.itemList) {
                this.itemList.dispose();
            }

            const selectedIndex = alternatives.indexOf(itemButton.item);
            this.itemList = new CharacterPartList(alternatives, selectedIndex, iconSize, (selected) => {
                if (this.callback) {
                    this.callback(this, selected);
                }
                // SoundManager.instance.playEffect("input_button_1");
                itemButton.item = selected;
                this.itemList?.dispose();
                // this.itemList = null;
            });
            this.addChild(this.itemList);

            this.itemList.x = Math.floor((alternatives.length-0.01)*0.5)*(-iconSize *this.itemList.iconDistancePercentage);
            this.itemList.y = 0;

        }, this);
    }

    dispose() {
        if (this.itemList) {
            this.itemList.dispose();
            // this.itemList = null;
        }
        super.dispose();
    }
}

export class CharacterItemIcon extends ContainerBase {
    public clicked = new Signal();

    public static create(item: ICharacterPartModel, size: number = 80, isSelected = false, revealDelay = -1): CharacterItemIcon {
        if (!item) throw new Error("Null item");
        return item.type == ItemType.getType(ItemTypeStaff)
            ? new CharacterItemIconStaff(item, size, isSelected, revealDelay)
            : new CharacterItemIcon(item, size, isSelected, revealDelay);
        // TODO: instantiate
        //const cls = item.type == ItemType.getType(ItemTypeStaff) ? CharacterItemIconStaff : CharacterItemIcon;
        //return <CharacterItemIcon>Instantiator.i.instantiate(cls, item, size, isSelected, revealDelay);
    }

    constructor(item: ICharacterPartModel, protected size:number = 80, private isSelected = false, revealDelay = -1) {
        super();

        const clickComponent = new ClickableBehavior(this, this);
        clickComponent.clicked.add(()=> {
            this.clicked.dispatch(this)
        });

        this.item = item;

        if (revealDelay >= 0) {
            // TODO: new RevealEffect(this, revealDelay, "POP");
        }
    }

    private _item?: ICharacterPartModel;
    public get item() { if (!this._item) throw new Error("No item"); return this._item; }
    public set item(charItem: ICharacterPartModel) {
        if (!charItem) throw new Error("No item");
        this._item = charItem;
        this.removeAllChildren();

        const bgName = this.isSelected ? "circle_golden_inset.psd" : "circle_inset.psd";
        const background = new SimpleBitmap(bgName);
        background.centerRegistrationPoint();
        background.scale = 0.55;
        this.addChild(background);
        this.addChild(this.createIcon());
    }
    createIcon(): Container {
        const icon = new SimpleBitmap(this.item.baseImage);
        icon.anchor = new Point(0.5, 0.5);
        icon.scale = 0.45; //0.5
        return icon;
    }

    dispose() {
        const usernameInputDOM = <HTMLInputElement>document.getElementById("attackPower");
        if (usernameInputDOM) {
            if ((<IAttack><any>this.item).attackPower) {
                (<IAttack><any>this.item).attackPower = parseFloat(usernameInputDOM.value);
            }
            const tmp = SceneGraph.getDescendantByName(this, "inputAttackPower");
            if (tmp) {
                tmp.destroy();
            }
        }

        super.dispose();
    }
}
export class CharacterItemIconStaff extends CharacterItemIcon {
    public attackLevelDisplay?: Container;
    createIcon(): Container {
        const item = <Staff>this.item;
        const icon = new SimpleBitmap(this.item.baseImage);
        icon.anchor = new Point(0.5, 0.5);
        icon.scale = 0.5;

        const myMask = new Graphics();
        myMask.fill({ color: "#000000" });
        myMask.rect(-this.size * 0.5, -this.size * 0.5 - 13, this.size, this.size + 13);
        myMask.fill();
        this.addChild(myMask);

        icon.y += 35;
        icon.mask = myMask;

        const stack = new ContainerBase();
        stack.x = 20;
        this.addChild(stack);

        const attackIconSize = 28;
        const borderWidth = 1.5;
        const iconFrame = new Graphics();
        iconFrame.fill({ color: "#d7d0c7" }); //(0x);
        iconFrame.roundRect(-borderWidth, -borderWidth, attackIconSize + borderWidth * 2, attackIconSize + borderWidth * 2, 9);
        stack.addChild(iconFrame);

        const attackType = item.attackType;
        const attackIcon = new SimpleBitmap(`attack_icon_${attackType}.psd`);
        attackIcon.width = attackIconSize;
        attackIcon.height = attackIconSize;
        stack.addChild(attackIcon);

        const attackPower = Math.round(item.attackPower)+1;
        if (false) { //App.instance.urlParameters.debug) {
            // stack.addChild(new DOM.Sprite('<input id="attackPower" type="text" autocapitalize="off" autocorrect="off" autocomplete="off" value="' + "" + item.attackPower + '" />', {
            //     x: 0,
            //     y: 0
            // }));
            // stack.children[stack.children.length - 1].label = "inputAttackPower";
        } else {
            if (attackPower > 1) {
                const attackLabel = new SimpleText("" + attackPower, new TextStyle({fontFamily: "Oswald Regular", fontSize: "11px", fill:"black"})); // Styles.font_magic_character_item_icon);
                attackLabel.x = attackIcon.width - attackLabel.width +5 ;
                attackLabel.y = attackIcon.height - attackLabel.height +borderWidth;
                stack.addChild(attackLabel);
                stack.children[stack.children.length - 1].label = "inputAttackPower";

                const labelBgWidth = 18;
                const labelframe = new Graphics();
                labelframe.fill({ color: 0xd7d0c7 });
                labelframe.roundRect(attackLabel.x + attackLabel.width*0.5 - labelBgWidth*0.5, attackLabel.y-borderWidth*0, labelBgWidth, attackLabel.height, 7);
                stack.addChildAt(labelframe, stack.children.length-1);

                this.attackLevelDisplay = attackLabel;
            }
        }
        return icon;
    }
}