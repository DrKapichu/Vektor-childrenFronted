import { Point } from "pixi.js";
import { App } from "../../App";
import { DoLater } from "../../lib/DoLater";
import { DragDropManager } from "../../lib/graphics/behaviors/DragDropManager";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SignalX0 } from "../../logiclib/signals";
import { CloudEffect } from "../../ui/effects/ParticleExplosion";
import { Trigonometry } from "../../utilsPixi";
import { StarAnimation } from "../../vektor/StarAnimation";
import { CrosswordCell } from "./CrosswordCell";
import { CrosswordsGrid } from "./CrosswordsGrid";
import { CrosswordWord } from "./ProblemCrossword";
import { CrosswordsAlternative } from "./CrosswordsAlternative";


export class CrosswordsDragDropManager extends DragDropManager {
    public correct: SignalX0;
    public error: SignalX0;
    public crosswordsGrid?: CrosswordsGrid;

    constructor(parent: ContainerBase, base: ContainerBase, limitLetters: boolean) {
        super(parent);

        this.correct = new SignalX0();
        this.error = new SignalX0();

        this.replaceAlternatives = true;
        this.lockOnDrop = false; // What? was = limitLetters;
        this.hoverEffect = "GHOST";

        this.filled.add(() => {
            // let correct = true;
            if (this.crosswordsGrid == null) return;
            const allCorrect = this.crosswordsGrid.solutionCells.some(o => {
                return (<CrosswordsAlternative>o.dropAreaComponent?.content[0].parent).alternativeString != o.stimuliWord;
            });
            // for (let i = 0; i < this.crosswordsGrid.solutionCells.length; i++) {
            //     if ((<CrosswordsAlternative>this.crosswordsGrid.solutionCells[i].dropAreaComponent.content[0].parent).alternativeString != this.crosswordsGrid.solutionCells[i].stimuliWord){
            //         correct = false;
            //         break;
            //     }
            // }
            // console.log("AllCorrect?", allCorrect);
            if (allCorrect) {
                this.correct.dispatch();
            } else if (!limitLetters) {
                this.error.dispatch();
            }
        });

        this.contentUpdated.add(args => {
            // console.log("Content updated", args, limitLetters);
            if (limitLetters) {
                const cell = <CrosswordCell>args.dropArea.parent;
                const completeWords: CrosswordWord[] = [];
                for (let i = 0; i < cell.words.length; i++) {
                    const isWordComplete = cell.words[i].cells.some(o => o.dropAreaComponent?.content.length == 0) == false;
                    // let isWordComplete = true;
                    // for (let u = 0; u < cell.words[i].cells.length; u++) {
                    //     if (cell.words[i].cells[u].dropAreaComponent.content.length == 0){
                    //         isWordComplete = false;
                    //         break;
                    //     }
                    // }
                    if (isWordComplete) {
                        // console.log(cell.words[i]);
                        completeWords.push(cell.words[i]);
                    }
                }
                for (let i = 0; i < completeWords.length; i++) {
                    const delayedFunc = (() => {
                        const originPoint = Trigonometry.localToGlobal(completeWords[i].cells[0], new Point(completeWords[i].cells[0].position.x - completeWords[i].cells[1].position.x, completeWords[i].cells[0].position.y - completeWords[i].cells[1].position.y));
                        return () => {
                            const renderScale = App.instance.rendererManager.stageScale;
                            StarAnimation.origin.x = originPoint.x / renderScale;
                            StarAnimation.origin.y = originPoint.y / renderScale;
                            const starGoalPosition = new Point(App.instance.rendererManager.stageWidth * 0.5, App.instance.rendererManager.stageHeight * 0.0);
                            new StarAnimation(starGoalPosition);
                            // TestStatistics.instance.addStar();
                        };
                    })();
                    new DoLater(this, delayedFunc, i * 0.2);
                }
            }
        });

        this.failedToDropDraggable.add(args => {
            const draggable = args;
            if (!draggable.isReplaced) {
                draggable.resetPosition();
                draggable.parent.scale = new Point(1, 1);
            } else {
                if (true) {
                    draggable.resetPosition();
                    draggable.parent.scale = new Point(1, 1);
                } else {
                    // what, why would we make it disappear?!
                    const cloud = new CloudEffect();
                    base.addChild(cloud);
                    cloud.position = Trigonometry.globalToLocal(this.parent, Trigonometry.localToGlobal(draggable.parent));
                    if (draggable.parent?.parent) draggable.parent!.parent!.removeChild(draggable.parent);
                }
            }
        });
    }
}
