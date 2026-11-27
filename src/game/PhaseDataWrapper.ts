import { CriteriaValues, CriterionInfo, EnterPhaseResultEx, IPhaseDefinition } from "../logiclib/nswagclient"

export type PhaseDataWrapper = {
    definition: IPhaseDefinition;

    progVisualizer: string;
    progVisualizerData?: any;

    endCriteria: { [key: string]: CriterionInfo };
    endCriteriaData: { [key: string]: CriteriaValues };

    stimuliType?: string;
    type: string;
    phase?: string;
}

export function createPhaseDataWrapper(data: EnterPhaseResultEx) {
    const def = data.enterPhaseResult?.phaseDefinition;
    if (def == null)
        throw new Error("No definition");

    return <PhaseDataWrapper> {
        definition: def,
        progVisualizer: def.progVisualizer,
        progVisualizerData: def.progVisualizerData,
        endCriteria: data.meta.endCriteria,
        endCriteriaData: def.endCriteriaData,
        stimuliType: def.stimuliType,
        type: def.type,
        phase: def.phase
    };
}