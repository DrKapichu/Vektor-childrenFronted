import { Graphics } from "pixi.js";
import { DragDropManager } from "./lib/graphics/behaviors/DragDropManager";
import { DraggableBehavior } from "./lib/graphics/behaviors/DraggableBehavior";
import { DropAreaBehavior } from "./lib/graphics/behaviors/DropAreaBehavior";
import { ContainerBase } from "./lib/graphics/ContainerBase";

class DropArea extends ContainerBase {
    constructor() {
        super();
        const gfx = new Graphics();
        gfx.fill({ color: "0xff0000" });
        gfx.rect(0, 0, 200, 100);
        gfx.fill();
        this.addChild(gfx);
        const dropAreaComponent = new DropAreaBehavior(this);
		dropAreaComponent.dropRadius = 30;
    }
    get dropAreaComponent() { return this._components.getComponentsOfTypeName("DropAreaBehavior")[0] as DropAreaBehavior; }
}
class DragItem extends ContainerBase {
    constructor() {
        super();
        const gfx = new Graphics();
        gfx.fill({ color: "0x00ff00" });
        gfx.circle(0, 0, 50);
        gfx.fill();
        this.addChild(gfx);

        const dropAreaComponent = new DraggableBehavior(this, this);
    }
    get draggableComponent() { return this._components.getComponentsOfTypeName("DraggableBehavior")[0] as DraggableBehavior; }
}

class DropTest extends ContainerBase {
    constructor() {
        super();
        const mgr = new DragDropManager(this);
        mgr.contentUpdated.add(args => console.log("upd", args));
        mgr.filled.add(mgr => console.log("filled", mgr));

        const dropArea = new DropArea();
        this.addChild(dropArea);

        const item = new DragItem();
        item.x = 600;
        this.addChild(item);
        
        mgr.addDropArea(dropArea.dropAreaComponent);
        mgr.addDraggable(item.draggableComponent);
    }
}

export class Tests {
    createDragDrop() {
        return new DropTest();
    }

    abc() {
        // const npCreator = new NPalsBarCreatorNew();
        // const bar = npCreator.create(3, false, false, 5, "COLORS/BARS");
        // const tx = SceneGraph.snapShotWithRenderer(null, bar);
        // const sp = new SimpleBitmap(tx);
        // sp.position = { x: 100, y: 100 };
        // sceneGraphRoot.addChild(sp);
        
        // const tmp = new InterStimuliLevelMeter(200, 20, 3, 4, 5, 4.5, false);
        // const tmp = new HealthBar(200, 0, 1, 0.5);
        // tmp.position = new Point(300, 300);
        // sceneGraphRoot.addChild(tmp);
        
        // const nlProb = `[[8.0],8.0,[0.0,10.0,1.0,false,1.0,0.0,0.0,"5"],[0,0,false,""]]`;
        // const line = new ProblemNumberline(new StimuliAndSolution({ stimuli: new IStimuli({ problemString: nlProb, type: "" })}));
        // line.x = 10;
        // line.y = 300;
        // sceneGraphRoot.addChild(line);

        // const dialog = new DialogAlert({ title: "Quit?", text: "Do you really want to quit?", buttonText: "close" });
        // sceneGraphRoot.addChild(dialog);
        
        // const tmp = new AttackAnimationProjectile(hero, b);
        // const tmp = new CharacterCreateDialog(() => {}) // CharacterModDialog
        // const tmp = new ThemeButton("Hello", false);
        // const tmp = ThemeButton.createThemedText("magicalButtonBg1.psd", "hello");
        // tmp.position = { x: 200, y: 200 };
        // const tmp = new 
        // sceneGraphRoot.addChild(tmp);
        // console.log("asdsad", SceneGraph.debugTree(tmp));
        
        // const tmp = new HeroCharacter();
        // sceneGraphRoot.addChild(tmp);
        // console.log("q2", SceneGraph.debugTree(tmp));
        
        // const x = new SimpleBitmap("island_forestRed2.psd");
        // x.position = { x: 800, y: 500};
        // sceneGraphRoot.addChild(x);
        // const bg = new Sprite9(undefined, DialogBase.defaultBackgroundName, new Point(300, 200), DialogBase.defaultBackgroundScale9Rect);
        // sceneGraphRoot.addChild(bg);
        
        // const style = new TextStyle({fontFamily:"Oswald Regular", fontSize: "18px", fill:"black"}); // Styles.font_ui_title
        // const title = new SimpleText("HELLO!!!", style, true, 300);
        // sceneGraphRoot.addChild(title);
        
    }
}