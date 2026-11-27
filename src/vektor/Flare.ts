import { ContainerBase } from "../lib/graphics/ContainerBase";
import { SimpleBitmap } from "../lib/graphics/SimpleBitmap";

export class Flare extends ContainerBase {
    public baseFlare: SimpleBitmap;
    public sunBeams?: SimpleBitmap;
    public beams: SimpleBitmap[] = [];

    constructor(
        private baseSize = 80,
        private baseColor = "green",
        private useSunBeams = true,
        private sunBeamsSize = 80,
        private sunBeamsAlpha = 0.9,
        private numBeams = 0,
        private beamLengthMin = 80,
        private beamLengthMax = 70,
        private beamAlphaMin = 1,
        private beamAlphaMax = 1,
        private beamRotationVariation = 0
    ) {
        super();
        this.baseFlare = new SimpleBitmap("flare_"+this.baseColor+"01.png");
        this.baseFlare.centerRegistrationPoint();
        // this.baseFlare.anchor.x = 0.5;
        // this.baseFlare.anchor.y = 0.5;
        this.baseFlare.width = this.baseSize * 2;
        this.baseFlare.height = this.baseSize * 2;
        this.baseFlare.blendMode = "add";
        this.addChild(this.baseFlare);

        if (this.useSunBeams){
            this.sunBeams = new SimpleBitmap("flare_star01.png");
            this.sunBeams.centerRegistrationPoint();
            // this.sunBeams.anchor.x = 0.5;
            // this.sunBeams.anchor.y = 0.5;
            this.sunBeams.width = this.sunBeamsSize * 2;
            this.sunBeams.height = this.sunBeamsSize * 2;
            this.sunBeams.alpha = this.sunBeamsAlpha;
            this.sunBeams.blendMode = "add";
            this.addChild(this.sunBeams);
        }

        if (this.numBeams > 0) {
            this.beams = [];
            const rotationFactor = 2 * Math.PI / this.numBeams;
            for (let i = 0; i < this.numBeams; i++) {
                const iBeam = new SimpleBitmap("flare_star01.png");
                iBeam.anchor.x = 1;
                iBeam.anchor.y = 0.5;
                iBeam.width = 2 * (this.beamLengthMin + Math.random() * (this.beamLengthMax - this.beamLengthMin));
                iBeam.height = 4;
                iBeam.alpha = this.beamAlphaMin + Math.random() * (this.beamAlphaMax - this.beamAlphaMin);
                iBeam.blendMode = "add";
                iBeam.rotation = rotationFactor * i - Math.random() * (this.beamRotationVariation * rotationFactor);
                this.addChild(iBeam);
                this.beams.push(iBeam);
            }
        }
    }

    public dispose (){
        super.dispose();
        // this.beams=null;
        // this.sunBeams=null;
        // this.baseFlare=null;
    }
}