import { Bounds, Container, Point, Rectangle } from "pixi.js";

export class Trigonometry {
    static localToGlobal(space: Container, point?: Point) {
        if (!point) point = new Point(0, 0);
        if (space.parent == null) return point;
        const position = new Point(
            (point.x * space.parent.worldTransform.a) + space.worldTransform.tx, 
            (point.y * space.parent.worldTransform.d) + space.worldTransform.ty);
        return position;
    }
    static globalToLocal(space: Container, point?: Point) {
        if (!point) point = new Point(0, 0);
        if (space.parent == null) return point;
        const position = new Point(
            (point.x - space.worldTransform.tx) / space.parent.worldTransform.a,
            (point.y - space.worldTransform.ty) / space.parent.worldTransform.d);
        return position;
    }
    static calcDistance(x: number, y: number) { return Math.sqrt(x * x + y * y); }
    static distance(a: Point, b: Point) { return Trigonometry.calcDistance(a.x - b.x, a.y - b.y);}
    static normalized(point: Point, size = 1) {
        const magnitude = Math.sqrt(point.x * point.x + point.y * point.y);
        const scale = size / magnitude;
        return new Point(point.x * scale, point.y * scale);
    }
    static radToVector(angleRad: number, scalar: number = 1) {
        return new Point(Math.cos(angleRad) * scalar, Math.sin(angleRad) * scalar);
    }

    static angleToVector(angleDegrees: number, scalar: number = 1) {
        const t_rad = Math.PI * angleDegrees / 180;
        return new Point(Math.cos(t_rad) * scalar, Math.sin(t_rad) * scalar);
    }
    static getInRect(rct: {x: number, y: number, width: number, height: number}, x: number, y: number) {
        return new Point(rct.x + rct.width * x, rct.y + rct.height * y);
    }
    static magnitude(pt: Point) {
        return Math.sqrt(pt.x * pt.x + pt.y * pt.y);
    }
    static degreeToRadian(degree: number) { return degree * (Math.PI / 180.0); }
}


export class RectangleUtils {
    static center(r1: Rectangle, inside: Rectangle | Point | { x: number, y: number}, offsetFactor?: Point) {
        // let insideSize = inside instanceof Rectangle
        //     ? RectangleUtils.size(inside) // .getPoint
        //     : inside; //new Point(inside.x / 2, inside.y / 2);
        const insideAsRect = inside instanceof Rectangle ? inside : new Rectangle(0, 0, inside.x, inside.y);
        const offX = (insideAsRect.width - r1.width) / 2;
        const offY = (insideAsRect.height - r1.height) / 2;
        return new Rectangle(insideAsRect.x + offX, insideAsRect.y + offY, insideAsRect.width - offX, insideAsRect.height - offY);
    }

    static area(r1: Rectangle | Bounds) { return r1.width * r1.height; }

    static size(r: Rectangle | Bounds) {
        if (r instanceof Bounds)
            r = r.rectangle;
         return new Point(r.width, r.height);
    }

    static getPoint(r: Rectangle | Bounds, relative: { x: number, y: number} = { x: 0.5, y: 0.5} ) {
        return { x: r.left + relative.x * r.width, y: r.top + relative.y * r.height };
    }

    static intersect(r1: Rectangle | Bounds, r2: Rectangle | Bounds): Rectangle | undefined {
        if (r1 instanceof Bounds) r1 = r1.rectangle;
        if (r2 instanceof Bounds) r2 = r2.rectangle;

        const l = Math.max(r1.left, r2.left);
        const r = Math.min(r1.right, r2.right);
        const t = Math.max(r1.top, r2.top);
        const b = Math.min(r1.bottom, r2.bottom);

        if (l > r || t > b) return undefined;
        return new Rectangle(l, t, r - l, b - t);
    }
    static fitInRect(object: Container, rect: Rectangle | Bounds, options: "FIT" | "SIZE_DOWN" | "SIZE_UP" | "CENTER" = "FIT") {
        const bounds = object.getLocalBounds();
        let scale = 1;
        if (options == "FIT")
            scale = Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y));
        else if (options == "SIZE_DOWN")
            scale = Math.min(1, Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y)));
        else if (options == "SIZE_UP")
            scale = Math.max(1, Math.min(rect.width / (bounds.width - bounds.x), rect.height / (bounds.height - bounds.y)));
        else if (options == "CENTER")
            scale = 1;
        object.scale = new Point(scale, scale);
        object.position = new Point(rect.x + (rect.width - object.width) / 2, rect.y + (rect.height - object.height) / 2);
    }
    static multiplyReturn(rect: Rectangle | Bounds, scalar: number | { x: number, y: number}) {
        if (typeof scalar === "number")
            scalar = { x: scalar, y: scalar };
        return rect instanceof Rectangle 
            ? new Rectangle(rect.x * scalar.x, rect.y * scalar.y, rect.width * scalar.x, rect.height * scalar.y)
            : new Bounds(rect.minX * scalar.x, rect.minY * scalar.y, rect.maxX * scalar.x, rect.maxY * scalar.y);
    }
    static expand(rect: Rectangle | Bounds, by: number | Rectangle) {
        if (typeof by === "number") {
            rect.x -= by;
            rect.y -= by;
            rect.width += by * 2;
            rect.height += by * 2;
        } else if (by instanceof Rectangle) {
            rect.x += by.x;
            rect.y += by.y;
            rect.width += by.width - by.x;
            rect.height += by.width - by.y;
        }
    }
}
