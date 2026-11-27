import { Container, Point, Rectangle, ContainerChild, CanvasSource, Texture, Sprite, GraphicsContext, Graphics } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../../lib/graphics/SimpleBitmap";
import { HList } from "../../lib/graphics/ui/HList";
import { SimpleText } from "../../lib/graphics/ui/SimpleText";
import { Sprite9 } from "../../lib/graphics/ui/Sprite9";
import { XItem } from "../../logiclib/controllers/qnaController";
import { RectangleUtils } from "../../utilsPixi";
import { HVList } from "../../lib/graphics/ui/HVList";
import { AutoFrame } from "./AutoFrame";
import { IStimuliRenderer, NumberComparisonRenderer } from "../widgets/NumberComparisonRenderer";

export type CreateItemOptions = {
    fixedHeight?: number;
    itemRenderer?: string;
}

export type CreatedFramedItem = { framed: AutoFrame, item: ContainerBase, data: XItem };

export class QNAHelpers extends ContainerBase {
    static createItemsInHVList(itemParent: HVList, items: XItem[], createItem: (item: XItem) => ContainerBase): CreatedFramedItem[] {
        const r = items.map(o => {
            return { item: createItem(o), data: o };
        });
        
        const result = r.map(o => ({...o, framed: new AutoFrame(o.item) }));
        result.forEach(o => itemParent.addChild(o.framed));

        const updateLayout = () => {
            const bounds = result.map(o => o.framed.getContentBounds());
            const maxSize = new Point(
                Math.max(...bounds.map(o => o.width)),
                Math.max(...bounds.map(o => o.height))
            );
            result.forEach(o => o.framed.updateLayout(maxSize));
            itemParent.updateLayout();
        }
        [0, 10, 100, 1000].forEach(o => o == 0 ? updateLayout() : setTimeout(() => updateLayout(), o));
        return result;
    }
        
    static frameItems(items: Container[]) {
        const bounds = items.map(o => o.getBounds().rectangle);
        // console.log("sizes", bounds); //JSON.stringify(sizes, null, " "));
        const maxSize = new Point(
            Math.max(...bounds.map(o => o.width)),
            Math.max(...bounds.map(o => o.height))
        );
        const margins = new Point(10, 10);
        const space = 10;
        const framed = items.map((o, i) => {
            const r = bounds[i].clone();
            r.width = maxSize.x;
            r.height = maxSize.y;
            const f = QNAHelpers.frameItem(o, margins, r);
            f.position = new Point(0, i * (maxSize.y + margins.y + space));
            return f;
        });
        framed.forEach(o => {
            const b = o.getBounds();
            const f = QNAHelpers.createFrame(RectangleUtils.size(b));
            f.position = { x: b.x + 300, y: b.y };
            f.alpha = 0.5;
            // this.addChild(f);
        });
        return framed;
    }

    createFramedAlternatives(itemsx: XItem[]) {
        const items = itemsx.filter(o => o.type === "alternative").map(o => QNAHelpers.createItem(o));
        return QNAHelpers.frameItems(items);
    }

    static createItem(item: XItem, options?: CreateItemOptions) {
        const list = new HList();
        try {
            QNAHelpers.addContent(item, list, options);
        } catch (err) {
            console.error(err, item.id, item.image);
        }
        list.updateLayout();
        return list;
    }

    static createFrame(size: Point) {
        const bg = new Sprite9("buttonFrame03.png", size, new Rectangle(14, 14, 1, 1));
        return bg;
    }

    static frameItem(item: ContainerChild, margins?: Point, contentRect?: Rectangle) {
        if (contentRect == null) contentRect = item.getBounds().rectangle;
        if (margins == null) margins = new Point(10, 10);

        const container = new ContainerBase();
        container.addChild(QNAHelpers.createFrame(new Point(contentRect.width + margins.x * 2, contentRect.height + margins.y * 2)));
        item.position = new Point(-contentRect.left + margins.x, -contentRect.top + margins.y);
        container.addChild(item);
        return container;
    }

    static createImage(value: string, fixedHeight?: number) {
        const getSize = (w: number, h: number) => {
            if (fixedHeight != null && fixedHeight > 0) {
                const ratio = w / h;
                // console.log("ratio", ratio);
                return { x: fixedHeight * ratio, y: fixedHeight };
            }
            return { x: w, y: h };
        };
        const f = () => {
            if (value.indexOf("<svg") === 0) {
                // PixiJS Warning:  [SVG parser] <use> elements unsupported
                // PixiJS Warning:  [SVG parser] <clipPath> elements unsupported
                // PixiJS Warning:  [SVG parser] Radial gradients are not yet supported
                // console.log("SVG!", value);
                try {
                    const offscreenId = "__offscreenImage";
                    let img = document.getElementById(offscreenId) as HTMLImageElement;
                    if (img == null) {
                        img = new Image();
                        img.id = offscreenId;
                    }
                    const prt = new ContainerBase();
                    img.onload = () => {
                        const size = getSize(img.width, img.height);
                        const canvas = document.createElement("canvas");
                        canvas.width = size.x;
                        canvas.height = size.y;
                        const context = canvas.getContext('2d', {});
                        if (context) {
                            context.drawImage(img, 0, 0, size.x, size.y);
                            const txs = CanvasSource.from(canvas);
                            const tx = Texture.from(txs);
                            const sp = new Sprite(tx);

                            {
                                const outline = new Sprite(Texture.WHITE);
                                outline.tint = 0x000000;
                                const thickness = 2;
                                outline.width = size.x + thickness * 2;
                                outline.height = size.y + thickness * 2;
                                outline.position = { x: -thickness, y: -thickness};
                                prt.addChild(outline);
                            }

                            prt.addChild(sp);
                        } else {
                            console.warn("no context");
                        }
                    };
                    img.src = `data:image/svg+xml;base64,${btoa(value)}`;

                    return prt;
                } catch (err) {
                    console.error(err);
                    // console.log("error on value", value);
                    // throw err;
                }
                // Fallback to less-competent SVG parser:
                console.log("svg fallback");
                const ctx = new GraphicsContext().svg(value);
                return new Graphics(ctx);

            } else if (value.indexOf("image:") === 0) {
                return new SimpleBitmap({ base64: value || "" });
                // } else if (value.indexOf("http") === 0) {
            }
            throw new Error(`Not implemented: '${value.substring(0, 20)}'`);
        };
        const img = f();
        const z = getSize(img.width, img.height);
        img.width = z.x; img.height = z.y;
        return img;
    }

    private static addContent(item: XItem, container: Container, options?: CreateItemOptions) {
        if (options?.itemRenderer) {
            let renderer: IStimuliRenderer | null = null;
            if (options?.itemRenderer == "NumberComparisonRenderer") {
                renderer = new NumberComparisonRenderer();
            }
            if (renderer) {
                container.addChild(renderer.render(item.image!));
                return;
            }
        }
        if (item.image) { container.addChild(QNAHelpers.createImage(item.image, options?.fixedHeight)); } // QNATest.addImage(item.image, container);
        if (item.text != null) { container.addChild(new SimpleText(item.text)); } //QNATest.addText(item.text, container);
    }
}
