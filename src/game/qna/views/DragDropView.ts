import { DoLater } from "../../../lib/DoLater";
import { DragDropManager } from "../../../lib/graphics/behaviors/DragDropManager";
import { DropAreaBehavior } from "../../../lib/graphics/behaviors/DropAreaBehavior";
import { RevealExpectedArgs, AddItemsXArgs, XItem } from "../../../logiclib/controllers/qnaController";
import { ArrayUtils } from "../../../logiclib/utils";
import { Trigonometry } from "../../../utilsPixi";
import { BaseView } from "./BaseView";


export class DragDropView extends BaseView {
    private ddm?: DragDropManager;

    getResponse() {
        const text = this.textInput?.value.trim();
        if (text?.length) return text.split(",");
        if (this.ddm) {
            const responseX = this.ddm.getContents()
                .map(o => ({ slotId: parseInt(o.area.id || "0"), alternativeId: o.content[0]?.id }))
                .sort((a, b) => a.slotId - b.slotId);
            //console.log("DragDropView response", this.ddm.getContents(), responseX);
            return responseX.map(o => `${o.alternativeId || ""}:[${o.slotId}]`);
        }
        return [];
    }

    async revealExpected(args: RevealExpectedArgs) {
        if (!this.ddm) return;
        const corrAId2QIds: { [key: string]: string[]; } = JSON.parse(args.analysis.expectedResponse);
        const tmpCorrQId2AIds = Object.keys(corrAId2QIds).map(k => corrAId2QIds[k].map(o => ({ key: o, value: k }))).flat();
        const corrQId2AIds = ArrayUtils.groupBy(tmpCorrQId2AIds, o => o.key, o => o.value);
        // console.log("asdq", corrQId2AIds, MapUtils.toObject(map, o => o));
        const dropAreas = this.ddm.dropAreas;

        // reset those that were in the wrong place:
        const promises = dropAreas.map(da => {
            const expected = corrQId2AIds.get(da.id || "");
            if (!expected) return [];
            const incorrect = da.content.filter(o => expected?.indexOf(o.id || "") < 0);
            return incorrect.map(o => o.resetPosition());
        }).flat().filter(o => o != null);

        await Promise.all(promises);

        const draggablesToMove = this.ddm.draggables
            .map(o => ({ drag: o, currentArea: this.ddm!.dropAreaContaining(o), targetAreaIds: corrAId2QIds[o.id!] }))
            .map(o => ({ drag: o.drag, currentArea: o.currentArea, targetArea: (o.targetAreaIds == null || o.targetAreaIds.length == 0) ? null : this.ddm!.dropAreaById(o.targetAreaIds[0]) }))
            .filter(o => o.currentArea == null && o.targetArea != null);
        // console.log("qqq", draggablesToMove.map(o => ({id: o.drag.id, t: o.targetArea!.id })));
        const p2 = draggablesToMove
            .map(o => {
                const globalPosition = Trigonometry.localToGlobal(o.targetArea!.parent);
                const contentTargetPosition = o.drag.parent?.parent ? Trigonometry.globalToLocal(o.drag.parent.parent, globalPosition) : undefined;
                return o.drag.resetPosition(contentTargetPosition);
            });
        await Promise.all(p2);
        await DoLater.delay(1000);
        // TODO: wait for click on Next / Enter
    }

    _init(args: AddItemsXArgs<XItem>) {
        const ddm = new DragDropManager(this);
        this.ddm = ddm;

        const { questions, alternatives } = this.createQuestionAndAlternatives(args.items);

        alternatives.items.forEach(f => {
            const bh = BaseView.makeDraggable(f.framed, f.data.id);
            bh.dragStarted.add(a => questions.items.forEach(q => { q.framed.alpha = 0.5; }));
            bh.dragEnded.add(a => questions.items.forEach(q => { q.framed.alpha = 1; }));
            ddm.addDraggable(bh);
        });

        questions.items.forEach((f, i) => {
            f.framed.interactive = true;
            const bh = new DropAreaBehavior(f.framed, 100);
            bh.onDragOverChange.add(args => {
                if (args.type == "enter") {
                    bh.parent.alpha = 1;
                } else if (args.type == "leave") {
                    bh.parent.alpha = 0.5;
                }
            });
            bh.maxNumItems = 1;
            bh.id = `${f.data.id}`;
            ddm?.addDropArea(bh);
        });

        this.addConfirmButton();
    }
}
