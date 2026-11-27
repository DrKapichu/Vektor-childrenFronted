// import { Rectangle } from "pixi.js";
// import { IProblem } from "../GameViewBase";
// import { GameViewNoController } from "../GameViewNoController";
// import { IPhaseDefinition } from "../../logiclib/nswagclient";
// // note: jsPsych-jb is not published on NPM, needs to be added manually to node_modules
// // create link to ~/source/repos/OSS/jsPsych_fork/packages/jspsych (check if already done: `npm ls -g --depth=0 --link=true`)
// // cd ~/source/repos/OSS/jsPsych_fork/packages/jspsych
// // npm link
// // cd ~/source/repos/JWMB/TrainingClient.Svelte.Magical
// // npm link jsPsych-jb
// // --- or npm link ~/source/repos/OSS/jsPsych_fork/packages/jspsych
// import { initJsPsych, JsPsych, TimelineArray } from "jsPsych-jb"; // jsPsych-jb
// import HtmlKeyboardResponsePlugin from "@jspsych/plugin-html-keyboard-response";
// import { Instantiator } from "../../logiclib/utils";
// import { JsPsychUtils } from "./JsPsychUtils";
// import { createTimeline} from "./TestTimeline";
// import { ProblemBase } from "../ProblemBase";
// import { HtmlView } from "../../lib/graphics/HtmlView";

// export class GameViewJsPsych extends GameViewNoController {
//     private wrapperElement?: HTMLElement;
//     private jsPsych?: JsPsych;

//     constructor(phaseData: IPhaseDefinition) {
//         super(phaseData);
//         this.initJsPsych();
//     }

//     private initJsPsych() {
//         const r = HtmlView.create({ rect: new Rectangle(200, 30, 600, 400), margin: 5, rounding: 16 });
//         this.wrapperElement = r.wrapper

//         this.jsPsych = initJsPsych({
//             main_eventSource: window,
//             prepareDom: async () => {
//                 return {
//                     displayContainerElement: this.wrapperElement!,
//                     displayElement: r.content
//                 };
//             }
//         });
//     }

//     dispose() {
//         this.jsPsych?.abortCurrentTimeline();
//         this.jsPsych?.abortExperiment();
//         this.jsPsych = undefined;

//         if (this.wrapperElement) document.body.removeChild(this.wrapperElement);
//         super.dispose();
//     }

//     protected checkIfPhaseEnd(): boolean {
//         return false;
//     }

//     protected createProblem(): IProblem {
//         if (!this.jsPsych) throw new Error("Not initialized");

//         Instantiator.i.addClassConstructor(HtmlKeyboardResponsePlugin, n => n.replace(/^_/, ""));

//         const timeline = createTimeline(this.jsPsych);
//         const problem = new TestProblem(this.jsPsych, timeline);

//         problem.completedProblem.add((wasCorrect) => this.progVisualizer?.postResponse(wasCorrect, false));

//         return problem;
//     }

//     protected showProblem(problem: IProblem): void {
//         //problem.onInit();
//     }
// }

// class TestProblem extends ProblemBase {
//     constructor(private jsPsych: JsPsych, private timeline: TimelineArray) {
//         super();
//     }

//     onInit() {
//         this.timeline = JsPsychUtils.createModifiedTimeline(this.timeline, { 
//             createTrialDescription: (item, ancestors, index) => {
//                 item = {...item};
//                 if (item.typeName) {
//                     item.type = Instantiator.i.getClass(item.typeName);
//                 }
//                 const onStart = item.on_start;
//                 item.on_start = (trial: any) => {
//                     if (trial.stimulus?.indexOf("Welcome") == 0) {
//                         trial.stimulus = "Not at all " + trial.stimulus;
//                     }
//                     onStart && onStart(trial);
//                 }

//                 const onFinished = item.on_finish;
//                 item.on_finish = (data: any) => {
//                     onFinished && onFinished(data);
//                     if (data.task === "response") {
//                         const correct = (data.correct != null ? data.correct : data.correct_response) == true;
//                         this._completedProblem.dispatch(correct);
//                     }
//                 }
//                 return item;
//             }
//         });

//         this.jsPsych.run(this.timeline).then(() => {
//             console.log("results", this.jsPsych.data.get());
//         });
//     }
// }
