import { Logger } from "./Logger";
import { Assets, Spritesheet } from "pixi.js";

export type AssetDef = string | AssetLoadInfo;
export interface AssetLoadInfo { type: string, path: string, id: string };
export interface AssetLoadedInfo extends AssetLoadInfo {
    data: any;
}

export interface PreloadOptions {
    debug?: boolean;
    timeoutMs?: number;
    throwOnError?: boolean;
}

export class AssetLoader {
    private static loaded = new Map<string, AssetLoadedInfo>();
    private static inFlight = new Map<string, Promise<void>>();
    private static basePath = "assets/"; //public/

    static getPath(path: string) {
        return AssetLoader.basePath + path;
    }

    static has(name: string): boolean {
        return AssetLoader.loaded.has(name);
    }

    private static getUrl(path: string): string {
        if (["effects/", "battle/", "environments/", "hero/", "intro/", "map/", "monsters/", "outro/", "ui/magicalUIAssets"]
            .some(o => path.indexOf(`${o}`) === 0))
            path = `magical/${path}`;
        return `${AssetLoader.basePath}${path}`;
    }

    private static async fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} loading ${url}`);
            }
            return response;
        } finally {
            clearTimeout(timer);
        }
    }

    private static withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
        if (timeoutMs <= 0) return promise;
        return new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`Timeout after ${timeoutMs}ms loading ${label}`)), timeoutMs);
            promise.then(
                val => { clearTimeout(timer); resolve(val); },
                err => { clearTimeout(timer); reject(err); }
            );
        });
    }

    static async preload(assets: AssetDef[], debugOrOptions: boolean | PreloadOptions = false) {
        const opts: PreloadOptions = typeof debugOrOptions === "boolean"
            ? { debug: debugOrOptions }
            : debugOrOptions;
        const debug = opts.debug ?? false;
        const timeoutMs = opts.timeoutMs ?? 15000;
        const throwOnError = opts.throwOnError ?? false;

        const getIdFromPath = (path: string) => path.split('/').splice(-1, 1)[0].split('.')[0];
        const rawInfos = assets.map(o => typeof o === "string" ? { type: "", path: o, id: getIdFromPath(o) } : o);

        // Deduplicate within this batch by id, and wait on any already in-flight loads
        const pendingPromises: Promise<void>[] = [];
        const assetInfos: AssetLoadInfo[] = [];
        const seenInBatch = new Set<string>();

        for (const info of rawInfos) {
            if (AssetLoader.loaded.has(info.id) || seenInBatch.has(info.id)) {
                continue;
            }
            seenInBatch.add(info.id);
            const existingFlight = AssetLoader.inFlight.get(info.id);
            if (existingFlight) {
                pendingPromises.push(existingFlight);
            } else {
                assetInfos.push(info);
            }
        }

        if (assetInfos.length === 0) {
            if (pendingPromises.length > 0) {
                await Promise.all(pendingPromises);
            }
            return;
        }

        if (debug) console.log("AssetLoader assetInfos to load", assetInfos);

        const isData = (asset: AssetLoadInfo) => asset.type === "data" || asset.path.endsWith(".json");
        const nonDataAssets = assetInfos.filter(o => !isData(o));
        const dataAssets = assetInfos.filter(isData);
        const errors: unknown[] = [];

        const trackInFlight = (ids: string[], work: Promise<void>): Promise<void> => {
            for (const id of ids) {
                AssetLoader.inFlight.set(id, work);
            }
            return work.finally(() => {
                for (const id of ids) {
                    if (AssetLoader.inFlight.get(id) === work) {
                        AssetLoader.inFlight.delete(id);
                    }
                }
            });
        };

        // 1. Load non-data assets (images/textures) in parallel
        const nonDataPromise = Promise.all(nonDataAssets.map(asset => {
            const url = AssetLoader.getUrl(asset.path);
            const p = (async () => {
                try {
                    const result = await AssetLoader.withTimeout(Assets.load(url), timeoutMs, url);
                    AssetLoader.loaded.set(asset.id, { data: result, ...asset });
                } catch (err) {
                    console.error("AssetLoader: Assets.load error", url, err);
                    errors.push(err);
                }
            })();
            return trackInFlight([asset.id], p);
        }));

        // 2. Fetch data/JSON assets in parallel
        const texturePacks: { json: any, path: string, id: string }[] = [];
        const dataPromise = Promise.all(dataAssets.map(asset => {
            const url = AssetLoader.getUrl(asset.path);
            const p = (async () => {
                try {
                    const result = await AssetLoader.fetchWithTimeout(url, timeoutMs);
                    const json = await result.json();
                    if (debug) console.log("AssetLoader: json", json);
                    const isTexturePack = json?.meta?.app?.indexOf("http://www.codeandweb.com/texturepacker") >= 0;
                    if (isTexturePack) {
                        texturePacks.push({ json, path: asset.path, id: asset.id });
                    } else {
                        AssetLoader.loaded.set(asset.id, { data: json, ...asset });
                    }
                } catch (err) {
                    console.error("AssetLoader: data load failed", url, asset, err);
                    errors.push(err);
                }
            })();
            return trackInFlight([asset.id], p);
        }));

        await Promise.all([nonDataPromise, dataPromise, ...pendingPromises]);

        // 3. Load and parse texture packs in parallel
        if (texturePacks.length > 0) {
            await Promise.all(texturePacks.map(pack => {
                const p = (async () => {
                    try {
                        let texture = AssetLoader.loaded.get(pack.json.meta.image)?.data;
                        if (texture === undefined) {
                            const path = pack.path.split('/').slice(0, -1).join('/');
                            const prefix = path ? `${path}/` : "";
                            const url = AssetLoader.getUrl(`${prefix}${pack.json.meta.image}`);
                            texture = await AssetLoader.withTimeout(Assets.load(url), timeoutMs, url);
                            if (!texture) {
                                console.error("AssetLoader: tx not found", url, pack.json.meta);
                                return;
                            }
                        }
                        const sps = new Spritesheet(texture, pack.json);
                        await sps.parse();
                        if (debug) console.log("AssetLoader: pack", sps.textures);
                        for (const k of Object.keys(sps.textures)) {
                            AssetLoader.loaded.set(k, { data: sps.textures[k], id: k, path: pack.path, type: "texture" });
                        }
                        // Also mark the pack id as loaded so subsequent preload calls skip re-fetching the JSON
                        AssetLoader.loaded.set(pack.id, { data: sps, id: pack.id, path: pack.path, type: "spritesheet" });
                    } catch (err) {
                        console.error("AssetLoader: spritesheet load failed", pack.path, err);
                        errors.push(err);
                    }
                })();
                return trackInFlight([pack.id], p);
            }));
        }

        if (throwOnError && errors.length > 0) {
            throw errors[0];
        }
    }

    static async getAssetAsync(name: string) {
        const found = AssetLoader.getAsset(name);
        if (found !== undefined) return found;
        return null;

        // if (name.endsWith(".psd")) {
        //     const result = await fetch(`${AssetLoader.basePath}${name}`);

        //     // const sheet = new Spritesheet(texture, spritesheetData);
        //     // await sheet.parse();
        // }
        // const result = await fetch(`${AssetLoader.basePath}${name}`);
        // AssetLoader.loaded.set(name, null);
        // console.log("res", result);
        // if (result.ok) {
        //     //AssetLoader.loaded.set(name)
        // }
    }

    static getAssetOrThrow(name: string) {
        const found = this.getAsset(name);
        if (found == null) throw new Error(`Assetloader: Not found: ${name}`);
        return found;
    }

    static getAsset(name: string) {
        let found = AssetLoader.loaded.get(name);
        if (found !== undefined) return found;

        if (name.indexOf("/")) {
            const tmp = name.split("/");
            name = tmp[tmp.length - 1];
        }

        found = AssetLoader.loaded.get(name);
        if (found !== undefined) return found;

        const split = name.split(".");
        if (split.length > 1) {
            found = AssetLoader.loaded.get(split[0]);
            if (found) {
                // console.log(`Assetloader: found with ${split[0]} (argument: ${name})`);
                return found;
            }
            // const first = name.slice(0, 3);
            // console.log(`similar to ${name} (${split[0]})`, Array.from(AssetLoader.loaded.keys()).filter(o => o.startsWith(first)));
        }
        
        //throw new Error(`Assetloader: Not found: ${name}`);
        const asArr = Array.from(AssetLoader.loaded.keys());
        console.warn("Assetloader: not found", name, asArr.filter(o => o.indexOf(split[0]) >= 0), asArr);
        return found;
    }

    static unload(path: string | string[]) {
        if (typeof path === "string") {
            path = [path];
        }
        for (const p of path) {
            // const a = this.getAsset(p)
            // if (a) Assets.unload(a);
            Assets.unload(this.getPath(p));
        }
    }
}
