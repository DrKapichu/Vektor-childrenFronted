import { Point, Rectangle } from "pixi.js";
import { IDropAreaBehavior } from "../../lib/graphics/behaviors/DropAreaBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { ProblemStimuliResponseBase } from "../verbal/ProblemStimuliResponseBase";
import { StimuliWord } from "../verbal/StimuliWord";
import { IDraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { GraphicsBehavior } from "../verbal/GraphicsBehavior";
import { VList } from "../../lib/graphics/ui/VList";
import { ErrorEffect } from "../ErrorEffect";
import { CrosswordsGrid } from "./CrosswordsGrid";
import { CrosswordDefinition } from "./CrosswordDefinition";
import { CrosswordCell } from "./CrosswordCell";
import { CrosswordsDragDropManager } from "./CrosswordsDragDropManager";
import { CrosswordsAlternative } from "./CrosswordsAlternative";
import { SelectableGraphicsBehavior } from "./SelectableGraphicsBehavior";
import { AgnosticGameController, GameSignalsPublicAgnostic } from "../../logiclib/controllers/agnosticGameController";
import { ArrayUtils } from "../../logiclib/utils";
import { AssetLoader } from "../../lib/AssetLoader";
import { App } from "../../App";
import { TouchAnimation } from "../../ui/TouchAnimation";
import { BitmapButton } from "../../lib/graphics/ui/BitmapButton";

export class CrosswordWord {
    public cells: CrosswordCell[] = [];

    constructor(public word: StimuliWord, public startX: number, public startY: number,  public isHorizontal: boolean, public imagePath: string) {
        if (this.imagePath == "auto") {
            const p = word.imageLodPath(2);
            // if (!p) throw new Error("no path");
            this.imagePath = p || "N/A";
        }
    }
}

export interface ICrosswordProblemDefinition {
    problemId: number;
}
export interface IStimuli {
    onlyAllowCorrectDrops: boolean;
	onlyRelevantAlternatives: boolean;
    item: ICrosswordProblemDefinition;
}

export class ProblemCrossword extends ContainerBase { // extends ProblemStimuliResponseBase {
    private _crosswordDefinition?: CrosswordDefinition;

    private _dragdropManager?: CrosswordsDragDropManager;
    private _crosswordGrid?: CrosswordsGrid;

    private _alternativeGap: number = 4;
    private _solutionAlternativesGap: number = 32;

    private _gridSize: number = 48; //72;

    protected problemRect = new Rectangle(100, 20, 600, 500); //0, 0, 100, 100);

    private _crosswordScale: number = 1; //0.7;
    private stimuli: IStimuli;

    constructor(private controller: AgnosticGameController) {
        super();
        this.controllerHookup(controller.signals);
        this.stimuli = {
            onlyAllowCorrectDrops: false,
            onlyRelevantAlternatives: false,
            item: { problemId: 1 }
        };
    }

    public dispose() {
        this.controller.signals.addItems.removeByTarget(this);
        this.controller.signals.enable.removeByTarget(this);
        //this.controller.resetSignals();
        super.dispose();
    }

    protected controllerHookup(signals: GameSignalsPublicAgnostic) {
        signals.addItems.add(async args => {
            await this.prepare(args.stimuli);
            this.addContent();

            this.showDemoAnimation();
        }, this);
        signals.enable.add(arg => { this.enabled = arg.value; return; }, this);
        // signals.phaseChange.add(arg => { this.enabled = arg.phase === Phase.response; });
    }

    private set enabled(value: boolean) {
        // this._crosswordGrid.
        console.log("enable crossword?", value);
    }

    private async prepare(definition: IStimuli) {
        this.stimuli = definition;
        const def = new CrosswordDefinition(definition.item)

        this._crosswordDefinition = def;

        const imageNames = def.words
            .filter(o => o.imagePath && o.imagePath[0] != "#")
            .map(o => o.word.imageLodPath(2));

        await AssetLoader.preload(ArrayUtils.distinct(imageNames));
    }

    private doneButton?: BitmapButton;
    addContent() {
        const crosswordContainer = new VList(this._solutionAlternativesGap, "CENTER");
        crosswordContainer.scale = this._crosswordScale;
        this.addChild(crosswordContainer);

        const keyboardContainer = new ContainerBase();
        keyboardContainer.label = "keyboard";
        keyboardContainer.scale = this._crosswordScale;
        this.addChild(keyboardContainer);

        this.doneButton = ProblemStimuliResponseBase.createDoneButton(this.problemRect, () => {
            this.sendResponse();
        });
        this.doneButton.enabled = false;
        this.addChild(this.doneButton);

        this.setupDragDropManager();
        this.addCrossword(crosswordContainer);
        const alternativesContainer = this.createAnswerAlternativesContainer();
        {
            const b = alternativesContainer.getLocalBounds();
            alternativesContainer.position = new Point(
                (App.instance.rendererManager.stageWidth - b.width) / 2,
                App.instance.rendererManager.stageHeight - b.height);
            keyboardContainer.addChild(alternativesContainer);
        }

        const keyboardHeight = keyboardContainer.getLocalBounds().height;

        this.doneButton.position = { x: keyboardContainer.getLocalBounds().right + 10, y: keyboardContainer.getLocalBounds().top };

        const targetBounds = this.problemRect.clone();
        targetBounds.height -= keyboardHeight;
        ProblemStimuliResponseBase.centerItem(crosswordContainer, this.problemRect);
        crosswordContainer.position.y -= keyboardHeight * 0.5;
    }

    private setupDragDropManager() {
        this._dragdropManager = new CrosswordsDragDropManager(this, this, this.stimuli.onlyRelevantAlternatives);
        if (!this.doneButton) {
            // this._dragdropManager.contentUpdated.add(args => console.log("asd", args.manager.dropAreas.map(o => o.content.length)))
            this._dragdropManager.correct.add(() => this.sendResponse());
        } else {
            this._dragdropManager.filled.add(() => { if (this.doneButton) this.doneButton.enabled = true; });
            this._dragdropManager.notFilled.add(() => { if (this.doneButton) this.doneButton.enabled = false; });
        }
        // if (this.stimuli.onlyAllowCorrectDrops) {
        //     this._dragdropManager.error.add(() => this.onIncorrectInput());
        // }
    }

    private addCrossword(container: ContainerBase) {
        if (this._crosswordDefinition == null || this._dragdropManager == null)
            throw new Error(`Missing objects ${this._crosswordDefinition} ${this._dragdropManager}`);

        this._crosswordGrid = new CrosswordsGrid(this._crosswordDefinition, new Point(this._gridSize, this._gridSize), this._alternativeGap);
        this._dragdropManager.crosswordsGrid = this._crosswordGrid;

        const onlyAllowCorrectDrops = this.stimuli.onlyAllowCorrectDrops;

        this._crosswordGrid.solutionCells.forEach(cell => {
            const component = cell.dropAreaComponent;
            if (component == null) {
                console.error("missing component");
                return;
            }
            if (this.stimuli.onlyRelevantAlternatives) {
                if (component?.contentValidation != null) {
                    // console.warn("component?.contentValidation", component, component?.contentValidation)
                    return;
                }
                component.contentValidation = (caller: IDropAreaBehavior, object: IDraggableBehavior) => {
                    const alt = object.parent as CrosswordsAlternative;
                    if (!alt) {
                        return false;
                    }
                    const correctLetter = alt.alternativeString.localeCompare(cell.stimuliWord, undefined, { sensitivity: 'accent' }) == 0;
                    const canBePlaced = (!onlyAllowCorrectDrops || correctLetter) && caller.content.length == 0;
                    // console.log("can be placed", canBePlaced, alt, cell.stimuliWord, caller.content.length);
                    if (!canBePlaced) {
                        const gfxBh = alt.components.getComponentsOfTypeName("GraphicsBehavior")[0];
                        if (gfxBh)
                            new ErrorEffect((<GraphicsBehavior>gfxBh).sprite);
                        // this.onIncorrectInput();
                    }
                    return canBePlaced;
                };
            }
            this._dragdropManager!.addDropArea(component);
        });
        this._crosswordGrid.scale = 1; //100;
        container.addChild(this._crosswordGrid); 
    }

    private createAnswerAlternativesContainer() {
        if (this._crosswordGrid == null) throw new Error("No grid");
        if (this._crosswordDefinition == null) throw new Error("No def");
        
        const letters = this._crosswordDefinition.letters.concat([]);
        const letterCount: {[key: string]: number} = {};

        for (let i = 0; i < letters.length; i++) {
            letterCount[letters[i]] = 0; // this.limitLetters ? -1 : 0;
        }

        if (this.stimuli.onlyRelevantAlternatives) {
            this._crosswordGrid.solutionCells.forEach(cell => {
                letterCount[cell.stimuliWord.toLocaleUpperCase()]++;
            });
        }
        // console.log(this.stimuli.onlyRelevantAlternatives, letterCount);

        const alternativesContainer = new ContainerBase();
        alternativesContainer.label = "alternatives";
        const alternatives = letters; //WordList.getFullLetterList();

        let columns = 15;

        for (let x = 0; x < alternatives.length; x++) {
            const coordinate = new Point(x % columns, Math.floor(x / columns));
            const position = new Point(
                coordinate.x * (this._gridSize + this._alternativeGap),
                coordinate.y * (this._gridSize + this._alternativeGap));

            const currentLetter = alternatives[x];

            // if (x > alternatives.length - columns)
            //     position.x += ((columns - (alternatives.length % columns)) / 2) * (this._gridSize + this._alternativeGap);

            //Todo: break out cell background
            const bgComponent = new ContainerBase();
            bgComponent.label = `letter bg ${currentLetter}`;
            const bgGraphics = SelectableGraphicsBehavior.CreateNewGraphicsBehavior(bgComponent,
                {fixedWidth: this._gridSize, fixedHeight: this._gridSize, text: currentLetter});
            bgGraphics.sprite.alpha = 0.5;
            bgGraphics.sprite.pivot = new Point(bgGraphics.sprite.width * 0.5, bgGraphics.sprite.height * 0.5);
            //bgComponent.components.addComponent(bgGraphics);
            bgComponent.position = position;
            alternativesContainer.addChild(bgComponent);

            const cnt = letterCount[currentLetter];
            if (cnt > 0 || this.stimuli.onlyRelevantAlternatives == false) { //this.limitLetters == false || cnt > 0 || cnt == -1) {
                this.addAlternative(currentLetter, alternativesContainer, new Point(position.x, position.y), this.stimuli.onlyRelevantAlternatives ? cnt : -1);
            }
        }

        return alternativesContainer;
    }

    private addAlternative(letter: string, parent: ContainerBase, position: Point, letterCount: number) {
        if (letterCount == 0) return;
        const draggableLetter = new CrosswordsAlternative(letter, new Point(this._gridSize, this._gridSize));

        draggableLetter.position = position.clone();
        parent.addChild(draggableLetter);
        const component = draggableLetter.draggableComponent;
        component.originPosition = position.clone();
        // component.dragStarted.add(args => { 
        //     // args.draggable.parent.scale = new Point(this._crosswordScale, this._crosswordScale);
        // });
        // component.dragEnded.add(args => {
        //     if (this._dragdropManager) {
        //         const filled = this._dragdropManager.dropAreas.every(o => o.content.length > 0);
        //         if (this.doneButton) this.doneButton.enabled = filled;
        //     }
        //     // args.draggable.resetPosition();
        // });
        component.replaceFn = () => this.addAlternative(letter, parent, position, letterCount - 1);

        if (this._dragdropManager == null) throw new Error("no ddm");
        this._dragdropManager.addDraggable(component);
    }

    private sendResponse() {
        if (!this._dragdropManager) return;
        const matches = this._dragdropManager.dropAreas.map(o => ({ expected: o.id, actual: o.content[0]?.id, tile: o.content[0] }))
            .map(o => ({...o, correct: o.expected?.toLowerCase() == o.actual?.toLowerCase()}));
            // .map(o => ({ ...o, actual: o.tile?.parent.label }));
        const isCorrect = matches.every(o => o.correct);
        if (isCorrect) { // don't finish trial (note: this logic should really be handled on server instead)
            this.controller.respond(isCorrect ? "true" : "false");
        } else {
            for (const incorrect of matches.filter(o => !o.correct && o.tile)) {
                incorrect.tile.resetPosition(); // TODO: some are popped / removed?!
            }
        }
    }

    // onErrorResponse(): number {
    //     if (this._crosswordGrid == null) return 0; //throw new Error("no grid");
    //     if (!this.stimuli.onlyRelevantAlternatives) {
    //         for (let i = 0; i < this._crosswordGrid.solutionCells.length; i++) {
    //             const cell = this._crosswordGrid.solutionCells[i];
    //             if (cell?.dropAreaComponent != null && (<CrosswordsAlternative>cell.dropAreaComponent.content[0].parent).alternativeString != cell.stimuliWord) {
    //                 cell.dropAreaComponent.popContent();
    //             }
    //         }
    //     }
    //     return 0.5;
    // }

    private demoAnimation?: TouchAnimation;
    private showDemoAnimation() {
        if (this.demoAnimation) return;
        if (!this._dragdropManager) return;
        if (!this._crosswordGrid) return;
        
        const draggablesWithTarget = this._dragdropManager.draggables
            .map(o => ({ target: (o as any).target as CrosswordsAlternative, draggable: o, originPosition: (o as any).originPosition as Point}) )
            .filter(o => o.target != null)
            .map(o => ({...o, letter: o.target.label, atOrigin: o.originPosition?.x == o.target?.position.x && o.originPosition?.y == o.target?.position.y }));
        const atOrigin = draggablesWithTarget.filter(o => o.atOrigin);

        // TODO: how to check if a cell is occupied?!
        const options = this._crosswordGrid.solutionCells.map(cell => {
            return { letter: cell.stimuliWord, cell: cell, foundDraggable: atOrigin.find(o => o.letter.toLowerCase() == cell.stimuliWord.toLowerCase())?.target };
        });

        const chosen = options[0];

        if (!chosen) return;

        this.demoAnimation = new TouchAnimation();
        
        this.addChild(this.demoAnimation);

        const target = chosen.foundDraggable!.graphicsComponent.sprite;
        const targetDrop = chosen.cell;
        this.demoAnimation
            .addSetPositionCommand(500, 400)
            .addWaitCommand(0.1)
            .addMoveToTargetCommand(target)
            .addWaitCommand(0.3)
            .addStartDrag(target)
            .addWaitCommand(0.3)
            .addMoveToTargetCommand(targetDrop)
            .addWaitCommand(0.3)
            .addStopDrag()
            // .completed.add(() => this.hintAnimation = null)
            .start();
    }
}
