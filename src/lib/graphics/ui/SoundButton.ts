import { Container, Texture } from "pixi.js";
import { BitmapButton } from "./BitmapButton";
import { ServiceProvider } from "../../../logiclib/serviceProvider";
import { BehaviorBase } from "../behaviors/BehaviorBase";
import { ClickableBehavior } from "../behaviors/ClickableBehavior";

export class SoundButton extends BitmapButton {
    public soundfile: string = "";
    public getSoundFile?: () => string | undefined | null;
    private bh: SoundButtonBehavior;
    constructor(standardTexture: Texture | string, overTexture?: Texture | string, downTexture?: Texture | string, disabledTexture?: Texture | string,
            disableAfterClick = false) {
        super(standardTexture, overTexture, downTexture, disabledTexture, disableAfterClick);

        this.bh = new SoundButtonBehavior(this, () => (this.getSoundFile ? this.getSoundFile() : null) || this.soundfile);
    }

    play() {
        this.bh.play();
    }
    dispose(): void {
        this.bh?.dispose();
        super.dispose();
    }
}

export class SoundButtonBehavior extends BehaviorBase {
    public soundfile: string = "";

    private clickBh: ClickableBehavior;
    constructor(parent: Container, private getSoundFile?: () => string | undefined | null) {
        super(parent);
        this.clickBh = new ClickableBehavior(parent, parent);

        this.clickBh.clicked.add(() => this.play());
    }

    play() {
        const file = this.getSoundFile == null ? this.soundfile : this.getSoundFile();
        if (!file) return;
        this.parent.tint = Number("#8888ff".replace("#", "0x"));
        //tweener = Tweener.addTween(this.soundButton, { tint: Number("#ff0000"), time: 100 });
        ServiceProvider.instance.audio.play(file, { category: "voice" }).then(() => {
            this.parent.tint = Number("#ffffff".replace("#", "0x"));
        });
    }

    dispose(): void {
        super.dispose();
        this.clickBh.dispose();
    }
}