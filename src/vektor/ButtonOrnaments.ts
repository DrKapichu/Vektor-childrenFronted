import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";
import { BitmapButton } from "../lib/graphics/ui/BitmapButton";

export class ButtonOrnaments {
    static apply(button: BitmapButton) {
    // constructor(button: BitmapButton) {
        const bounds = button.getLocalBounds();
        const buffer = 15;
        const left = new SimpleBitmap("magic_ornament01.psd");
        left.x = bounds.x - left.width - buffer;
        left.y = 10;
        button.addChild(left);

        const right = new SimpleBitmap("magic_ornament01.psd");
        right.x = bounds.x + bounds.width + right.width + buffer;
        right.y = left.y;
        right.scale.x = -1;
        button.addChild(right);
    }
}
