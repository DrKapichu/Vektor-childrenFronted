import { Howl } from "howler";

export type AudioCategory = "fx" | "voice" | "bg";

export interface IAudioManager {
    play(idOrFile: string, options?: { pitch?: number, volume?: number, category?: AudioCategory}): Promise<void>;
    stopAll(category: AudioCategory): void;
}

export class Sound {
}

export class WrappingAudioManager implements IAudioManager {
    private inner: IAudioManager;
    constructor() {
        this.inner = new AudioMgr();
    }

    get useHtml5() {
        return this.inner instanceof LegacyAudioManager;
    }
    set useHtml5(value: boolean) {
        if (value) {
            this.inner = new LegacyAudioManager();
        } else {
            this.inner = AudioMgr.i;
        }
    }

    play(idOrFile: string, options?: { pitch?: number; volume?: number; category?: AudioCategory; }): Promise<void> {
        return this.inner.play(idOrFile, options);
    }
    stopAll(category: AudioCategory): void {
        return this.inner.stopAll(category);
    }
}

export class HowlerAudioManager implements IAudioManager {
    html5Audio: boolean = true;

    play(idOrFile: string, options?: { pitch?: number; volume?: number; category?: AudioCategory; }): Promise<void> {
        idOrFile = AudioMgr.resolveIdOrFile(idOrFile, options?.category);
        if (idOrFile.indexOf("//") < 0) {
            if (idOrFile.indexOf("/") != 0) {
                idOrFile = `/${idOrFile}`;
            }
        }
        const sound = new Howl({
            src: [idOrFile],
            volume: options?.volume,
            html5: this.html5Audio
        });

        const promise = new Promise<void>((res, rej) => {
            sound.on("end", () => {
                res();
            });
            sound.on("loaderror", (id, err)  => { console.log("loaderror", err, idOrFile); rej(err); });
            sound.on("playerror", (id, err) => { console.log("playerror", err, idOrFile); rej(err); });

            sound.play();
        });
        return promise;
    }

    stopAll(category: AudioCategory): void {
    }
}

export class LegacyAudioManager implements IAudioManager {
    stopAll(category: AudioCategory): void {
    }

    play(idOrFile: string, options?: { pitch?: number; volume?: number; category?: AudioCategory; }): Promise<void> {
        idOrFile = AudioMgr.resolveIdOrFile(idOrFile, options?.category);
        const audio = new Audio(idOrFile);
        if (options?.volume) {
            audio.volume = options.volume;
        }
        const promise = new Promise<void>((res, rej) => {
            // console.log("html5 snd", idOrFile);
            audio.addEventListener('ended', () => {
                res();
            }, false);
            audio.play();
        });
        return promise;
    }
}

export class AudioMgr implements IAudioManager {
    private static _instance: AudioMgr;
    public static get i() { return AudioMgr._instance; }

    private ctx?: AudioContext;
    private preloaded: Map<string, AudioBuffer>;

    constructor() {
        if (AudioMgr._instance) {
            console.error("Audio singleton - why reinitialied?"); //throw new Error("Audio singleton");
        } else {
            AudioMgr._instance = this;
        }

        this.preloaded = new Map<string, AudioBuffer>();
    }

    private get context() {
        if (this.ctx) return this.ctx;
        try {
            this.ctx = new AudioContext();
            return this.ctx;
        } catch (err) {
            console.warn("No ctx", err);
            return null;
        }
    }

    stopAll(category: AudioCategory) {
        // TODO:
    }

    play(idOrFile: string, options?: { pitch?: number, volume?: number, category?: AudioCategory}) {
        return new Promise<void>((res, rej) => {
            this.playNode(idOrFile, options).then(node => {
                if (!node) {
                    console.warn("play", idOrFile);
                    rej();
                } else {
                    node.onended = () => res();
                }
            }, rej => {});
        });
    }

    public static resolveIdOrFile(idOrFile: string, category?: string) {
        const lang = "sv-SE";
        if (idOrFile.indexOf("/") < 0) {
            idOrFile = `assets/sound/${category}${(category == "voice" ? `/${lang}` : "")}/${idOrFile}`;
        }
        if (idOrFile.indexOf(".") < 0)
            idOrFile = `${idOrFile}.mp3`;
        return idOrFile;
    }

    private async playNode(idOrFile: string, options?: { pitch?: number, volume?: number, category?: AudioCategory}) {
        const ctx = this.context;
        if (!ctx) {
            console.warn("no context");
            return null;
        }

        idOrFile = AudioMgr.resolveIdOrFile(idOrFile, options?.category);

        const buf = await this.getOrFetch(idOrFile);
        if (!buf) {
            console.warn("no buffer");
            return null;
        }
        const playSound = ctx.createBufferSource();
        // console.log("options", options);
        if (options) {
            if (options.pitch != null) {
                playSound.playbackRate.value = options.pitch;
            }
            if (options.volume != null) {
                // TOOO: create volume node
                //playSound.
            }
        }
        playSound.buffer = buf;
        playSound.connect(ctx.destination);
        playSound.start(ctx.currentTime);
        return playSound;
    }

    private async getOrFetch(idOrFile: string, keep: boolean = false) {
        if (!this.ctx) throw new Error("No ctx");
        const found = this.preloaded.get(idOrFile);
        if (found) return found;
        try {
            const response = await fetch(idOrFile);
            const buf = await response.arrayBuffer();
            const decoded = await this.ctx.decodeAudioData(buf);
            if (keep) {
                this.preloaded.set(idOrFile, decoded);
            }
            return decoded;    
        } catch (err) {
            console.warn("", idOrFile, err);
            return null;
        }
    }
}
