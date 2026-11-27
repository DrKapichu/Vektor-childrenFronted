import { autoDetectRenderer, Bounds, Container, Matrix, ObservablePoint, Rectangle, Renderer, RenderTexture, TextureSource } from 'pixi.js';
import { Instantiator, ObjectUtils } from '../../logiclib/utils';
import { SimpleBitmap } from './SimpleBitmap';
import { SimpleText } from './ui/SimpleText';

export class SceneGraph {
    static getDepth(container: Container): number { return container.parent == null ? 0 : SceneGraph.getDepth(container.parent) + 1; }

    // static getAsContainer(item: Container | IRenderLayer) {
    //     if ((<any>item).getLocalBounds) return item as Container;
    //     return null;
    // }
    // static getContainerChildren(item: Container | ContainerChild | IRenderLayer | any) {
    //     const parent = SceneGraph.getAsContainer(item);
    //     if (parent == null) return [];
    //     return parent.children.map(SceneGraph.getAsContainer).filter(o => o != null);
    // }

    static getDescendantByName(parent: Container, name: string | RegExp) {
        const result = [] as Container[];
        if (typeof name === "string") name = new RegExp(name);
        SceneGraph.recGetDescendantsByName(name, parent, true, 0, result);
        return result.length ? result[0] : null;
    }
    static getDescendantsByName(parent: Container, name: string | RegExp) {
        const result = [] as Container[];
        if (typeof name === "string") name = new RegExp(name);
        SceneGraph.recGetDescendantsByName(name, parent, false, 0, result);
        return result;
    }

    static getRendererFunc?: () => Renderer;
    //static defaultRenderer?: Renderer;
    static get renderer() { return SceneGraph.getRendererFunc && SceneGraph.getRendererFunc(); }
    static snapShotWithRenderer(renderer: Renderer | null, target: Container, bounds?: Rectangle | Bounds) {
        renderer = renderer || SceneGraph.renderer || null;
        if (!renderer) throw new Error("No renderer supplied");

        if (!bounds) bounds = target.getLocalBounds();
        //const textureSource = new TextureSource();
        const renderTexture = RenderTexture.create({ 
            width: Math.round(bounds.width),
            height: Math.round(bounds.height),
            scaleMode: "linear",
            resolution: 1
        });
        
        // const orgPos = target.position.clone();
        // target.x = -bounds.left;
        // target.y = -bounds.top;
        const matrix = new Matrix();
        matrix.tx = -bounds.x;
        matrix.ty = -bounds.y;
        const wasRenderGroup = target.isRenderGroup;
        renderer.render({ container: target, target: renderTexture, transform: matrix, clear: false, });
        target.isRenderGroup = wasRenderGroup;
        if (target.alpha < 1) { // some PIXI bug modifying the alpha without the renderer noticing 
            target.alpha += 0.01;
            target.alpha -= 0.01;
        }

        // target.position = orgPos;
        return renderTexture;
    }
    static async snapShot(target: Container, bounds?: Rectangle | Bounds) {
        const renderer = await autoDetectRenderer({});
        return SceneGraph.snapShotWithRenderer(renderer, target, bounds);
    };

    static getRoot(item: Container): Container {
        return item.parent ? this.getRoot(item.parent) : item;
    }

    static positionToString(p: ObservablePoint) {
        return `${p.x};${p.y}`;
    }
    static nodeIdentifierInfo(item: Container) {
        let lbl: string | null = item.label;
        if (!lbl) {
            if (item instanceof SimpleText) {
                lbl = item.text;
            }
        }
        return `'${lbl || ""}' ${item.constructor.name}`;
    }
    static nodeToString(item: Container) {
        const round = (n: number) => Math.round(n * 100) / 100;
        const rectToString = (rect: {left: number, right: number, top: number, bottom: number}) =>
            `${round(rect.left)}->${round(rect.right)};${round(rect.top)}->${round(rect.bottom)}`
        let globalBoundsStr: string | null = null;

        try {
            globalBoundsStr = rectToString(item.getFastGlobalBounds());
        } catch (err) {
            if (!item.renderGroup) {
                globalBoundsStr = `notInScene`;
                console.warn("not in scene", SceneGraph.nodeIdentifierInfo(SceneGraph.getRoot(item)))
            } else {
                globalBoundsStr = `${err}`;
                console.error("", err);
            }
        }
        return `${SceneGraph.nodeIdentifierInfo(item)} ${item.visible ? "" : "INV "}(${round(item.x)};${round(item.y)}) ${globalBoundsStr} (local:${rectToString(item.getLocalBounds())})`;
    }

    static debugTree(container: Container, toString?: (item: Container) => string, includeAncestors: boolean = false) {
        if (!toString) toString = SceneGraph.nodeToString;
        const result: { row: string; depth: number; }[] = [];
        const rec = (parent: Container, depth: number) => {
            result.push({ row: toString(parent), depth: depth }); // SceneGraph.getDepth(c)
            for (let c of parent.children) {
                rec(c, depth + 1);
            }
        };
        rec(container, 0);
        if (includeAncestors) {
            while (container.parent) {
                container = container.parent;
                result.splice(0, 0, { row: toString(container), depth: 0});
            }
        }
        return result.map(o => `${new Array(o.depth).fill(' ').join('.')}${o.row}`).join('\n');
    }

    static *getDescendants(parent: Container): Generator<Container> {
        for (let c of parent.children) {
            yield c;
            for (let cc of SceneGraph.getDescendants(c)) {
                yield cc as Container;
            }
        }
    }
    private static recGetDescendantsByName(rx: RegExp, parent: Container, stopSearchingChildrenWhenFound: boolean, depth: number, result: Container[], maxDepth: number = -1): void {
        if (maxDepth > 0 && depth > maxDepth) {
            return;
        }
        for (const c of parent.children) {
            if (rx.test(c.label)) {
                result.push(c);
                if (!stopSearchingChildrenWhenFound && ObjectUtils.isOfType(c, Container)) {
                    SceneGraph.recGetDescendantsByName(rx, c, stopSearchingChildrenWhenFound, depth + 1, result, maxDepth);
                }
            } else if (ObjectUtils.isOfType(c, Container)) {
                SceneGraph.recGetDescendantsByName(rx, c, stopSearchingChildrenWhenFound, depth + 1, result, maxDepth);
            }
        }
    }

    static instantiateSceneGraph(structure: any, parent?: Container): Container[] {
        const result = [];
        const keys = ObjectUtils.getProperties(structure);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            const obj = SceneGraph.instantiateSceneGraphObject(structure[key]);
            obj.label = key;
            result.push(obj);
            if (parent) {
                parent.addChild(obj);
            }
        }
        return result;
    }
    static instantiateSceneGraphObject(definition: any): Container {
        const props = definition["_"];
        let cls = props["_class"];
        if (!cls) {
            if (props["textureName"] != undefined) {
                cls = SimpleBitmap;
            } else if (props["txt"] != undefined) {
                cls = SimpleText;
            } else {
                throw Error("Couldn't infer class");
            }
        }

        const obj = Instantiator.i.instantiate(cls);
        let copy = ObjectUtils.merge({}, props, true, false);
        delete copy._class;
        // console.log("sgX", obj, copy);
        SceneGraph.overrideSG(obj, copy);

        copy = ObjectUtils.merge({}, definition, true, false);
        delete copy._;
        if (ObjectUtils.getProperties(copy).length) {
            SceneGraph.instantiateSceneGraph(copy, <Container>obj);
        }
        if ((<any>obj).postDeserialize) {
            (<any>obj).postDeserialize();
        }
        return obj as Container;
    }

    static overrideSG(object: Object, settings: any) {
        const setProp = (o: any, prop: string, val: any) => {
            o[prop] = val;
        }
        ObjectUtils.getProperties(settings).forEach(_ => {
            let currentVal = (<any>object)[_];
            if (typeof currentVal == "undefined") {
                // if (_ == "image") {
                //     if (ObjectUtils.isOfType(object, SimpleBitmap)) {
                //         (<SimpleBitmap>object).setBitmap(settings[_]);
                //         return;
                //     }
                // }
                throw Error("Property not defined: " + _);
            }
            let setting = settings[_];
            const settingType = typeof setting;
            if (settingType == "object" && setting != null) {
                if (setting["_class"]) {
                    const instance = Instantiator.i.instantiate(setting["_class"]);
                    delete setting["_class"];
                    setProp(object, _, instance);
                    currentVal = instance;
                }
            }
            if (settingType == "undefined") {
                return;
            }
            const currentType = typeof currentVal;
            if (currentVal == null) { //only instance variables should be null
                //if (typeof setting == "string") {
                //    if ((<string>setting).length > 0) {
                if (settingType == "string" && (<string>setting).length > 0) {
                    setProp(object, _, Instantiator.i.instantiate(setting));
                    //}
                } else {
                    setProp(object, _, setting);
                }
            } else if (currentType == "object") {
                if (settingType == "string" && (<string>setting).length > 0) {
                    setProp(object, _, Instantiator.i.instantiate(setting));
                } else if (setting.constructor == Array) {
                    setProp(object, _, setting);
                } else {
                    if (ObjectUtils.getProperties(currentVal).length == 0) {
                        setProp(object, _, setting);
                    } else {
                        ObjectUtils.override(currentVal, setting);
                    }
                }
            } else {
                if (currentType !== settingType) {
                    if (currentType == "number") {
                        const parsed = parseFloat(setting);
                        if (isNaN(parsed)) {
                            console.log("try global variable", setting);
                            setting = eval(setting); //"PixelMagic."
                        } else {
                            setting = parsed;
                        }
                    } else if (setting == null) {
                    } else {
                        console.log("conversion missing");
                    }
                }
                setProp(object, _, setting);
            }
        });
    }
}