import { Logger } from "./Logger";
import { Assets, Spritesheet } from "pixi.js";

export type AssetDef = string | AssetLoadInfo;
export interface AssetLoadInfo { type: string, path: string, id: string };
export interface AssetLoadedInfo extends AssetLoadInfo {
    data: any;
}

export class AssetLoader {
    private static loaded = new Map<string, AssetLoadedInfo>();
    private static basePath = "assets/"; //public/
    private static processedIds: string[] = [];

    // static load() {
    // }
    static getPath(path: string) {
        return AssetLoader.basePath + path;
    }

    static async preload(assets: AssetDef[], debug = false) {
        const getIdFromPath = (path: string) => path.split('/').splice(-1, 1)[0].split('.')[0];
        let assetInfos = assets.map(o => typeof o === "string" ? { type: "", path: o, id: getIdFromPath(o) } : o);

        const getLogVerbose = (path: string) => debug; //path.indexOf("effectAssets") >= 0;

        // TODO: check if we have set as unavailable - if so (and the path is different now) we should allow to retry
        assetInfos = assetInfos.filter(o => AssetLoader.processedIds.indexOf(o.id) < 0);
        AssetLoader.processedIds = AssetLoader.processedIds.concat(assetInfos.map(o => o.id));
        assetInfos = assetInfos.filter(o => AssetLoader.loaded.has(o.id) == false);
        // console.log("AssetLoader: to load", assetInfos);

        if (debug) console.log("AssetLoader assetInfos to load", assetInfos);

        const getUrl = (path: string) => {
            if (["effects/", "battle/", "environments/", "hero/", "intro/", "map/", "monsters/", "outro/", "ui/magicalUIAssets"]
                .some(o => path.indexOf(`${o}`) === 0))
                path = `magical/${path}`;
            return `${AssetLoader.basePath}${path}`;
        }

        const isData = (asset: AssetLoadInfo) => asset.type === "data" || asset.path.endsWith(".json");
        // load non-data first
        const nonDataAssets = assetInfos.filter(o => isData(o) == false);
        if (debug) console.log("not data assets", nonDataAssets);
        for (let asset of nonDataAssets) {
            try {
                // console.log("ok, load", getUrl(asset.path), asset);
                const result = await Assets.load(getUrl(asset.path));
                // console.log("Assets.load result", asset.id, getUrl(asset.path), result);
                AssetLoader.loaded.set(asset.id, { data: result, ...asset });
            } catch (err) {
                console.log("Assets.load error", err);
                console.error(err);
            }
        }

        const texturePacks: {json: any, path: string}[] = [];
        for (let asset of assetInfos.filter(isData)) {
            let result: Response | undefined = undefined;
            try { result = await fetch(getUrl(asset.path)); }
            catch (err) { console.error("AssetLoader: fetch failed", err, getUrl(asset.path), asset)}
            if (!result) {
                console.error("AssetLoader: fetch failed", getUrl(asset.path));
            } else {
                try {
                    const json = await result.json();
                    if (getLogVerbose(asset.path)) console.log("AssetLoader: json", json);
                    const isTexturePack = json?.meta?.app?.indexOf("http://www.codeandweb.com/texturepacker") >= 0;
                    if (isTexturePack) {
                        texturePacks.push({ json: json, path: asset.path});
                        // console.log("found pack", asset.path);
                    } else {
                        AssetLoader.loaded.set(asset.id, { data: json, ...asset });
                        // console.log("loaded asset", asset.id);
                    }
                } catch (err) {
                    result = await fetch(getUrl(asset.path)); 
                    console.error("AssetLoader: data load", err, getUrl(asset.path), asset, await result.text());
                }
            }
        }

        for (let pack of texturePacks) {
            let texture = AssetLoader.loaded.get(pack.json.meta.image)?.data;
            if (texture === undefined) {
                const path = pack.path.split('/').slice(0, -1).join('/');
                const url = getUrl(`${path}/${pack.json.meta.image}`);
                texture = await Assets.load(url);
                // console.log("loaded tx", url, texture);
                if (!texture) {
                    // throw new Error(`AssetLoader: tx not found`, <any>{ url: url } );
                    console.error("AssetLoader: tx not found", url, pack.json.meta)
                }
            }
            const sps = new Spritesheet(texture, pack.json);
            await sps.parse();
            if (getLogVerbose(pack.path)) console.log("AssetLoader: pack", sps.textures);
            // console.log("txpack", pack.path, sps.textures); //, sps, sps.data.frames); //sps.textures["bear_back_front_foot.psd"]);
            for (const k of Object.keys(sps.textures)) {
                AssetLoader.loaded.set(k, { data: sps.textures[k], id: k, path: pack.path, type: "texture" });
            }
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
