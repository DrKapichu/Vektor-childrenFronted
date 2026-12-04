import { Container, Graphics, Point, Rectangle } from "pixi.js";
import { AssetLoader } from "../lib/AssetLoader";
import { DoLater } from "../lib/DoLater";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { InsetFrame } from "../lib/graphics/ui/InsetFrame";
import { Overlay } from "../lib/graphics/ui/Overlay";
import { VList } from "../lib/graphics/ui/VList";
import { HSpace, VSpace } from "../lib/graphics/ui/VSpace";
import { Tweener } from "../lib/Tweener";
import { ArrayUtils, RndUtils } from "../logiclib/utils";
import { DialogBase } from "../ui/DialogBase";
import { RevealEffect } from "../ui/effects/ParticleExplosion";
import { ProgressBar } from "../ui/ProgressBar";
import { ThemeButton } from "../ui/ThemeButton";
import { ButtonOrnaments } from "./ButtonOrnaments";
import { HeroCharacter } from "./characters/HeroCharacter";
import { StarAnimation } from "./StarAnimation";
import { App } from "../App";
import { ThemeManager } from "../ThemeManager";
import { ServiceProvider } from "../logiclib/serviceProvider";
import { Settings } from "../Settings";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";
import { BattleCharacter } from "./characters/battleCharacter";
import { VektorTheme } from "./VektorTheme";
import { CharacterItemIcon, CharacterItemIconStaff } from "./map/CharacterPartList";
import { CharacterPartsRepository } from "./characters/hero/CharacterPartsRepository";
import { ThemeText } from "../ui/ThemeText";
import { DialogGeneric } from "../game/verbal/DialogGeneric";

import { LoadingOverlay } from "../ui/LoadingOverlay";

export interface MagicCutSceneConfig {
    noOfImages: number;
    imageBasePath: string;
    soundBasePath?: string;
    endBackgroundSound?: string;
    backgroundSound?: string;
}

export class MagicCutSceneTriggerAction extends ContainerBase {
    private cutSceneName = "intro"
    private currentIndex = -1;
    private images: (Container | null)[] = [];
    private previousButton?: BitmapButton;
    private loadingOverlay?: LoadingOverlay;
    private slideLoadPromises: Map<number, Promise<void>> = new Map();

    constructor(private properties: MagicCutSceneConfig, private closeCallBack?: Function) {
        super();

        if (false) { //App.instance.urlParameters["noIntro"]) {
            this.dispose();
        } else {
            this.addChild(new Overlay(1));
            this.loadingOverlay = new LoadingOverlay();
            this.addChild(this.loadingOverlay);
            this.onPreLoad();
        }
    }

    private ensureSlideLoaded(index: number): Promise<void> {
        const existing = this.slideLoadPromises.get(index);
        if (existing) return existing;
        const list = this.imageList;
        if (index < 0 || index >= list.length) return Promise.resolve();
        const promise = AssetLoader.preload([list[index]], { throwOnError: true });
        this.slideLoadPromises.set(index, promise);
        return promise;
    }

    private preloadRemainingInBackground() {
        const list = this.imageList;
        for (let i = 1; i < list.length; i++) {
            // Kick off background preloading without blocking playback
            this.ensureSlideLoaded(i).catch(err => {
                console.warn(`Background preload failed for slide ${i}`, err);
            });
        }
    }

    async onPreLoad() {
        const list = this.imageList;
        if (list.length === 0) {
            this.dispose();
            return;
        }
        try {
            await this.ensureSlideLoaded(0);
            if (this.isDisposed) return;
            this.removeLoadingOverlay();
            this.addContent();
            this.showNext();
            this.preloadRemainingInBackground();
        } catch (err) {
            if (this.isDisposed) return;
            this.removeLoadingOverlay();
            console.error("Failed to load intro slide 0", err);
            this.addChild(new DialogGeneric(
                { title: "Error", description: "Could not load story. Please try again.", closeButtonText: "Retry" },
                () => {
                    this.slideLoadPromises.delete(0);
                    this.loadingOverlay = new LoadingOverlay();
                    this.addChild(this.loadingOverlay);
                    this.onPreLoad();
                }
            ));
        }
    }

    private removeLoadingOverlay() {
        if (this.loadingOverlay) {
            this.loadingOverlay.dispose();
            this.loadingOverlay = undefined;
        }
    }

    private createSlideContainer(path: string): Container {
        const rect = new Rectangle(10, 10, App.instance.rendererManager.stageWidth - 20, App.instance.rendererManager.stageHeight - 20);
        let image: Container;
        try {
            image = new SimpleBitmap(path);
        } catch (err) {
            const im = new Graphics();
            image = im;
            im
                .fill(0xff0000)
                .rect(0, 0, 200, 200)
                .fill();
        }
        image.pivot = new Point(image.width * 0.5, image.height * 0.5);
        image.x = rect.x + rect.width * 0.5;
        image.y = rect.y + rect.height * 0.5;
        image.visible = false;
        // Insert below UI buttons (which are at the top of children)
        this.addChildAt(image, Math.min(1, this.children.length));
        return image;
    }

    addContent() {
        const rect = new Rectangle(10, 10, App.instance.rendererManager.stageWidth - 20, App.instance.rendererManager.stageHeight - 20);
        this.images = new Array(this.imageList.length).fill(null);

        const continueButton = ThemeManager.theme.createButton("next");
        continueButton.x = rect.x + rect.width - continueButton.width;
        continueButton.y = rect.y + rect.height - continueButton.height;
        continueButton.clicked.add(this.showNext, this);
        this.addChild(continueButton);

        const previousButton = ThemeManager.theme.createButton("previous");
        previousButton.x = rect.x;
        previousButton.y = rect.y + rect.height - previousButton.height;
        previousButton.clicked.add(this.showPrevious, this);
        this.addChild(previousButton);
        this.previousButton = previousButton;

        if (this.properties.backgroundSound !== "") {
            ServiceProvider.instance.audio.play(this.properties.backgroundSound ? this.properties.backgroundSound : this.cutSceneName + "_loop", { category: "bg"});
        }
    }

    private async showNext() {
        const audio = ServiceProvider.instance.audio;
        if (this.currentIndex == this.properties.noOfImages - 1) {
            if (this.properties.endBackgroundSound) {
                audio.play(this.properties.endBackgroundSound, { category: "bg" });
            } else {
                audio.stopAll("bg");
            }
            new DoLater(this, this.dispose, 0);
            return;
        }
        const prevIndex = this.currentIndex;
        const nextIndex = prevIndex + 1;
        await this.ensureSlideAndShow(prevIndex, nextIndex);
        if (this.properties.soundBasePath) {
            audio.play(this.properties.soundBasePath.replace("##", `${this.currentIndex}`));
        }
    }

    private async showPrevious() {
        if (this.currentIndex <= 0) return;
        const prevIndex = this.currentIndex;
        await this.ensureSlideAndShow(prevIndex, prevIndex - 1);
    }

    private async ensureSlideAndShow(prevIndex: number, targetIndex: number) {
        const list = this.imageList;
        if (!AssetLoader.has(list[targetIndex].split('/').splice(-1, 1)[0].split('.')[0])) {
            this.loadingOverlay = new LoadingOverlay();
            this.addChild(this.loadingOverlay);
            try {
                await this.ensureSlideLoaded(targetIndex);
            } catch (err) {
                console.warn(`Failed to load slide ${targetIndex}`, err);
            } finally {
                this.removeLoadingOverlay();
            }
        }
        if (this.isDisposed) return;
        this.currentIndex = targetIndex;
        this.showSlide(prevIndex, targetIndex);
    }

    private showSlide(prevIndex: number, index: number) {
        const transitionDuration = 0.6;
        if (prevIndex > -1 && prevIndex !== index) {
            const lastImage = this.images[prevIndex];
            if (lastImage) {
                Tweener.removeTweens(lastImage);
                Tweener.addTween(lastImage, { delay: transitionDuration * 0.3, time: transitionDuration, alpha: 0, onComplete: () => {
                    lastImage.visible = false;
                }});
            }
        }

        let newImage = this.images[index];
        if (!newImage) {
            newImage = this.createSlideContainer(this.imageList[index]);
            this.images[index] = newImage;
        }
        newImage.alpha = 0;
        newImage.visible = true;
        Tweener.removeTweens(newImage);
        Tweener.addTween(newImage, { delay: 0, time: transitionDuration, alpha: 1 });

        if (this.previousButton) this.previousButton.visible = this.currentIndex != 0;
    }

    private get imageList() {
        return this.getListFromImages(this.properties.imageBasePath, o => {
            return `${o + 1}`.padStart(2, '0');
        });
    }
    private getListFromImages(basePath: string, xform: (val: number) => string) {
        if (basePath.indexOf("##") < 0) basePath = basePath + "##.jpg";
        return ArrayUtils.range(0, this.properties.noOfImages - 1)
            .map(xform)
            .map(o => basePath.replace("##", o));

    }
    dispose() {
        this.removeLoadingOverlay();
        super.dispose();
        if (this.closeCallBack) this.closeCallBack();
        this.closeCallBack = undefined;
        AssetLoader.unload(this.imageList);
    }
}


export interface UnlockPetConfig {
    petName:string;
}
export class UnlockPetTriggerAction extends DialogBase {
    private pet?: BattleCharacter;

    constructor(private properties: UnlockPetConfig, private closeCallBack?: Function) {
        super(0.2, 0.4, false, "fanfare");
    }

    public preload() {
        if (ThemeManager.theme instanceof VektorTheme) {
            this.assetsToLoad = this.assetsToLoad.concat(ThemeManager.theme.getPetsAssetListByName(this.properties.petName));
        }
        super.preload();

        // metaphor.unlockPet(this.properties.petName);
        // if (this.petData.unlockedPets.indexOf(name) == -1) {
        //     this.petData.unlockedPets.push(name);
        // }
    }

    public addContent() {
        this.content.align="CENTER";
        // var maxWidth:number=Math.min(Settings.appWidth * 0.7, 600);
        // var petBG = new InsetFrame()

        const characterFrame = new InsetFrame(135, 115);
        this.content.addChild(characterFrame);

        const currentPetName = this.properties.petName;
        const assetName = "pet_"+currentPetName+"_idle01";
        const characterData = AssetLoader.getAsset(assetName)?.data;
        const pet = new BattleCharacter(characterData); // 1, 0, 0.5, 1
        pet.x = characterFrame.width * 0.45;
        pet.y = characterFrame.height * 0.9;
        characterFrame.addChild(pet);
        pet.stopAnimation();
        pet.playIdleAnimation(false);
        pet.visible = false;
        this.pet = pet;

        // close button
        const closeButton = ThemeManager.theme.createButton("done", { disableAfterClick: true });
        closeButton.clicked.add(this.onClose, this);
        this.content.addChild(closeButton);
    }

    addBackground() {
        super.addBackground();
        if (this.pet) this.pet.visible = true;
    }

    onClose() {
        if (this.closeCallBack != null) this.closeCallBack(this);
        this.hide();
    }

    dispose() {
        DoLater.removeAllObjectFunctions(this);
        this.closeCallBack = undefined;

        super.dispose();
    }
}

export interface AchievementConfig {
    gfx?: string;
}
export class AchievementTriggerAction extends DialogBase {
    private achievementBackground?: SimpleBitmap;
    // private achievementId:string;
    private showDuration: number = 3000;

    private resources: {[key: string]: string} = {
        bg: "achievements/achievement_shine01.png",
        fg: ""
    };

    constructor(private achievementId: string, private properties: AchievementConfig, private closeCallBack?: Function, baseGfxPath = "achievements/achievement_##.png") {
        super(0.2, 0.4, false, "fanfare");
        const x = this.properties.gfx || this.achievementId;
        this.resources.fg = baseGfxPath ? baseGfxPath.replace("##", x) : x; //this.properties.gfx || `achievements/achievement_${this.achievementId}.png`;
    }

    preload() {
        this.assetsToLoad = this.assetsToLoad.concat(["achievements/achievements.json"]); //Object.keys(this.resources).map(o => `${this.resources[o]}`))
        super.preload();
    }

    public addContent() {
        this.content.align = "MIN";
        // var maxWidth = Math.min(Settings.appWidth*0.7, 600);

        const container = new ContainerBase();
        this.content.addChild(container);

        this.achievementBackground = new SimpleBitmap(this.resources.bg);
        this.achievementBackground.centerRegistrationPoint();
        this.achievementBackground.scale = 1.2;
        Tweener.addTween(this.achievementBackground, {time: this.showDuration, rotation: this.showDuration * 1, transition: "linear"});
        container.addChild(this.achievementBackground);

        const achievement = new SimpleBitmap(this.resources.fg); //imageId.indexOf(".") < 0 ? "achievement_" + imageId + ".png" : imageId );
        achievement.scale = 0.7;
        achievement.interactive = true;
        achievement.on('mouseup', () => this.onClose());
        achievement.on('touchend', () => this.onClose());
        //achievement.mouseup = achievement.touchend = ()=>this.onClose();
        container.addChild(achievement);

        this.achievementBackground.x = achievement.width * 0.5;
        this.achievementBackground.y = achievement.height * 0.5;
        this.achievementBackground.visible = false;

        container.x = this.content.width * 0.5 - container.width * 0.5;

        new DoLater(this, this.onClose, this.showDuration);
    }

    public addBackground() {
        super.addBackground();
        if (this.achievementBackground) this.achievementBackground.visible = true;
    }

    private onClose() {
        if (this.closeCallBack != null) this.closeCallBack(this);
        this.hide();
    }

    dispose() {
        DoLater.removeAllObjectFunctions(this);
        this.closeCallBack = undefined;
        super.dispose();
    }
}

export class UnlockMonsterTriggerAction extends DialogBase {
    // Aha, this is probably from Planetjakten
    constructor(private properties: any = {}, private closeCallBack? :Function) {
        super(0, 0.4, false, "explain_mascot_popup");
        // UnlockMonsterTriggerAction.modifyState();
    }

    // static modifyState() {
    //     var monsterData = (<PlanetRaceMetaphor>MetaphorManager.instance).dataTyped.monsterData;
    //     monsterData.unlockedBox = 1;
    // }

    preload() {
        this.assetsToLoad.push("assets/monster/monster.json");
        super.preload();
    }

    addContent() {
        this.content.align = "CENTER";
        this.content.autoUpdate = false;
        const maxWidth = Math.min(App.instance.rendererManager.stageWidth * 0.7, 600);

        const title = new ThemeText("#parcelSmall", DialogGeneric.font_ui_title, { maxWidth: maxWidth }); // TODO: localize
        this.content.addChild(title);

        const image = new SimpleBitmap("monster_nest_icon1.png");
        this.content.addChild(image);

        const description = new ThemeText("#parcelSmallLookInside", DialogGeneric.font_ui_texts_centered, { maxWidth: maxWidth }); // TODO: localize
        this.content.addChild(description);
        
        const closeButton = ThemeManager.theme.createButton("done", { disableAfterClick: true });
        closeButton.clicked.add(this.onClose, this);

        this.content.addChild(closeButton);
        this.content.autoUpdate = true;
    }

    private onClose() {
        if (this.closeCallBack) {
            this.closeCallBack(this);
        }
        this.hide();
    }
}

export interface NewItemConfig {
    itemId: string;
} 
export class NewItemTriggerAction extends DialogBase {
    private modificationResult: any;

    constructor(private properties: any = {}, private closeCallBack?: () => void) {
        super(0.2, 0.4, false, "fanfare");
        
        // this.modificationResult = NewItemTriggerAction.modifyState(<TriggerActionData>{ id: id, properties: properties });
        //this.id = id;
        this.closeCallBack = closeCallBack;

        this.fixedWidth = 250;
        this.fixedHeight = 200;
    }

    public preload() {
        this.assetsToLoad.push("assets/magical/ui/magicalUIAssets.json");
        this.assetsToLoad.push("assets/magical/effects/effectAssets.json");
        this.assetsToLoad = this.assetsToLoad.concat(HeroCharacter.assets);
        super.preload();
    }

    // static modifyState(data: TriggerActionData): any {
    //     var itemId = data.id;
    //     if (data.properties && data.properties.itemId) {
    //         itemId = data.properties.itemId;
    //         delete data.properties.itemId;
    //     }
    //     var item = Character.CharacterPartsRepository.instance.get(itemId);
    //     var result = { found: false, wasNew: false, upgraded: {} };
    //     if (item) {
    //         result.found = true;
    //         var cm = new Character.CharacterModelHero();
    //         var existing = cm.getItemById(itemId); //((<Object>item.type).constructor, false);
    //         if (existing) {
    //             result.upgraded = data.properties;
    //             Overrider.override(existing, data.properties);
    //         } else {
    //             result.wasNew = true;
    //             cm.inventory.push(item);
    //         }
    //         cm.save();
    //     }
    //     return result;
    // }

    addContent() {
        this.content.autoUpdate = false;
        this.content.addChild(new HSpace(this.fixedWidth));

        const w = this.fixedWidth || 300;
        const item = CharacterPartsRepository.instance.get(this.properties.itemId);
        if (item) {
            const icon = CharacterItemIcon.create(item);
            this.content.addChild(icon); //new SimpleBitmap(item.baseImage)
            icon.x = w * 0.5;
            icon.y = 60;
            icon.scale = 1.5;
            
            if (icon instanceof CharacterItemIconStaff) {
                if (icon.attackLevelDisplay) {
                    new RevealEffect(icon.attackLevelDisplay, 0.5, "POP");
                }
            }
        } else {
            console.warn("No item found", this.properties.itemId);
        }

        const closeButton = ThemeManager.theme.createButton("done", { disableAfterClick: true } );
        closeButton.clicked.add(this.onClose, this);
        closeButton.x = w * 0.5 - closeButton.width * 0.5;
        closeButton.y = 135;

        this.content.addChild(closeButton);
    }

    private onClose() {
        this.dispose();
        if (this.closeCallBack) {
            this.closeCallBack();
            this.closeCallBack = undefined;
        }
    }
}
