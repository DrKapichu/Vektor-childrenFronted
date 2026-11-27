import { Container } from "pixi.js";
import { Tweener } from "../lib/Tweener";

export class AnimationEffectX {
    constructor(private target: Container, private type = "POP") {
        if (this.type == "POP") {
            const bounds = this.target.getLocalBounds();
            const endX = this.target.position.x;
            const endY = this.target.position.y;
            const endScale = 1;

            this.target.position.x += (bounds.width * 0.5 + bounds.x * 0.5 - this.target.pivot.x) * 0.6;
            this.target.position.y += (bounds.height * 0.5 + bounds.y * 0.5 - this.target.pivot.y) * 0.6;
            this.target.scale.x = 0.6;
            this.target.scale.y = 0.6;

            Tweener.addTween(this.target.position, { time: 0.4, transition: "easeOutElastic", x: endX, y: endY });
            Tweener.addTween(this.target.scale, {
                time: 0.4,
                transition: "easeOutElastic",
                x: endScale,
                y: endScale,
                onComplete: () => this.dispose()
            });
        }
    }
    
    dispose() { }
}
