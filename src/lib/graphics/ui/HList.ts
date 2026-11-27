import { HVList } from "./HVList";

export class HList extends HVList {
    updateLayout() {
        this.updateLayoutGeneral(true);
    }

    // updateLayout() {
    //     let offset = 0;
    //     let largest = 0;
    //     this.children.forEach(o => {
    //         const bounds = o.getLocalBounds();
    //         o.position.x = offset - bounds.x;
    //         offset += bounds.width * o.scale.x + this.gap;
    //         largest = Math.max(bounds.height * o.scale.y, largest);
    //     });

    //     if (this.align == "CENTER") {
    //         this.children.forEach(o => {
    //             const bounds = o.getLocalBounds();
    //             o.position.y = largest * 0.5 - bounds.height * o.scale.y * 0.5 - bounds.y;
    //         });
    //     }
    // }
}
