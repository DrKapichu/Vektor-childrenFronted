import { Container, ContainerChild, Point } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { RectangleUtils } from "../../utilsPixi";
import { QNAHelpers } from "./QNAHelpers";


export class AutoFrame extends ContainerBase {
    private frameContainer: Container;
    constructor(private item: ContainerChild, private createFrame?: () => Container) {
        super();

        this.frameContainer = new Container();
        this.addChild(this.frameContainer);
        this.addChild(item);
        this.updateLayout();
    }

    get content() { return this.item; }
    set content(value: ContainerChild) {
        this.removeChild(this.item);
        this.item = value;
        this.addChild(this.item);
    }
    
    getContentBounds() { return this.item.getLocalBounds(); } // .getBounds()
    updateLayout(minSize?: Point) {
        const r = this.getContentBounds().rectangle.clone();
        // console.log("r", r, minSize);
        const size = minSize ?? RectangleUtils.size(r);
        const margins = new Point(10, 10);
        // if (minSize) {
        //     r.width = minSize.x;
        //     r.height = minSize.y;
        // }
        // console.log("ar", r.left, r.top)
        this.frameContainer.removeChildren();
        const f = QNAHelpers.createFrame(new Point(size.x + margins.x * 2, size.y + margins.y * 2));
        //this.item.position = new Point(-r.left + margins.x, -r.top + margins.y);
        if (true) {
            this.item.position = new Point(margins.x + (size.x - r.width) / 2, margins.y + (size.y - r.height) / 2);
        } else {
            this.item.position = new Point(margins.x, margins.y);
        }

        //const f = QNATest.frameItem(this.item, margins, r);
        this.frameContainer.addChild(f);
    }
}
