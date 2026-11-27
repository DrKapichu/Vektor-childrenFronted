export interface AnimData {
    name: string;
    hierarchy: NodeData[];
    decimalsMultiplier: number;
    triggers: TriggerData[];
    length: number;
}

export interface TriggerData {
    name: string;
    time: number;
}

export interface NodeData {
    name:      string;
    scaleX:    number[][];
    scaleY:    number[][];
    r:         number[][];
    y:         number[][];
    x:         number[][];
    z:         number[][];
    children?: NodeData[];
}


