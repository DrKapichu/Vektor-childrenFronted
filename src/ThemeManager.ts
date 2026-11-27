import { Rectangle } from "pixi.js";
import { ProgressBar } from "./ui/ProgressBar";
import { ThemeButton } from "./ui/ThemeButton";
import { BitmapButton } from "./lib/graphics/ui/BitmapButton";

export interface DialogConfig {
    backgroundName: string; // = "magicalDialogBg.psd"; //dialogFrame01.png"
    backgroundScale9Rect: Rectangle; // = new Rectangle(100, 100, 1, 1);
    backgroundScale: number; // = 1;
    buffer: number; // = 10;
}
export interface ButtonConfig {
    disableAfterClick?: boolean;
    size?: "small" | "medium";
    icon?: string;
}
export interface Theme {
    get assets(): string[];
    getFontsToLoad(): { alias: string, src: string }[];
    getHalfScreenProgressVisualizer(): Function;
    getFullScreenProgressVisualizer(): Function;
    getAssessmentProgressVisualizer(): Function;

    showMapButton: boolean;
    get stageSize(): {x: number, y: number};

    load(data?: any): void;

    createProgressBar(width?: number, height?: number, min?: number, max?: number, startValue?: number ): ProgressBar;
    createButton(textOrTextId: string, config?: ButtonConfig): BitmapButton;

    get dialogConfig(): DialogConfig;
}

class DefaultTheme implements Theme {
    createProgressBar(width?: number, height?: number, min?: number, max?: number, startValue?: number): ProgressBar {
        return new ProgressBar(width, height, min, max, startValue, "buttonFrame01.png",
            new Rectangle(14, 14, 1, 1), "progressBarBackground.png", new Rectangle(14, 14, 1, 1), 2, 0, 1);
    }
    createButton(textOrTextId: string, config?: ButtonConfig) {
        return new ThemeButton(textOrTextId, config?.disableAfterClick, config?.size);
    }
    
    get assets() { return []; }
    getFontsToLoad() { return []; }
    getHalfScreenProgressVisualizer(): Function { throw new Error("Method not implemented."); }
    getFullScreenProgressVisualizer(): Function { throw new Error("Method not implemented."); }
    getAssessmentProgressVisualizer(): Function { throw new Error("Method not implemented."); }
    // get progressBar() { return  "magic_progressbar.psd"; }
    // progressBarRect = new Rectangle(9, 10, 6, 7);
    // progressBackground = "magic_inset_progress_background.psd";
    // progressBackgroundRect = new Rectangle(9, 10, 13, 7);
    // progressBarScale = 2;

    get stageSize() { return { x: 1024, y: 768 }; }
    showMapButton = false;
    load(data?: any) {}

    get dialogConfig() {
        return {
            backgroundName: "dialogFrame01.png", //"magicalDialogBg.psd
            backgroundScale9Rect: new Rectangle(100, 100, 1, 1),
            backgroundScale: 1,
            buffer: 10
        }
    }
}

export class ThemeManager {
    static theme: Theme = new DefaultTheme();
}
