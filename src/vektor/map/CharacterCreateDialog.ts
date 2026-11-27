import { Point, Container } from "pixi.js";
import { AnimationNode } from "../../lib/graphics/animation/AnimationNode";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SceneGraph } from "../../lib/graphics/SceneGraph";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";
import { InsetFrame } from "../../lib/graphics/ui/InsetFrame";
import { DialogBase } from "../../ui/DialogBase";
import { ThemeButton } from "../../ui/ThemeButton";
import { ObjectUtils } from "../../logiclib/utils";
import { BattleCharacter } from "../characters/battleCharacter";
import { BodyPartTypeSkin, BodyPartTypeHair } from "../characters/hero/BodyItemType";
import { CharacterDefinition, CharacterModelHero } from "../characters/hero/CharacterModelHero";
import { ICharacterViewModifier } from "../characters/hero/ICharacterPartModel";
import { ItemType, ItemTypeSuit, ItemTypeHat } from "../characters/hero/ItemType";
import { HeroCharacter } from "../characters/HeroCharacter";
import { CharacterModDialog } from "./CharacterModDialog";
import { CharacterPartSelector } from "./CharacterPartList";
import { ServiceProvider } from "../../logiclib/serviceProvider";

export type PartSelectorDefinition = {
    types: ItemType[],
    x: number,
    y: number,
    arrowX: number,
    arrowY: number
}

export class CharacterCreateDialog extends DialogBase {
    // private defaultUserName: string;
    private closeButton?: BitmapButton;
    private closeCallBack?: (caller: DialogBase) => void;
    protected character?: CharacterModelHero; //CharacterComponent;
    protected characterView?: BattleCharacter;
    protected editorArea?: ContainerBase;
    private originalDef: CharacterDefinition; // stupid way to detect if we need to save changes

    constructor(closeCallBack?: (caller: DialogBase) => void) {
        super();
        this.closeCallBack = closeCallBack;
        this.fixedWidth = 500;
        this.fixedHeight = 415;
        this.originalDef = ObjectUtils.deepCopy(CharacterModelHero.definition);
    }

    preload() {
        this.assetsToLoad = this.assetsToLoad.concat(HeroCharacter.assets);
        super.preload();
    }

    protected addContent() {
        if (this.isDisposed) { return; }
        const sg = {
            editorArea: {
                _: { _class: ContainerBase },
            }
        };
        SceneGraph.instantiateSceneGraph(sg, this.content);
        this.editorArea = <ContainerBase>this.content.getChildByName("editorArea");
        // this.editorArea = new ContainerBase();
        // this.content.addChild(this.editorArea);
        const characterAreaWidth = 500;

        // const bgScale = 2;
        const characterFrame = new InsetFrame(characterAreaWidth, 335);
        this.editorArea.addChild(characterFrame);

        this.addLowerInterface();

        // create character area (is done after all content has been layed out, since character pops out of its frame)
        this.character = new CharacterModelHero();

        this.characterView = new HeroCharacter(1, 1);
        this.characterView.scale = 0.7;
        this.characterView.x = characterAreaWidth * 0.43;
        this.characterView.y = 315;

        // const result = [];
        // const root = this.characterView.children.find(_ => ObjectUtils.isOfType(_, AnimationRoot));
        // CharacterModDialog.recGetBitmaps(<Container>root, [], result);
        this.character.modifyView(this.characterView);

        this.editorArea.addChild(this.characterView);
        this.subAddContent();
    }

    public addBackground() {
        if (this.isDisposed) { return; }
        super.addBackground();
        // TODO: new ButtonOrnaments(this.closeButton);
    }

    protected addLowerInterface() {
        this.closeButton = new ThemeButton("done", true);
        this.closeButton.clicked.add(this.onClose, this);
        // this.closeButton.x = this.fixedWidth *0.5  - this.closeButton.width *0.5;
        this.content.addChild(this.closeButton);
    }

    protected subAddContent() {
        const types: PartSelectorDefinition[] = [
            { types: [ItemType.getType(ItemTypeSuit)], x: 190, y: -60, arrowX: -195, arrowY: -50 },
            { types: [ItemType.getType(BodyPartTypeSkin)], x: 200, y: -160, arrowX: -215, arrowY: -40 },
            { types: [ItemType.getType(BodyPartTypeHair)], x: 160, y: -250, arrowX: -225, arrowY: 20 },
            { types: [ItemType.getType(ItemTypeHat)], x: -160, y: -190, arrowX: 130, arrowY: -78 }
        ];
        this.addPartSelectors(types);
        this.addHandAnimation();
    }

    // TODO:
    // protected handAnim: TouchAnimation;
    protected addHandAnimation() {
        //     this.handAnim = new TouchAnimation();
        //     this.addChild(this.handAnim);
        //     this.handAnim.addSetPositionCommand(this.width * 0.5, this.height * 0.5);
        //     var selector = this.editorArea.children[this.editorArea.children.length - 1];
        //     this.handAnim.addWaitCommand(0.5);
        //     this.handAnim.addMoveToTargetCommand(selector);
        //     this.handAnim.addTouchCommand();
        //     this.handAnim.addCallbackCommand(() => {
        //         (<any>selector).children[0].children[0].clicked.dispatch();
        //     });
        //     this.handAnim.addWaitCommand(0.5);
        //     this.handAnim.addMoveToTargetCommand(selector,0.5,-(<any>selector).width *0.75);
        //     this.handAnim.addTouchCommand();
        //     this.handAnim.addCallbackCommand(() => {
        //         (<any>selector).itemList.dispose();
        //     });
        //     this.handAnim.start();
    }

    protected addPartSelectors(typesArray: PartSelectorDefinition[]) {
        if (!this.editorArea || !this.characterView || !this.character) return;

        for (const v of typesArray) {
            try {
                const selector = new CharacterPartSelector(
                    this.character,
                    v.types,
                    (selector, selected) => {
                        // TODO: if (this.handAnim) this.handAnim.dispose();
                        if (!this.character || !this.characterView) return;
                        this.character.equip(selected);
                        const tmp = <ICharacterViewModifier><any>selected;
                        if (tmp.modifyView) {
                            tmp.modifyView(this.characterView, this.character);
                        }
                        // this.character.save();
                    },
                    new Point(v.arrowX, v.arrowY));
                selector.x = this.characterView.x + v.x;
                selector.y = this.characterView.y + v.y;
                this.editorArea.addChild(selector);
            } catch (err) {
                console.error(err);
            }
        }
    }

    // private static recFreshenUpTreeLeaves(parent: Container) {
    //     if (parent.children.length == 1) {
    //         const c = parent.children[0];
    //         if (ObjectUtils.isOfType(c, SimpleBitmap)) { //Animation.AnimationNode
    //             parent.removeChild(c);
    //             parent.parent.addChild(c);
    //             parent.parent.removeChild(parent);
    //             (<AnimationNode>parent).dispose();
    //             return;
    //         }
    //     }
    //     for (const c of parent.children) {
    //         if ((<any>c).children) {
    //             CharacterModDialog.recFreshenUpTreeLeaves(<Container>c);
    //         }
    //     }
    // }
    private static recGetBitmaps(parent: Container, path: string[], result: string[]) {
        for (let c of parent.children) {
            path.push(c.label);
            if (ObjectUtils.isOfType(c, SimpleBitmap)) {
                result.push(path.join(","));
            } else if ((<any>c).children) {
                CharacterModDialog.recGetBitmaps(<Container>c, path, result);
            }
            path.pop();
        }
    }

    private onClose() {
        if (this.character) {
            const def = this.character.getSaveInfo();
            if (!ObjectUtils.deepEqual(def, this.originalDef)) {
                CharacterModelHero.definition = def;
                ServiceProvider.instance.apiWrapper.patchUserData({ userData: def }, true);
            }
        }
        if (this.closeCallBack != null) {
            this.closeCallBack(this);
        }

        this.hide();
    }

    public dispose() {
        // if (this.handAnim) {
        //     this.handAnim.dispose();
        //     this.handAnim = null;
        // }
        // this.character = null;
        // this.closeCallBack = null;
        // this.closeButton=null;
        super.dispose();
    }
}
