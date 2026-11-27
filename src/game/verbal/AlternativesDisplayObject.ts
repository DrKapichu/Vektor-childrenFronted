import { Point, Rectangle, TextStyle } from "pixi.js";
import { ClickableBehavior } from "../../lib/graphics/behaviors/ClickableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { VList } from "../../lib/graphics/ui/VList";
import { ServiceProvider } from "../../logiclib/serviceProvider";
import { IWord } from "./ProblemWordPicMemory";
import { SoundButton } from "../../lib/graphics/ui/SoundButton";
import { StimuliWord } from "./StimuliWord";
import { WordStimuliType } from "./SR";


export class AlternativesDisplayObject extends ContainerBase {
    private contentContainer = new VList(5, "CENTER");
    private border: Point = new Point(30, 30);
    private backgroundImage?: Sprite9;
    public backgroundSize?: Point;

    constructor(private stimuliWord: IWord, private imageLoD: number, backgroundImage: string = "buttonFrame03.png", private isStimuli = false) {
        super();
        this.addBackground(backgroundImage);
        this.addChild(this.contentContainer);
        this.contentContainer.position.x = this.border.x * 0.5;
        this.contentContainer.position.y = this.border.y * 0.5;
        this.label = stimuliWord.text;
    }

    private addBackground(backgroundImage: string) {
        this.backgroundImage = new Sprite9(backgroundImage, new Point(1, 1), new Rectangle(14, 14, 1, 1));
        this.addChild(this.backgroundImage);
    }

    private static font_problemAlternativesCandidate = new TextStyle({ fontFamily: "OswaldBold", fill: "black", fontSize: "46px" });
    private static font_problemAlternativesStimuli = new TextStyle({ fontFamily: "OswaldBold", fill: "white", fontSize: "46px" });

    private soundButton?: SoundButton;
    public addContent(contentType: WordStimuliType) {
        // console.log(this.stimuliWord.text, contentType);
        if (this.stimuliWord == null)
            throw new Error("No word specified");

        let content: ContainerBase | null = new ContainerBase();
        if (contentType == "IMG") {
            const imgPath = this.stimuliWord.image; //.imageLodPath(this.imageLoD);
            if (!imgPath) throw new Error(`No image for ${this.stimuliWord.text}`);
            const img = new SimpleBitmap(imgPath);
            img.width = 80;
            img.height = 80;
            content.addChild(img);
            // const graphicsComponent = new GraphicsBehaviour(content, PIXI.Texture.fromFrame(this.stimuliWord.imageLodPath(this.imageLoD)));
        } else if (contentType == "WORD") {
            // #word_" + this.stimuliWord.word
            const label = new SimpleText(this.stimuliWord.text, this.isStimuli ? AlternativesDisplayObject.font_problemAlternativesStimuli : AlternativesDisplayObject.font_problemAlternativesCandidate);
            content.addChild(label);

        } else if (contentType == "SND") {
            this.soundButton = new SoundButton("bubbleButton01.png"); //SimpleBitmap("bubbleButton01.png");
            this.soundButton.getSoundFile = () => this.getSoundFile();
            content.addChild(this.soundButton);
            // const soundDefinition = { backgroundBitmap: "", icon: PIXI.Sprite.fromFrame("bubbleButton01.png"), text: "", fixedHeight: null, fixedWidth: null};
            // const graphicsComponent = GraphicsBehavior.CreateNewGraphicsBehaviour(content, soundDefinition);
            // const clickComponent = new ClickableBehavior(this, speak); //graphicsComponent.sprite);
            // clickComponent.clicked.add(() => this.playSound());
        }
        if (content != null)
            this.contentContainer.addChild(content);

        const contentBounds = this.contentContainer.getLocalBounds();

        this.backgroundSize = new Point(contentBounds.width + this.border.x, contentBounds.height + this.border.y);
    }

    private getSoundFile() {
        return StimuliWord.getSoundPath(this.stimuliWord);
        // const snd = this.stimuliWord.sound || (this.stimuliWord.text ? `reading_words_${this.stimuliWord.text}` : null);
        // if (!snd) return null;
        // return snd.replace("å", "aa").replace("ä", "ae").replace("ö", "oe");
    }
    
    public playSound() {
        if (this.soundButton) {
            this.soundButton.play();
        } else {
            const snd = this.getSoundFile();
            if (snd) ServiceProvider.instance.audio.play(snd, { category: "voice" });
        }
    }

    public updateBackground() {
        if (this.backgroundImage != null && this.backgroundSize != null) {
            this.backgroundImage.setFrameSize(this.backgroundSize); // setSize(this.backgroundSize.x, this.backgroundSize.y)

            const bgBounds = this.backgroundImage.getLocalBounds();
            const bounds = this.contentContainer.getLocalBounds();
            const newPos = new Point(bgBounds.x + (bgBounds.width - bounds.width) * 0.5, bgBounds.y + (bgBounds.height - bounds.height) * 0.5);
            this.contentContainer.position = newPos;
        }
    }
}
