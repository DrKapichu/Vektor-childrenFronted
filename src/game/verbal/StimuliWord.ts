import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { IWord } from "./ProblemWordPicMemory";


export class StimuliWord {
    word: string;
    // difficultyLevel: number;
    soundPath: string;
    imagePath: string;
    // hasSound: boolean = false;
    // hasImage: boolean = false;

    constructor(word?: string | IWord, soundPath?: string, imagePath?: string) {
        if (word === void 0) { word = ""; }
        // if (difficultyLevel === void 0) { difficultyLevel = -1; }
        if (soundPath === void 0) { soundPath = ""; }
        if (imagePath === void 0) { imagePath = ""; }
        if (typeof word === "string") {
            this.word = word;
            this.soundPath = soundPath;
            this.imagePath = imagePath;
        } else {
            this.word = word.text;
            this.soundPath = word.sound || "";
            this.imagePath = word.image || "";
            // this.difficultyLevel = 0;
        }
        // this.difficultyLevel = difficultyLevel;

        if (!this.imagePath) { // TODO: while testing
            const word = this.word.replace("å", "aa").replace("ö", "oe").replace("ä", "ae");
            this.imagePath = `wordpic_${word}.png`;
            // return null;
        }
    }

    getImage(lod?: number) {
        if (lod === void 0) { lod = 0; }
        const p = this.imageLodPath(lod);
        if (p == null) return null;
        return new SimpleBitmap(p);
    }

    get hasImage() {
        return true; // 
    }
    imageLodPath(lod?: number) {
        if (lod === void 0) { lod = 0; }
        //lod = 0; // TODO: while testing
        let prefix = "wordpic/";
        switch (lod) {
            case 1:
                prefix += "medium/";
                break;
            case 2:
                prefix += "small/";
                break;
            default:
                prefix += "large/";
                break;
        }
        return prefix + this.imagePath;
    }

    get hasSound() {
        return false; 
    }
    getSound() {
        //Todo: preLoad from soundPath;
        return StimuliWord.getSoundPath({ text: this.word, sound: this.soundPath });
    }
    static getSoundPath(word: IWord) {
        let snd = word.sound || (word.text ? `reading_words_${word.text}` : null);
        if (!snd) return null;

        if (snd.length == 1) {
            snd = `reading_letters_${snd}`; // : `reading_words_${snd}`;
        }
        if (snd.indexOf("_") < 0) {
             snd = `reading_words_${snd}`;
        }

        const root = ""; //"https://codeberg.org/ella_grub/Vektor_Project/src/branch/main/media/word_sounds/sv-SE/";
        // `${this.stimuliDefinition.correctAlternative.text.length == 1 ? "reading_letters_" : "reading_words_"}${this.stimuliDefinition.correctAlternative.text}`;
        snd = snd.replace("å", "aa").replace("ä", "ae").replace("ö", "oe");

        // return snd;
        if (snd.indexOf(".mp3") < 0)
            snd = `${snd}.mp3`;
        return `${root}${snd}`;
    }
}
