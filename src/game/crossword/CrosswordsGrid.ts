import { Point } from "pixi.js";
import { ContainerBase } from "../../lib/graphics/ContainerBase";
import { CrosswordCell, Direction } from "./CrosswordCell";
import { CrosswordDefinition } from "./CrosswordDefinition";


export class CrosswordsGrid extends ContainerBase {

    public solutionCells: CrosswordCell[] = [];

    constructor(private _crosswordDefinition: CrosswordDefinition, cellSize: Point = new Point(64, 64), cellGap: number = 8) {
        super();

        const bounds = this._crosswordDefinition.bounds.clone();
        bounds.width -= bounds.x;
        bounds.x = 0;
        bounds.height -= bounds.y;
        bounds.y = 0;

        const grid: (CrosswordCell | null)[][] = [];
        //console.log(bounds);
        for (let i = 0; i < bounds.width; i++) {
            const innerArray: (CrosswordCell | null)[] = [];
            for (let u = 0; u < bounds.height; u++) {
                innerArray.push(null);
            }
            grid.push(innerArray);
        }

        this._crosswordDefinition.words.forEach(currentWord => {
            const wordPosition = new Point(currentWord.startX - (currentWord.isHorizontal ? 1 : 0) 
                - this._crosswordDefinition.bounds.x, currentWord.startY - (!currentWord.isHorizontal ? 1 : 0) - this._crosswordDefinition.bounds.y);
            const crosswordImageCell = new CrosswordCell(currentWord.word.word, currentWord.imagePath, cellSize, currentWord.isHorizontal ? Direction.horizontal : Direction.vertical);
            crosswordImageCell.position = new Point(wordPosition.x * (cellSize.x + cellGap), wordPosition.y * (cellSize.y + cellGap));
            grid[wordPosition.x][wordPosition.y] = crosswordImageCell;
            this.addChild(crosswordImageCell);

            currentWord.word.word.split("").forEach((currentLetter, u) => {
                const letterPosition = new Point(wordPosition.x + (currentWord.isHorizontal ? u + 1 : 0), wordPosition.y + (!currentWord.isHorizontal ? u + 1 : 0));
                if (!currentLetter)
                    return;
                const gridCell = grid[letterPosition.x][letterPosition.y];
                if (gridCell != null) {
                    currentWord.cells.push(gridCell);
                    gridCell.words.push(currentWord);
                    return;
                }
                const crosswordLetterCell = new CrosswordCell(currentLetter, undefined, cellSize);
                crosswordLetterCell.position = new Point(letterPosition.x * (cellSize.x + cellGap), letterPosition.y * (cellSize.y + cellGap));
                currentWord.cells.push(crosswordLetterCell);
                crosswordLetterCell.words.push(currentWord);
                grid[letterPosition.x][letterPosition.y] = crosswordLetterCell;
                this.addChild(crosswordLetterCell);
                this.solutionCells.push(crosswordLetterCell);
            });
        });
    }
}
