import { TextStyle } from "pixi.js";

export class Styles {
    // static font_AssignmentNumberWhite:PIXI.TextStyle = {font: "48px Oswald Light", fill:"white"};
    static general = { font: new TextStyle({fontFamily: "Oswald Light", fontSize: "32px ", fill: "white"})};
    static numberline = { color: 0x808080, font: new TextStyle({fontFamily: "Oswald Light", fontSize: "32px ", fill: "white"})};
    static assignment = {
        font: new TextStyle({ fontFamily: "Oswald Light", fontSize: "48px", fill: "white"}),
        fontWhite: new TextStyle({fontFamily: "Oswald Light", fontSize: "48px", fill:"white"})};
    static helpLine = { color: 0xffffff, alpha: 1, lowStepAlpha: 0.2 };
}
