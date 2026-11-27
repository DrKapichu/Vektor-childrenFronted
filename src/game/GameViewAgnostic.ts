import { Rectangle } from "pixi.js";
import { HtmlView } from "../lib/graphics/HtmlView";
import { SimpleText } from "../lib/graphics/ui/SimpleText";
import { AgnosticGameController, GameSignalsAgnostic } from "../logiclib/controllers/agnosticGameController";
import { TextInput } from "../ui/TextInput";
import { GameViewWithController } from "./GameViewWithController";
import { ProblemAlternatives } from "./verbal/ProblemAlternatives";
import { ProblemBuildWords } from "./verbal/ProblemBuildWords";
import { ProblemReadingCollect } from "./verbal/ProblemReadingCollect";
import { ProblemCrossword } from "./crossword/ProblemCrossword";
import { ContainerBase } from "../lib/graphics/ContainerBase";
import { IWord, ProblemWordPicMemory } from "./verbal/ProblemWordPicMemory";
import { ProblemRotateShape } from "./ProblemRotateShape";
import { ProblemMissingSymboi } from "./ProblemMissingSymbol";
import { DoLater } from "../lib/DoLater";
import { ProblemVerbalBase } from "./verbal/ProblemStimuliResponseBase";

export class GameViewAgnostic extends GameViewWithController {
    private textInput?: TextInput;
    private problemText?: SimpleText;
    // private htmlView?: { wrapper: HTMLElement, content: HTMLElement }; 
    private htmlView?: HtmlView;
    private problem?: ContainerBase;

    protected controllerHookup() {
        this.controllerHookupMain();

        const typedController = this.controller as AgnosticGameController;

        if (!this.problemText) {
            this.problemText = new SimpleText("", { fontSize: 36, fill: "white" });
            this.problemText.scale = 2;
            this.problemText.position = { x: 100, y: 100 };
            this.addChild(this.problemText);
        }

        const signals = typedController.signals;
        
        signals.levelUpdate.add(args => {
            this.levelIndicator.visible = true;
            this.levelIndicator.setLevel(args.current);
        });

        signals.addItems.add(args => {
            if (this.problem) {
                this.problem.dispose();
            }
            // console.log("Agnostic addItems", args);

            // this.addTextInput(typedController);
            if (this.textInput) {
                this.textInput.value = "";
                this.textInput.visible = false;
            }

            if (args.stimuli.type == "Alternatives" || args.stimuli.type == "ProblemAlternatives") {
                this.problem = new ProblemAlternatives(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "READING_COLLECT") { //COLLECT
                this.problem = new ProblemReadingCollect(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "ROTATE" || args.stimuli.type == "ROTATION") {
                this.problem = new ProblemRotateShape(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "WORDPIC") {
                this.problem = new ProblemWordPicMemory(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "WORD" || args.stimuli.type == "READING_BUILDWORDS") {
                this.problem = new ProblemBuildWords(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "Crossword") {
                this.problem = new ProblemCrossword(typedController);
                this.addChild(this.problem);
            } else if (args.stimuli.type == "MISSING_SYMBOL") {
                this.problem = new ProblemMissingSymboi(typedController);
                this.addChild(this.problem);
            // } else if (args.stimuli.type == "QnA") {
            //     this.problem = new ProblemQnA(typedController);
            //     this.addChild(this.problem);
            } else {
                if (this.textInput) this.textInput.visible = true;
            }

            if (args.stimuli.html) {
                if (!this.htmlView) {
                    this.htmlView = new HtmlView({ rect: new Rectangle(250, 40, 600, 400), track: this });
                }
                this.htmlView.setHTMLUnsafe(args.stimuli.html);
                //console.log("args.stimuli.html",args.stimuli.html);
            }

            if (this.problemText) {
                if (args.stimuli.problemString) {
                    const lines = (<string>args.stimuli.problemString || "").split("\n");
                    // const maxLength = Math.max.apply(null, lines.map(o => o.length));
                    this.problemText.scale = 1;
                    this.problemText.text = args.stimuli.problemString; // || JSON.stringify(args.stimuli);
                }
            }
        });

        // if (ServiceProvider.instance.apiWrapper instanceof ApiWrapperFake) {
        //     const s = <GameSignalsAgnostic>typedController.signals;
        //     s._addItems.dispatch()
        // }

        signals.responseAnalyzed.add(async arg => {
            if (this.problem instanceof ProblemVerbalBase) {
                if (arg.correct == true) await this.problem.onCorrect();
                else await this.problem.onError();
            }
            if (arg.finished) {
                await DoLater.delay(300);
                this.problem?.dispose();
                this.problem = undefined;
                await DoLater.delay(1000);
                this.controller.start();
            } else {
                if (arg.hint) {
                    if (this.htmlView) {
                        this.htmlView.setHTMLUnsafe(`${this.htmlView.contentHtml}\n<br/>>> ${this.textInput?.value}<br/>\n${arg.hint}`)
                    }
                } else if (arg.solution) {

                }
            }
        });
    }

    private addTextInput(typedController: AgnosticGameController) {
        if (this.textInput) return;
        this.textInput = new TextInput({ width: 100, position: { x: 250, y: 400 }, track: this });
        this.textInput.signals.add(arg => { 
            //console.log("ARG", arg)
            if (arg == "Enter") {
                typedController.respond(this.textInput?.value || "");
            }
        });
        //this.addChild(this.textInput);
    }

    protected async startTest() {
        // console.log("QnA startTest");
        await super.startTest();
        await this.controller.start();
    }
}
