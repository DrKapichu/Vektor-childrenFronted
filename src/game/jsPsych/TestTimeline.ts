//TODO: import { JsPsych, TimelineArray } from "jsPsych-jb";

import { TimelineArray } from "./JsPsychUtils";
export type JsPsych = { data: { get: () => any }};

export function createTimeline(jsp: JsPsych) {
    // https://www.jspsych.org/latest/tutorials/rt-task/
    const timeline: TimelineArray = [
        {
            timeline: [
                {
                    type: () => {}, // HtmlKeyboardResponsePlugin
                    typeName: "HtmlKeyboardResponsePlugin",
                    stimulus: () => "Welcome to the experiment. Press any key to begin."
                },
                {
                    type: () => {},
                    typeName: "HtmlKeyboardResponsePlugin",
                    stimulus: () => "Press again to begin.",
                    data: {
                        task: 'response',
                        correct_response: true //jsp.timelineVariable('correct_response')
                    },
                    on_finish: data => {
                        data.correct = true //jsp.pluginAPI.compareKeys(data.response, data.correct_response);
                    }            
                }
            ]
        },
        {
            type: () => {},
            typeName: "HtmlKeyboardResponsePlugin",
            id: "intro",
            stimulus: () => {
                const trials = jsp.data.get().filter({task: 'response'});
                const correct_trials = trials.filter({correct: true});
                const accuracy = Math.round(correct_trials.count() / trials.count() * 100);
                const rt = Math.round(correct_trials.select('rt').mean());
                // console.log("Stim", { trials, correct_trials, accuracy, rt});
                return `#trials:${trials.count()} ${accuracy}% correct - RT: ${rt} <br/> Press any key to complete the experiment.`;
            },
        }
    ];

    return timeline;
}
