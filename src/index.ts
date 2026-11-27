import { Application, CanvasSource, ColorMatrixFilter, Graphics, GraphicsContext, Rectangle, Sprite, Texture, TextureSource } from 'pixi.js';
import { ServiceProvider, ServiceProviderConfig } from "./logiclib/serviceProvider";
import { App } from "./App";
import { ApiWrapperFake } from './logiclib/ApiWrapperFake';
import { Tests } from './tests';
import { PetCollectionDialog } from './vektor/map/PetCollectionDialog';
import { ThemeManager } from './ThemeManager';
import { Tweener } from './lib/Tweener';
import { FuncPlot } from './lib/graphics/FuncPlot';
import { VektorPostPhaseDialog } from './vektor/game/VektorPostPhaseDialog';
import { InterStimuliDialog } from './game/InterStimuliDialog';
import { VektorBattleProgVis } from './vektor/game/VektorBattleProgVis';
import { AssetLoader } from './lib/AssetLoader';
import { QuestionDisplay } from './game/numberline/QuestionDisplay';
import { FractionBox, FractionCircle, FractionPolygon, FractionVerticalBar } from './game/numberline/FractionVisualizer';
import { ErrorEffect } from './game/ErrorEffect';
import { StringUtils } from './logiclib/utils';
import { QNAHelpers } from "./game/qna/QNAHelpers";
import { GameIsland } from './vektor/map/GameIsland';
import { IIStimuli, IPhaseDefinition, IStimuli, PhaseDefinition } from './logiclib/nswagclient';
import { IBuildWordsStimuli } from './game/verbal/ProblemBuildWords';
import { IReadingCollectStimuli } from './game/verbal/ProblemReadingCollect';
import { IAlternativesStimuli } from './game/verbal/ProblemAlternatives';
import { StimuliWord } from './game/verbal/StimuliWord';
import { ICrosswordProblemDefinition } from './game/crossword/ProblemCrossword';
import { IWordPicMemoryStimuli } from './game/verbal/ProblemWordPicMemory';
import { IRotateShapeStimuli } from './game/ProblemRotateShape';
import { NumberComparisonRenderer } from './game/widgets/NumberComparisonRenderer';
import { NumberComparisonView } from './game/qna/views/NumberComparisonView';
import { RaceWinDialog } from './vektor/game/VektorProgVisRace';
import { TimeIsUpDialog } from './vektor/TimeIsUpDialog';
import { LoggingTools } from './logiclib/logging';

const spConfig: ServiceProviderConfig = {
    api: {
        baseUrl: ServiceProvider.getConfigParameterS(["baseUrl", "apiBaseUrl"]) || "", //localStorage.getItem("baseUrl") || import.meta.env.VITE_API_BASE_URL, 
        autoLoginUsername: ServiceProvider.getConfigParameterS(["autoLoginUsername", "u", "apiDefaultUser"]) || "" // localStorage.getItem("autoLoginUsername") || import.meta.env.VITE_API_DEFAULT_USER || ""//"testuser",
    }
};
if (spConfig.api.baseUrl == "/") spConfig.api.baseUrl = `${window.location.protocol}//${window.location.host}`;
// console.log("aaa", window.location.host, window.location.protocol, spConfig.api.baseUrl);
new ServiceProvider(spConfig);

const app = new App();

LoggingTools.init();

// top-level await seems to fail sometimes https://github.com/pixijs/pixijs/issues/10456
app.init().then(() => {
    app.initChromeDevTools();

// ThemeManager.theme.load({
//     battleData: { availableMonster: ["wolf", "rabbit", "bull", "tiger"], defeatedMonster: {} },
//     petData: { currentlySelectedPet: 0, unlockedPets: ["bull", "rabbit"]}
// });
// app.root.addChild(new PetCollectionDialog());

//"linear" | "easeOutExpo" | "easeOutCubic" | "easeInSine" | "easeOutElastic" | "easeInCirc" | "easeOutCirc" | "easeInOutExpo"
// FuncPlot.plot(Tweener.valueFuncs.easeInOutExpo, gfx, { rect: new Rectangle(0, 0, 400, 400)});
// gfx.stroke({ width: 2, color: 0xffffff, alpha: 1 });
// app.root.addChild(gfx);


// const tmp = new VektorBattleProgVis();
// await AssetLoader.preload(tmp.assets);
// tmp.addContent();
// app.root.addChild(tmp);
// await tmp.onPrepare("TEST");
// tmp.progress = { target: 0.1, fail: 0, end: 0.7 };
// await tmp.onPostResponse();

// const drawr = new FractionVerticalBar({ maxWidth: 100 }); // FractionPolygon FractionBox FractionCircle
// const tmp = drawr.draw(3, 6); // drawPolygon drawCircle drawVerticalBar drawShortBar drawLongBar
// tmp.position = { x: 200, y: 200 };
// app.root.addChild(tmp);
    // app.startGame("WM_crush");


    // const aa =new VektorPostPhaseDialog(undefined, true, 0, 1, 50, 110);
    // // const aa = new TimeIsUpDialog();
    // app.stage.addChild(aa);
    // return;

    const sp = ServiceProvider.instance;
    if (sp.apiWrapper instanceof ApiWrapperFake) {
        const collect = {
            type: "READING_COLLECT",
            stim:  <IReadingCollectStimuli> {
                alternatives: [{ text: "kan"}, { text: "hann" }, { text: "land" }],
                width: 2,
                height: 2,

                numberOfCorrectAlternatives: 1,
                correctAlternative: { text: "land" }
            }
        };
        const buildWord = {
            type: "WORD",
            stim: <IBuildWordsStimuli>{
                stimuliType: "IMG", // WORD
                target: { text: "banan" },
                alternatives: ["a", "b", "g", "n", "m"],
                filePath: ""
            }
        };
        const alternatives = { // rhymes
            type: "Alternatives",
            stim: <IAlternativesStimuli>{
                //stimuliTypes: ["IMG"], // WORD
                target: { text: "bok", sound: "reading_words_bok", image: "wordpic_bok.png" }, // , "wordpic_bok.png"

                //alternativeDisplayTypes: ["WORD"], // WORD SND
                alternatives: [
                    { text: "klok", sound: "reading_words_klok.mp3", image: "" },
                    { text: "gås", sound: "reading_words_gaas.mp3", image: "" },
                ]
            }
        }
        const crossword = {
            type: "Crossword",
            stim: <ICrosswordProblemDefinition>{
                problemId: 1
            }
        }
        const wordpicMemo = {
            type: "WORDPIC",
            stim: <IWordPicMemoryStimuli>{
                words: [
                    { text: "apa", image: "wordpic/large/wordpic_apa.png" },
                    { text: "tåg", image: "wordpic/large/wordpic_taag.png" },
                ],
                grid: [
                    [{ index: 0, isImage: true}, { index: 1, isImage: true}],
                    [{ index: 1, isImage: false}, { index: 0, isImage: false}],
                ]
            }
        };
        const rotation = {
            type: "ROTATE",
            stim: <IRotateShapeStimuli>{
                "id"          : "795",
                "correctIndex": 0,
                "difficulty"  : 5.463334,
                "alternatives": [{
                    "shape": -4,
                    "graphemes": [-6, 14, -1, 16]
                }, {
                    "shape"    : 4,
                    "graphemes": [-6, 14, -1, 16 ]
                }, {
                    "shape"    : -4,
                    "graphemes": [6, 14, -1, 16 ]
                }
                ],
                "rotations"   : [89, 410, 293, 228]
            }
        }

        const def = rotation; //  buildWord collect alternatives //nope: crossword
        const type = def.type;
        const stim = def.stim;

        (<any>stim).type = type;
        sp.apiWrapper.setNextStimuliAndSolution({ 
            stimuli: (<any>stim) as IStimuli
         });
        sp.apiWrapper.registerGameDef({
            id: "test", phases: [
                (<IPhaseDefinition>{ type: "A", stimuliType: type } as PhaseDefinition)
            ]
        });
        app.startGame("test"); // jspsych NVR_SO npals numberline WM_grid WM_rotate QnA test
    } else {
        if (sp.config.api.autoLoginUsername) {
            app.login(sp.config.api.autoLoginUsername);
        } else {
            app.openLoginScreen();
        }
        // app.openMenuScreen();
    }
});
