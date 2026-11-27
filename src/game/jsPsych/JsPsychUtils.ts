// TODO: import { TimelineArray } from "jsPsych-jb";
export type bobobo = {
         type: () => any,
         id?: string,
         typeName: string,
         stimulus: () => string,
         data?: { task: string, correct_response: boolean },
         on_finish?: (x: { correct: boolean }) => void 
        };
export type TimelineArray = ({ timeline: bobobo[] } | bobobo)[];

export type CreateArgs = {
    createTrialDescription?: (item: any, ancestors: any[], index: number) => any,
    createTimelineDescription?: (item: any, ancestors: any[], index: number) => any,
}
export class JsPsychUtils {
    static createModifiedTimeline(arr: TimelineArray, options?: CreateArgs) {
        let index = 0;
        const rec = (arr: TimelineArray, ancestors: any[], ) => {
            const result: TimelineArray = arr.map(item => {
                if (Array.isArray(item)) { // it's a TimelineArray
                    ancestors.push(item);
                    const tmp = rec(item as TimelineArray, ancestors);
                    ancestors.pop();
                    return tmp;
                } else {
                    let created: any;
                    const timeline = (<any>item).timeline;
                    if (timeline) { // item is a TimelineDescription
                        ancestors.push(item);
                        created = options?.createTimelineDescription ? options.createTimelineDescription(item, ancestors, index++) : item;
                        created.timeline = rec(timeline, ancestors);
                        ancestors.pop();
                    } else if ((<any>item).type) { // a TrialDescription
                        created = options?.createTrialDescription ? options.createTrialDescription(item, ancestors, index++) : item;
                    }
                    return created;
                }
            });
            return result;
        };
        return rec(arr, []);
    }
}
