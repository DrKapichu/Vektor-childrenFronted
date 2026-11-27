import { Point, Rectangle, TextStyle, TextStyleOptions } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";
import { StimuliWord } from "./StimuliWord";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { ThemeText } from "../../ui/ThemeText";
import { Tweener } from "../../lib/Tweener";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { VList } from "../../lib/graphics/ui/VList";
import { HList } from "../../lib/graphics/ui/HList";
import { RndUtils } from "../../logiclib/utils";
import { DoLater } from "../../lib/DoLater";
import { AssetLoader } from "../../lib/AssetLoader";


export interface IWord {
    text: string;
    image?: string;
    sound?: string;
}

export interface IWordPicMemoryStimuli {
    words: IWord[];
    grid: { index: number, isImage: boolean }[][];
    initialRevealMs: number;
    revealMs: number;
}

export class ProblemWordPicMemory extends ContainerBase {
    cardList: WordPicMemoryCard[] = [];
    private attempts: { image: string, text: string}[] = [];

    constructor(private controller: AgnosticGameController) {
        super();
        this.controllerHookup(controller.signals);
    }

    public dispose() {
        this.controller.signals.addItems.removeByTarget(this);
        this.controller.signals.enable.removeByTarget(this);
        super.dispose();
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.addOnce(async (args) => {
            const def = <IWordPicMemoryStimuli>(args.stimuli.item || args.stimuli) || this.stimuli;
            await this.prepare(def);
            this.addContent();

            // signals.addItems.removeByTarget(this);
        }, this);
    }

    // public async tempTest(stimuli: IWordPicMemoryStimuli) {
    //     await this.prepare(stimuli);
    //     this.addContent();
    // }
    private stimuli?: IWordPicMemoryStimuli;
    private async prepare(stimuli: IWordPicMemoryStimuli) {
        this.stimuli = stimuli;
        const missing = stimuli.words.filter(o => !o.image);
        if (missing.length) {
            console.warn(`Missing images: ${missing.map(o => `${o.text}:${o.image}`).join(', ')}`);
        }
        await AssetLoader.preload(stimuli.words.map(o => o.image || "").map(o => o.indexOf("/") < 0 ? `wordpic/large/${o}` : o));
    }

    private addContent() {
        if (!this.stimuli) throw new Error("No stimuli");
        const content = new ContainerBase();

        this.cardList = [];
        const vlist = new VList(10);

        const reveal = this.stimuli.initialRevealMs;

        let hideOnClick = true;

        const hideAll = () => {
            const cards = vlist.children.map(o => o.children).flat();
            cards.forEach(o => { if (o instanceof WordPicMemoryCard) { o.flip(false); }});
            hideOnClick = false;
        };

        this.stimuli.grid.forEach((row, y) => {
            const hList = new HList(10);
            vlist.addChild(hList);
            row.forEach((cell, x) => {
                const word = this.stimuli!.words[cell.index];
                const card = new WordPicMemoryCard(word, cell.isImage, card => this.onCardTapped(card), card => { if (hideOnClick) hideAll(); });
                this.cardList.push(card);
                // card.interactive = false;
                card.label = word.text;
                hList.addChild(card);
                if (hideOnClick) {
                } else if (reveal > 0) {
                    new DoLater(card, () => card.flip(true), (y + x) * 0.05);
                    new DoLater(card, () => card.flip(false), reveal + 5.2 + (y + x) * 0.05);
                } else {
                    card.flip(false, true);
                }
            });
        })


        vlist.updateLayout();
        content.addChild(vlist);

        const contentRect = new Rectangle(100, 70, 930, 500);
        const localBounds = content.getLocalBounds();

        content.position.x =  ((contentRect.x + contentRect.width) - (localBounds.x + localBounds.width)) * 0.5;
        content.position.y = ((contentRect.y + contentRect.height) - (localBounds.y + localBounds.height)) * 0.8;

        this.addChild(content);
    }

    private onCardTapped(card: WordPicMemoryCard) {
        const alreadyFlippedCards = this.cardList.filter(o => o.isFlipped);
        if (alreadyFlippedCards.filter(o => !o.isMatched).length >= 2) {
            return;
        }
        const alreadyFlippedCard = alreadyFlippedCards.find(o => !o.isMatched);
        // console.log("alreadyFlippedCard", alreadyFlippedCard, this.cardList.map(o => ({ l: o.label, f: o.isFlipped})));
        if (!alreadyFlippedCard) {
            if (alreadyFlippedCard != card) {
                card.flip(true);
            }
        } else {
            card.flip(true);

            const getCard = (withImage: boolean): WordPicMemoryCard | undefined => [card, alreadyFlippedCard].find(o => o.isImage);
            this.attempts.push({ image: getCard(true)?.label || "", text: getCard(false)?.label || "" });

            if (card.label == alreadyFlippedCard.label) {
                [card, alreadyFlippedCard].forEach(o => {
                    o.isMatched = true;
                    o.interactive = false;
                });
                // new DoLater(this, this.onSuccess, 0.8);
                if (this.cardList.some(o => o.isMatched == false)) {
                    // console.log("Yes, continue");

                } else {
                    // console.log("All done!");
                    new DoLater(this, () => {
                        this.controller.respond("true");
                    }, this.stimuli?.revealMs || 1500);
                }
            } else {
                const showTime = this.stimuli?.revealMs || 1500;
                new DoLater(this, () => {
                    card.flip(false);
                    alreadyFlippedCard.flip(false);
                 }, showTime);

                 const leewayFactor = 3; // TODO: setting + handle this on server?
                 const numWords = this.stimuli?.words.length || 0;
                 if (numWords > 0 && this.attempts.length > numWords * leewayFactor) {
                    this.controller.respond("false");
                 }
            }
        }
    }
}

export class WordPicMemoryCard extends ContainerBase {
    public front: ContainerBase;

    public isFlipped = true;
    public isMatched = false;

    private static font_wordpic_memory: TextStyleOptions = { fontFamily: "OswaldRegular", fill: "black", fontSize: "36px" }

    constructor(stimuliWord: IWord, public isImage: boolean, 
        private onTap: (caller: WordPicMemoryCard) => void, private clicked: (caller: WordPicMemoryCard) => void, 
        tileSize = 100)
    {
        super();

        const background = new Sprite9("buttonFrame03.png", new Point(tileSize, tileSize), new Rectangle(14,14, 1,1));
        background.position.x = -tileSize * 0.5;
        background.position.y = -tileSize * 0.5;
        this.addChild(background);

        this.front = new ContainerBase();
        this.front.position.x = -tileSize * 0.5;
        this.front.position.y = -tileSize * 0.5;
        this.addChild(this.front);

        if (isImage) {
            const image = new SimpleBitmap(stimuliWord.image!);
            image.scale.x = image.scale.y = (tileSize - 20) / Math.max(image.width, image.height);
            image.position.x = tileSize * 0.5 - image.width * 0.5;
            image.position.y = tileSize * 0.5 - image.height * 0.5;
            this.front.addChild(image);
        } else {
            const text = new ThemeText(stimuliWord.text, WordPicMemoryCard.font_wordpic_memory);
            text.scale = text.scale.y = Math.min(0.7, (tileSize - 10) / Math.max(text.width, text.height));
            text.position.x = tileSize * 0.5 - text.width * 0.7;
            text.position.y = tileSize * 0.5 - text.height * 0.8;
            this.front.addChild(text);
        }

        const clickableComponent = new ClickableBehavior(this, this);
        clickableComponent.clicked.add(() => this.onClick());
        //this.components.addComponent(clickableComponent);
    }

    onClick() {
        if (this.onTap != null) {
            if (!this.isFlipped) {
                this.onTap(this);
            }
        }
        if (this.clicked) this.clicked(this);
    }

    flip(reveal: boolean, immediate: boolean = false) {
        if (reveal == this.isFlipped) return;
        this.isFlipped = reveal;
        // this.interactive = !reveal;

        if (immediate) {
            this.front.alpha = reveal ? 1 : 0;
        } else {
            const duration = 5 * 0.2;

            Tweener.addTween(this.scale, { delay: duration * 0.0, time: duration * 0.5, x: 0 });
            Tweener.addTween(this.scale, { delay: duration * 0.5, time: duration * 0.5, x: 1, transition: "linear" });
            Tweener.addTween(this.front, { delay: duration * 0.5, time: 0.01, alpha: reveal ? 1 : 0 });
        }
    }

    dispose() {
        super.dispose();
        //this.removeEventListener(MouseEvent.CLICK, this.onClick);
        // DoLater.clearCallsToFunction(this, this.flipUp);
        // DoLater.clearCallsToFunction(this, this.flipDown);
    }
}
