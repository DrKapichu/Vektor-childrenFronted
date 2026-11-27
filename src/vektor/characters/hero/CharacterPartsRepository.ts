import { ObjectUtils, Instantiator } from "../../../logiclib/utils";
import { DummyData } from "./CharacterModelHero";
import { ICharacterPartModel } from "./ICharacterPartModel";


export class CharacterPartsRepository {
    private static _instance: CharacterPartsRepository;
    static get instance(): CharacterPartsRepository {
        if (!CharacterPartsRepository._instance) {
            const rep = new CharacterPartsRepository();
            rep.load(DummyData.data);
            CharacterPartsRepository._instance = rep;
        }
        return CharacterPartsRepository._instance;
    }
    unlocked: ICharacterPartModel[] = [];
    registered: ICharacterPartModel[] = [];

    private defaultSettings: any;
    load(data: any) {
        this.defaultSettings = ObjectUtils.merge({}, data, true);
        this.registered = ObjectUtils.getProperties(data).map(p => {
            return this.instantiate(p);
        });
        // console.log("loaded parts", this.registered);
    }
    get(id: string) { return this.registered.find(_ => _.id == id); }

    private instantiate(id: string) {
        const spec = ObjectUtils.merge({}, this.defaultSettings[id], true);
        const obj = <ICharacterPartModel>Instantiator.i.instantiate(spec._class);
        // console.log("qqer", spec._class, obj, spec);
        delete spec._class;
        ObjectUtils.override(obj, spec, { subInstantiate: true });
        obj.id = id;
        return obj;
    }

    compareWithDefault(item: ICharacterPartModel) {
        const def = this.instantiate(item.id);
        return ObjectUtils.recGetDiff(item, def) || {};
    }
}
