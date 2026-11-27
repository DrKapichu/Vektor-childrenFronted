import { HVList } from "./HVList";

export class VList extends HVList {
    updateLayout() {
        this.updateLayoutGeneral(false);
    }
    // updateLayoutXX() {
    //     let offset = 0;
    //     let largest = 0;
    //     this.children.forEach(o => {
    //         const bounds = o.getLocalBounds();
    //         o.position.y = offset - bounds.y;
    //         // console.log("aaa", offset, o.position.y, bounds.y, bounds.height, o.height, this.getBounds(true, bounds));
    //         offset += bounds.height * o.scale.y + this.gap;
    //         largest = Math.max(bounds.width * o.scale.x, largest);
    //     });
        
    //     if (this.align == "CENTER") {
    //         this.children.forEach(o => {
    //             const bounds = o.getLocalBounds();
    //             o.position.x = largest * 0.5 - bounds.width * o.scale.x * 0.5 - bounds.x;
    //         });
    //     }
    // }
}
