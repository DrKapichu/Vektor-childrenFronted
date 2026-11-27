import { TextStyle, Rectangle, Sprite, Texture } from "pixi.js";
import { BehaviorBase } from "../../lib/graphics/behaviors/BehaviorBase";
import { BehaviorManager } from "../../lib/graphics/behaviors/BehaviorManager";
import { IBehaviorManager } from "../../lib/graphics/behaviors/IBehaviorManager";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ThemeText } from "../../ui/ThemeText";

// export class WordList {
//     //Todo: Do create clones when the word list is requested instead of passing around the originals.
//     public static getWordList(hasSound:Boolean=false, hasImage:Boolean=false, minLevel:Number=0, maxLevel:Number=999999999):Array<StimuliWord>{
//         var list:Array<StimuliWord>=[];
//         for (var i:number = 0; i < this.wordList.length; i++){
//             if(hasSound && this.wordList[i].hasSound==false){
//                 continue;
//             }
//             if(hasImage && this.wordList[i].hasImage==false){
//                 continue;
//             }
//             if(minLevel>0 && this.wordList[i].difficultyLevel<minLevel){
//                 continue;
//             }
//             if(this.wordList[i].difficultyLevel>maxLevel){
//                 continue;
//             }
//             list.push(this.wordList[i]);
//         }
//         return list;
//     }
//     public static replaceAccented(word:string):string{
//         word=word.split("å").join("aa");
//         word=word.split("ä").join("ae");
//         word=word.split("ö").join("oe");
//         word=word.split("Å").join("aa");
//         word=word.split("Ä").join("ae");
//         word=word.split("Ö").join("oe");
//         return word;
//     }
//     public static testList():Array<StimuliWord>{
//         var list:Array<StimuliWord>=[];
//         //Todo: Implement test
//         //for(var i = 0; i < this.wordList.length; i++){
//         //	for(var j = i + 1; j < this.wordList.length; j++){
//         //		if(this.wordList[i].word == this.wordList[j].word)
//         //		{
//         //			if(this.wordList[j].hasImage){
//         //				this.wordList[i].imagePath = this.wordList[j].imagePath;
//         //			}
//         //			if(this.wordList[j].hasSound){
//         //				this.wordList[i].soundPath = this.wordList[j].soundPath;
//         //			}
//         //			this.wordList[i].difficultyLevel = Math.max(this.wordList[j].difficultyLevel,this.wordList[i].difficultyLevel);
//         //			this.wordList.splice(j,1);
//         //			j--;
//         //		}
//         //	}
//         //	console.log( "new StimuliWord('" + this.wordList[i].word + "', " + this.wordList[i].difficultyLevel + ", '" + this.wordList[i].soundPath + "', '" +this.wordList[i].imagePath + "'),");
//         //}
//         /*for (var i:number = 0; i < this.wordList.length; i++){
//             if(this.wordList[i].hasImage==true){
//                 if(AssetManager.instance.doesAssetExist("assets/wordpic/wordpic_"+replaceAccented(this.wordList[i].word))==false)
//                     trace("test image:"+this.wordList[i].word +": does not exist");
// //					new SimpleBitmap("assets/wordpic/wordpic_"+replaceAccented(wordList[i].word));
//             }
//             if(this.wordList[i].hasSound==true){
//                 trace("test sound:"+this.wordList[i].word)
//                 PopCode.instance.playSound(replaceAccented(this.wordList[i].word));
//             }
//         }*/
//         return list;
//     }
//     public static getWord(word:string):StimuliWord{
//         for(var i = 0; i < this.wordList.length; i++){
//             if(this.wordList[i].word == word)
//                 return this.wordList[i];
//         }
//         return null;
//     }
//     public static getWords(word:string[]):Array<StimuliWord>{
//         var words:Array<StimuliWord> = [];
//         for(var i = 0; i < word.length; i++){
//             words.push(this.getWord(word[i]))
//         }
//         return words;
//     }
//     public static getLetter(letter:string):StimuliWord{
//         for(var i = 0; i < this.wordList.length; i++){
//             if(this.stimuliLetterList[i].word == letter)
//                 return this.stimuliLetterList[i];
//         }
//         return null;
//     }
//     public static getLetters(letters:string[]):Array<StimuliWord>{
//         var stimuliLetters:Array<StimuliWord> = [];
//         for(var i = 0; i < letters.length; i++){
//             stimuliLetters.push(this.getLetter(letters[i]))
//         }
//         return stimuliLetters;
//     }
//     public static getFullLetterList():Array<string>{
//         return this.letterList.slice(0);
//     }
// }

export class GraphicsBehavior extends BehaviorBase {

    static font_problemNumberButtons = new TextStyle({ fontFamily: "OswaldBold", fill: "black", fontSize: "46px" });
    public static CreateNewGraphicsBehaviour(parent: ContainerBase, param: any = null) {
        //Should be made static?
        const textRenderer = new ThemeText(); //TextRenderComponent();

        //normal state
        textRenderer.backgroundBitmap = "buttonFrame03.png";
        textRenderer.backgroundRect = new Rectangle(14, 14, 1, 1);
        textRenderer.outsideBuffer = 24;
        textRenderer.invisibleBuffer = 0;
        textRenderer.textColor = 0x000000;
        textRenderer.style = GraphicsBehavior.font_problemNumberButtons;
        textRenderer.fontOffsetY = -2; //-2;
        textRenderer.fixedHeight = 70;
        textRenderer.fixedWidth = 70;

        if (param != null && typeof param != "undefined") {
            for (let property in param) {
                (<any>textRenderer)[property] = param[property];
            }
        }

        const standardTexture = textRenderer.getRendered();
        return new GraphicsBehavior(parent, standardTexture);
    }

    public sprite: Sprite;

    constructor(parent: ContainerBase, private texture: Texture) {
        super(parent, true);
        this.sprite = new Sprite(this.texture);
        this.initialize();
    }

    onAdded(manager: IBehaviorManager) {
        super.onAdded(manager);
        (<BehaviorManager>manager).parent.addChild(this.sprite);
    }

    onRemoved(manager: IBehaviorManager) {
        super.onRemoved(manager);
        (<BehaviorManager>manager).parent.removeChild(this.sprite);
    }
}
