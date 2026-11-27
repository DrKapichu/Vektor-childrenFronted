export class Console {

    static historyElement?: HTMLTextAreaElement;
    static write(...args: any[]) {
        this.writeInternal(this.init())
    }

    private static writeInternal(textArea: HTMLTextAreaElement, ...args: any[]) {
        textArea.textContent = args.map(o => `${o}`).join(", ");
    }

    static init() {
        if (!this.historyElement) {
            this.historyElement = document.createElement("textarea");
            document.body.appendChild(this.historyElement);
            this.writeInternal(this.historyElement, "hello");
        }
        return this.historyElement;
    }
}
