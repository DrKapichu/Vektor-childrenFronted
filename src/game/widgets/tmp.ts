import { Container, Rectangle } from "pixi.js";
import { DraggableBehavior } from "../../lib/graphics/behaviors/DraggableBehavior";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { RectangleUtils } from "../../utilsPixi";

interface InputType {}
interface TextInput extends InputType {
    regexPattern?: string;
    maxLength?: number;
}
interface NumericInput extends InputType {
    min?: number;
    max?: number;
    step?: number;
}

interface ChoiceInput extends InputType {}
interface SingleChoice extends ChoiceInput {}
interface MultiChoice extends ChoiceInput {}

interface MatchInput extends InputType {}
interface Pairing extends MatchInput {
}
interface Connections extends MatchInput {}

interface Sort extends InputType {}

type DragNDropTargetType = Rectangle | Container;
type DragNDropTargetTypeConfig = DragNDropTargetType | { target: DragNDropTargetType, offset: { x: number, y: number} };

class SingleChoiceDragNDrop implements SingleChoice {
    constructor(private obj: ContainerBase, private targets: DragNDropTargetTypeConfig[]) {
        const drag = new DraggableBehavior(obj, obj);

        // drag.onDragMove
        drag.dragEnded.add(arg => {
            const overlaps = this.getTargetOverlaps();
            if (overlaps.length) {
                const target = overlaps[0].target;
                const pos = this.getTargetPoint(target);
                obj.position = pos;
            } else {
                drag.resetPosition();
            }
        });
    }

    getTargetPoint(target: DragNDropTargetTypeConfig): { x: number, y: number} {
        if (target instanceof Rectangle) return RectangleUtils.getPoint(target);
        if (target instanceof Container) return target.position.clone();
        const pt = this.getTargetPoint(target.target);
        const offset = target.offset || { x: 0, y: 0 };
        return { x: pt.x + offset.x, y: pt.y + offset.y };

    }
    getTargetRect(target: DragNDropTargetTypeConfig): Rectangle {
        if (target instanceof Rectangle) return target;
        if (target instanceof Container) return target.getFastGlobalBounds().rectangle;
        return this.getTargetRect(target.target);
    }

    getTargetOverlaps() {
        const r1 = this.obj.getFastGlobalBounds().rectangle;
        const result = this.targets.map(o => ({ 
            target: o,
            intersect: RectangleUtils.intersect(r1, this.getTargetRect(o))}
        )).map(o => ({ target: o.target, area: o.intersect ? RectangleUtils.area(o.intersect) : 0}))
        .filter(o => o.area > 0)
        .sort((a, b) => a.area - b.area);
        return result;
    }
}
