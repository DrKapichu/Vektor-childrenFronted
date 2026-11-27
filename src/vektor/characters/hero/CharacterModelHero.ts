import { BattleCharacter } from "../battleCharacter";
import { AttackType, IAttack, IDefense } from "../battleTypes";
import { Container } from "pixi.js";
import { CharacterPartsRepository } from "./CharacterPartsRepository";
import { CharacterAccessoryModelBase, CharacterBodyPartModelBase, ICharacterPartModel } from "./ICharacterPartModel";
import { ModifyImage } from "./ModifyImage";
import { ItemType, ItemTypeHat, ItemTypeShield, ItemTypeStaff, ItemTypeSuit } from "./ItemType";
import { Eyes, Hair, Skin } from "./BodyItemType";
import { CharacterModel } from "./CharacterModel";
import { SceneGraph } from "../../../lib/graphics/SceneGraph";
import { RndUtils, ObjectUtils } from "../../../logiclib/utils";



export class Staff extends CharacterAccessoryModelBase implements IAttack {
    //dealHp: number = 0;
    criticalChance: number = 0;
    attackType: AttackType = AttackType.ELECTRIC;
    attackPower: number = 0.1;
    _type = ItemType.getType(ItemTypeStaff);
}
export class Hat extends CharacterAccessoryModelBase {
    _type = ItemType.getType(ItemTypeHat);
}
export class Shield extends CharacterAccessoryModelBase implements IDefense {
    absorbHp: number = 0;
    deflectChance: number = 0;
    _type = ItemType.getType(ItemTypeShield);
}
export class Suit extends CharacterAccessoryModelBase implements IDefense {
    absorbHp: number = 0;
    deflectChance: number = 0;
    _type = ItemType.getType(ItemTypeSuit);

    modifyView(view: BattleCharacter, model: CharacterModel) {
        const tmp = /\d+/.exec(this.baseImage);
        if (tmp == null || tmp.length == 0) {
            return;
        }
        const infix = tmp[0];
        const found = SceneGraph.getDescendantsByName(view, new RegExp(this.type.defaultTargetNodes));
        found.forEach(_ => {
            const current = _.label;
            const aa = current.replace(/\d+/, infix);
            ModifyImage.modifyNodeS(<Container>_, aa);
        });
    }
}

export class CharacterSlot {
    constructor(public types: ItemType[], public space: number) {
    }
}

export type CharacterDefinition = {
    inventory: any,
    equipped: any,
    bodyParts: any,
    level: number
}

export class CharacterModelHero extends CharacterModel {
    static definition: CharacterDefinition;
    constructor(def?: CharacterDefinition) {
        super();

        this.equipSlots = [
            new CharacterSlot([ItemType.getType(ItemTypeSuit)], 1),
            new CharacterSlot([ItemType.getType(ItemTypeHat)], 1),
            new CharacterSlot([ItemType.getType(ItemTypeShield)], 1),
            new CharacterSlot([ItemType.getType(ItemTypeStaff)], 1),
        ];

        if (!def || !def.bodyParts) {
            def = CharacterModelHero.definition;
            if (!def) {
                def = {
                    inventory: {
                        hat02: {}, hat03: {},
                        suit02: {}, suit03: {}
                    },
                    equipped: { hat01: {}, oldShield: {}, shockStaff: {attackPower: 0}, suit01: {} },
                    bodyParts: { eyes01: {}, hair01: {} },
                    level: 0
                };
                const skinNames = Object.keys(DummyData.data).filter(_ => _.indexOf("skin") == 0);
                const numRndSkins = Math.min(2, skinNames.length);
                const skinIndex = RndUtils.randomRange(Math.floor(skinNames.length / 2 - numRndSkins / 2),
                    Math.floor(skinNames.length / 2 + numRndSkins / 2) - 1, false);
                def.bodyParts[skinNames[skinIndex]] = {};
            }
        }
        if (!CharacterModelHero.definition) CharacterModelHero.definition = def;

        this.level = def.level || 0;
        const all = ObjectUtils.merge({}, def.inventory);
        ObjectUtils.merge(all, def.equipped);
        ObjectUtils.merge(all, def.bodyParts);
        const instantiated = ObjectUtils.getProperties(all).map(p => {
            const item = CharacterPartsRepository.instance.get(p);
            if (item != null)
                ObjectUtils.override(item, all[p]);
            return item;
        }).filter(o => o != null);
        const equippedIds = ObjectUtils.getProperties(def.equipped);
        this.equipped = instantiated.filter(_ => equippedIds.indexOf(_.id) >= 0);
        this.bodyParameters = <CharacterBodyPartModelBase[]>instantiated.filter(_ => ObjectUtils.isOfType(_, CharacterBodyPartModelBase));
        //const eqAndBody = [].concat(this.equipped).concat(this.bodyParameters);
        const eqAndBody = this.equipped.concat(this.bodyParameters);
        //inventory is all except bodyParameters and equipped
        this.inventory = instantiated.filter(_ => eqAndBody.indexOf(_) < 0); //equippedIds.indexOf(_.id) >= 0);
    }

    get staff(): Staff { return <Staff>this.getItemByType(Staff); }
    get hat(): Hat { return <Hat>this.getItemByType(Hat); }
    level: number = 0;

    getSaveInfo() {
        const all: ICharacterPartModel[] = (<ICharacterPartModel[]>[]).concat(this.equipped).concat(this.inventory).concat(this.bodyParameters);

        //take diff between default class instance and character's instances (will be e.g. hp diff)
        const diffs = all.map(_ => { return { id: _.id, diff: CharacterPartsRepository.instance.compareWithDefault(_) }; });

        const fCreateSpec = (ids: string[]) => {
            const tmp = diffs.filter(_ => ids.indexOf(_.id) >= 0);
            const r: any = {};
            tmp.forEach(o => {
                r[o.id] = o.diff;
            });
            //ObjectUtils.getProperties(tmp).forEach(_ => r[tmp[_].id] = tmp[_].diff);
            return r;
        }
        const eqIds = this.equipped.map(_ => _.id);
        const bodyIds = this.bodyParameters.map(_ => _.id);
        const nonInvIds = (<string[]>[]).concat(eqIds).concat(bodyIds);
        const invIds = all.map(_ => _.id).filter(_ => nonInvIds.indexOf(_) < 0);
        return {
            equipped: fCreateSpec(eqIds),
            bodyParts: fCreateSpec(bodyIds),
            inventory: fCreateSpec(invIds),
            level: this.level
        };
    }
    
    save() {
    }
}

export class DummyData {
    static data = {
        hat01: { _class: Hat, baseImage: "hat01.psd", viewModifiers: [{ _class: ModifyImage, partNamesRx: "hat01", image: "hat01.psd" }] },
        hat02: { _class: Hat, baseImage: "hat02.psd", viewModifiers: [{ _class: ModifyImage, partNamesRx: "hat01", image: "hat02.psd" }] },
        hat03: { _class: Hat, baseImage: "hat03.psd", viewModifiers: [{ _class: ModifyImage, partNamesRx: "hat01", image: "hat03.psd" }] },
        hat04: { _class: Hat, baseImage: "hat04.psd", viewModifiers: [{ _class: ModifyImage, partNamesRx: "hat01", image: "hat04.psd" }] },
        hat05: { _class: Hat, baseImage: "hat05.psd", viewModifiers: [{ _class: ModifyImage, partNamesRx: "hat01", image: "hat05.psd" }] },
        //festivalHat: { _class: Hat, viewModifiers: [{ _class: ModifyColor, partNamesRx: "head", alpha: 0.5 }] },

        //oldTrousers: { _class: Trousers, absorbHp: 0, baseImage: "head01.psd" },
        //leatherTrousers: { _class: Trousers, absorbHp: 10, baseImage: "shield01.psd" },
        //plateTrousers: { _class: Trousers, absorbHp: 20 },
        //diamondTrousers: { _class: Trousers, absorbHp: 50 },
        //oldJacket: { _class: Jacket, baseImage: "head01.psd" },
        //niceJacket: { _class: Jacket, baseImage: "shield01.psd" },
        suit01: { _class: Suit, baseImage: "body_upper01.psd" },
        suit02: { _class: Suit, baseImage: "body_upper02.psd" },
        suit03: { _class: Suit, baseImage: "body_upper03.psd" },

        oldShield: { _class: Shield, baseImage: "shield01.psd" },
        woodenShield: { _class: Shield, baseImage: "shield02.psd" },
        shield03: { _class: Shield, baseImage: "shield03.psd" },
        shield04: { _class: Shield, baseImage: "shield04.psd" },
        shield05: { _class: Shield, baseImage: "shield05.psd" },

        electricStaff: { _class: Staff, baseImage: "staff01.psd", attackType: AttackType.ELECTRIC },
        fireStaff: { _class: Staff, baseImage: "staff02.psd", attackType: AttackType.FIRERAIN },
        projectileStaff: { _class: Staff, baseImage: "staff03.psd", attackType: AttackType.PROJECTILE },
        shockStaff: { _class: Staff, baseImage: "staff04.psd", attackType: AttackType.SHOCKWAVE },
        streamStaff: { _class: Staff, baseImage: "staff05.psd", attackType: AttackType.STREAM },

        skin01: { _class: Skin, baseImage: "head01.psd" },
        skin02: { _class: Skin, baseImage: "head02.psd" },
        skin03: { _class: Skin, baseImage: "head03.psd" },
        skin04: { _class: Skin, baseImage: "head04.psd" },

        eyes01: { _class: Eyes, baseImage: "head01.psd" },
        eyes02: { _class: Eyes, baseImage: "head01.psd" },

        hair01: { _class: Hair, baseImage: "hair01.psd" },
        hair02: { _class: Hair, baseImage: "hair02.psd" },
        hair03: { _class: Hair, baseImage: "hair03.psd" },
    };
}
