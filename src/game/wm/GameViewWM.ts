import { Rectangle } from "pixi.js";
import { GameSignalsPublicWM, WMController } from "../../logiclib/controllers/wmController";
import { GameViewWithController } from "../GameViewWithController";
import { WMNumbersProblem } from "./WMNumbersProblem";
import { WMCircleProblem, WMGridProblem, WMProblem, WMRotateProblem } from "./WMProblem";
import { WMCrushProblem } from "./WMCrushProblem";
import { AssetLoader } from "../../lib/AssetLoader";
import { RectangleUtils } from "../../utilsPixi";
import { App } from "../../App";

export class GameViewWM extends GameViewWithController {
    protected controllerHookup() {
        this.controllerHookupMain({ responseAnalyzed: true });
        this.controller.signals.responseAnalyzed.add(arg => {
                if (!this.progVisualizer) return;
                if (!arg.finished) return;
                this.progVisualizer.postResponse(arg.correct, arg.finished);
            });

        super.configureInterstimuli();

        this.levelIndicator.visible = true;

        const signals = this.controller.signals as GameSignalsPublicWM;

        const rect = this.progVisualizer?.problemRect || new Rectangle(0, 0, 500, 500);
        // console.log("RER", App.instance.rendererManager, SceneRoot.instance.width, SceneRoot.instance.height, rect, this.progVisualizer?.problemRect);
        const offRect = RectangleUtils.center(rect, { x: App.instance.rendererManager.stageWidth, y: App.instance.rendererManager.stageHeight });
        signals.addItems.add(async arg => {
            // console.log("WMView add", this.phaseData.type, this.phaseData.stimuliType);
            const prob = this.createWmProblem(this.phaseData.stimuliType, this.controller as WMController, rect);
            await AssetLoader.preload(prob.assetsToLoad);

            prob.postConstruct();
            this.addChild(prob);
            // console.log("qee", offRect, RectangleUtils.getPoint(offRect), this.position)
            prob.position = RectangleUtils.getPoint(offRect);
            await prob.createItemsPublic(arg);
         });
    }

    protected async startTest() {
        await super.startTest();
        await this.controller.start();
    }

    private createWmProblem(stimType: string | undefined, controller: WMController, rect: Rectangle): WMProblem {
        switch (stimType) {
            case "WM_CIRCLE":
                return new WMCircleProblem(controller, rect);
            case "WM_ROTATE":
                return new WMRotateProblem(controller, rect);
            case "WM_NUMBERS":
                return new WMNumbersProblem(controller, rect);
            case "WM_CRUSH":
                return new WMCrushProblem(controller, rect);
            case "WM_GRID":
            default:
                return new WMGridProblem(controller, rect);
        }
    }
}
