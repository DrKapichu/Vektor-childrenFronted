import { Point } from "pixi.js";
import { BattleCharacter } from "../characters/battleCharacter";
import { AttackType } from "../characters/battleTypes";
import { BearCharacter } from "../characters/enemies/BearCharacter";
import { BullCharacter } from "../characters/enemies/BullCharacter";
import { GorillaCharacter } from "../characters/enemies/GorillaCharacter";
import { TigerCharacter } from "../characters/enemies/TigerCharacter";
import { WolfCharacter } from "../characters/enemies/WolfCharacter";
import { EnemyCharacter } from "../characters/enemies/EnemyCharacter";
import { HeroCharacter } from "../characters/HeroCharacter";
import { TargetCharacter } from "../characters/enemies/TargetCharacter";
import { AssetLoader } from "../../lib/AssetLoader";
import { ThemeManager } from "../../ThemeManager";
import { Instantiator, RndUtils, ObjectUtils } from "../../logiclib/utils";
import { AttackAnimationBase } from "./attackAnimations/AttackAnimationBase";
import { AttackAnimationElectric } from "./attackAnimations/AttackAnimationElectric";
import { AttackAnimationFireRain } from "./attackAnimations/AttackAnimationFireRain";
import { AttackAnimationNull } from "./attackAnimations/AttackAnimationNull";
import { AttackAnimationParticleStream } from "./attackAnimations/AttackAnimationParticleStream";
import { AttackAnimationProjectile } from "./attackAnimations/AttackAnimationProjectile";
import { AttackAnimationShockwave } from "./attackAnimations/AttackAnimationShockwave";
import { VektorProgVisBase } from "./VektorProgVisBase";
import { MonsterCharacterBase, MonsterDefinition } from "../characters/enemies/MonsterCharacterBase";
import { VektorTheme } from "../VektorTheme";
import { DoLater } from "../../lib/DoLater";
import { ExitPhaseResult } from "../../logiclib/nswagclient";

type CharacterValues = { hero: number, monsters: number[] };

export class VektorBattleProgVis extends VektorProgVisBase {
    public static level = 1;
    private hero?: HeroCharacter; // BattleCharacter

    private pet?: BattleCharacter;

    private monsterTypes: Function[] = [];
    public preDefinedMonsterTypeNames: string[] = [];

    private monsters: EnemyCharacter[] = [];
    // private monsterIndex = 0;

    private isPeacefulMode = false;
    // private onlyAttackOnKill = false;
    // protected monsterValueTotal = 0;
    // protected playerValue = 0;

    constructor() {
        super();
        // if (GameState.getPacifistRatio() > 0) {
        //     if (GameState.getPacifistRatio() > 0.1) this.isPeacefulMode = true;
        //     this.onlyAttackOnKill = true;
        // }
    }

    get assets() {
        let assetList = super.assets;

        assetList = assetList.concat(HeroCharacter.assets);

        this.selectEnemyTypes();
        // console.log("monsterTypes assets", this.monsterTypes.map(o => (<any>o).getAssetList && (<any>o).getAssetList()));
        assetList = assetList.concat(this.monsterTypes.map(o => (<any>o).assets && (<any>o).assets).flat());
        assetList = assetList.concat(TargetCharacter.assets); // TODO: load only target when necessesary

        const theme = ThemeManager.theme as VektorTheme;
        const petName = theme?.currentPetName;
        if (petName) {
            assetList = assetList.concat(theme.getPetsAssetListByName(petName));
        }

        return assetList;
    }

    private selectEnemyTypes() {
        const typeNames = this.preDefinedMonsterTypeNames;
        if (typeNames.length) {
            this.monsterTypes = typeNames.map(_ => Instantiator.i.getClass(_) as Function);
        }
        if (!this.monsterTypes.length) {
            this.monsterTypes = [RndUtils.randomItem([GorillaCharacter, WolfCharacter, TigerCharacter, BearCharacter, BullCharacter])];
        }
    }

    private selectEnemies(heroLevel: number): MonsterDefinition[] {
        if (this.monsterTypes.length == 0) return [];

        // select number of monsters based on hero level
        let minNumMonsters = 1;
        if (heroLevel > 0.85) { minNumMonsters = 2; }
        let maxNumMonsters = 1;
        if (heroLevel > 0.5) { maxNumMonsters = 2; }
        if (heroLevel > 0.75) { maxNumMonsters = 3; }
        let numMonsters = RndUtils.randomRange(minNumMonsters, maxNumMonsters);
        numMonsters = 3;

        const monsterDefinitions: MonsterDefinition[] = [];
        for (let i = 0; i < numMonsters; i++) {
            let size = (0.15 + 0.55 * heroLevel) * 0.25;
            size *= i == 0 ? 1 : RndUtils.randomRange(0.8, 1.1);
            if (this.isPeacefulMode) size *= 0.5;

            monsterDefinitions.push({ type: RndUtils.randomize(this.monsterTypes)[0], size: size, health: 0 });
        }

        return monsterDefinitions;
    }

    private intervalId?: number;
    protected setupNewPhase() {
        if (this.monsters) {
            this.monsters.forEach(_ => _.dispose());
            this.monsters = [];
        }
        this.hero && this.hero.dispose();
        this.pet && this.pet.dispose();
        const level = 3; // TODO: Math.min(GameState.getTrainingProgression(),1);
        // this.monsterIndex = 0;

        // this.playerValue = 1;
        // this.monsterValueTotal = 1;
        const isTimeBattle = false; // TODO: this.endCriteriaManager.endCriteria && this.endCriteriaManager.endCriteria.type == CriteriaType.TIME;

        // get monsters
        const monsterDefinitions = this.isGuide
            ? [<MonsterDefinition><any>{ type: TargetCharacter, size: 0.7, attackPower: 0, health: 1 }] //this.monsterValueTotal
            : this.selectEnemies(level);

        // get healthbar scale value
        // let healths = monsterDefinitions.map(_ => _.health);
        // if (!isTimeBattle) {
        //     healths = healths.concat(this.playerValue);
        // }
        // let healthBarMax = Math.max.apply(null, healths);
        // healthBarMax = healthBarMax - (healthBarMax * 0.4 * level);

        // add hero // this.playerValue
        this.hero = new HeroCharacter(0.45, 1); // TODO: replace bodyparts before creating character
        this.hero.x = 200;
        this.hero.addPowerBar(0);
        // this.hero.health = 0;
        this.characterLayer.addChild(this.hero);

        // add pet
        const currentPetName = (<VektorTheme>ThemeManager.theme)?.currentPetName;
        if (currentPetName) {
            const assetName = `pet_${currentPetName}_idle01`;
            const characterData = AssetLoader.getAssetOrThrow(assetName).data;

            this.pet = new BattleCharacter(characterData, 0.5, 1);
            this.pet.x = 140;
            this.pet.y = 15;
            this.characterLayer.addChild(this.pet);
            this.pet.playIdleAnimation(false);
        }

        // add monsters
        const monsterPositions = [
            [{ x: 0, y: 0 }],
            [{ x: -60, y: -10 }, { x: 60, y: 10 }],
            [{ x: -80, y: 0 }, { x: -20, y: 20 }, { x: 75, y: -10 }]
        ];
        // console.log("add monsters", monsterDefinitions.length);
        for (let i = 0; i < monsterDefinitions.length; i++) {
            const monster = MonsterCharacterBase.create(monsterDefinitions[i]);
            monster.x = 850 + monsterPositions[monsterDefinitions.length - 1][i].x;
            monster.y = 0 + monsterPositions[monsterDefinitions.length - 1][i].y;
            if (monster.y < 0) {
                this.characterLayer.addChildAt(monster, 0);
            } else {
                this.characterLayer.addChild(monster);
            }

            monster.addPowerBar(0);
            this.monsters.push(monster);

            if (this.isPeacefulMode) {
                monster.stopAnimation();
            }
        }
        this.horisontalScrollValue = 500;
    }

    // protected updateProgressIndicator() {
    //     super.updateProgressIndicator();
    //     this.updateValues(this.getValuesForUpdate());
    // }

    async postResponse(wasCorrect: boolean, finished: boolean) {
        super.postResponse(wasCorrect, finished);
        if (!this.hero) { console.warn("no hero"); return; }

        const targetAndNonTarget = this.progressAsTargetNonTarget;
        const finishedAll = targetAndNonTarget.target >= 1 || targetAndNonTarget.nonTarget >= 1;

        this.updateValues(this.getValuesForUpdate());
        if (finishedAll) {
            const monster = this.monsters[0]; //this.monsterIndex];
            const attacker = wasCorrect ? this.hero : monster;
            const target = !wasCorrect ? this.hero : monster;

            await this.createAttack(attacker, target);
            if (targetAndNonTarget.target >= 1) {
                this.hero.playHappyAnimation();
            }
        } else {
            if (wasCorrect) await this.hero.chargeStaff();
        }
    }

    starAnimation() {
        // TestStatistics.instance.addStar();
        //var starGoalPosition = this.challengePlayerStartX + (this.challengeGoalX - this.challengePlayerStartX) * this.playerGoalPosition;
        if (!this.hero) return;
        let pos = this.hero.getTargetNode("stream")?.toGlobal(new Point(0, 0));
        if (pos) {
            super.starAnimation(this.toLocal(pos));
        }
    }

    protected showChallengeFinishedDialog(won: boolean, exitPhaseResult?: ExitPhaseResult) {
        // this.monsters.map(o => o.mosterType).forEach(o=> {
        //     if (!(<MagicalMetaphor>MetaphorManager.instance).battleData.defeatedMonster[o])
        //         (<MagicalMetaphor>MetaphorManager.instance).battleData.defeatedMonster[o] = 0;
        //     (<MagicalMetaphor>MetaphorManager.instance).battleData.defeatedMonster[o]++;
        // });
        // GameState.saveState();
        this.stopTimeCriteriaAnimation();
        return super.showChallengeFinishedDialog(won, exitPhaseResult);
    }

    private createAttack(attacker: BattleCharacter, attackTarget: BattleCharacter) {
        return new Promise<any>((res, rej) => {
            const attackType = attacker.attackType;
            const attackPower = attacker.attackPower;
            const attackColor = attacker.attackColor;

            let attackEffect: AttackAnimationBase | null;

            const source = attacker.getAttackNode(attackType);
            const target = attackTarget.getTargetNode(attackType);

            const resNull = () => res(null);
            if (!source || !target) {
                resNull();
                return;
            }
            switch (attackType) {
                case AttackType.ELECTRIC:
                    attackEffect = new AttackAnimationElectric(source, target, attackPower, resNull, attackColor);
                    break;
                case AttackType.STREAM:
                    attackEffect = new AttackAnimationParticleStream(source, target, attackPower, resNull, attackColor);
                    break;
                case AttackType.PROJECTILE:
                    attackEffect = new AttackAnimationProjectile(source, target, attackPower, resNull, attackColor);
                    break;
                case AttackType.SHOCKWAVE:
                    attackEffect = new AttackAnimationShockwave(source, target, attackPower, this.characterLayer, resNull, attackColor);
                    break;
                case AttackType.FIRERAIN:
                    attackEffect = new AttackAnimationFireRain(source, target, attackPower, this.characterLayer, resNull, attackColor);
                    break;
                default:
                    attackEffect = null;
                    break;
            }
            if (attackEffect == null) attackEffect = new AttackAnimationNull(source, target, attackPower, resNull);

            if (attackType === null) {
                this.onAttackStarted(attackTarget, attackEffect, attackType);
            } else {
                // start attacker animation
                attacker.playAttackAnimation(attackType);
                attacker.attackStarted.addOnce(() => this.onAttackStarted(attackTarget, attackEffect, attackType), this);
            }

            // return attacker to idle
            attacker.animationCompleted.addOnce(() => attacker.playIdleAnimation(), this);
        });
    }

    private onAttackStarted(attackTarget: BattleCharacter, attackEffect: AttackAnimationBase, attackType: AttackType) {
        if (this.isDisposed) { return; }

        attackEffect.reachedTarget.addOnce(() => {
            if (this.isDisposed) { return; }
            if (attackTarget == this.hero) {
                attackTarget.playDeathAnimation(attackType);
            } else {
                this.monsters.forEach((o, i) => {
                    DoLater.delay(i * 200).then(() => {
                        o.playDeathAnimation(attackType);
                        if (i == 0) {
                            o.animationCompleted.addOnce(() => {
                                attackEffect && attackEffect.dispose();
                            });
                        }
                    });
                });
            }
        }, this);
        this.addChild(attackEffect);
    }

    private get progressAsTargetNonTarget() {
        return {
            target: this.progress.criteria["target"]?.percentage,
            nonTarget: Math.max(this.progress.criteria["fail"]?.percentage || 0, this.progress.criteria["end"]?.percentage)
        };
    }

    private getValuesForUpdate(): CharacterValues {
        const targetNonTarget = this.progressAsTargetNonTarget;
        const byMonsterCount = targetNonTarget.nonTarget * this.monsters.length;
        return {
            hero: targetNonTarget.target,
            monsters: this.monsters.map((_, i) => {
                if (i + 1 <= byMonsterCount) return 1;
                if (i + 1 > byMonsterCount) return byMonsterCount - i;
                return 0;
            })
        };
    }

    private updateValues(data: CharacterValues) {
        if (!this.monsters || !this.hero) return;
        this.hero.power = data.hero;
        data.monsters.forEach((value, i) => this.monsters[i].power = value);
    }

    private stopTimeCriteriaAnimation() {
        if (this.intervalId != null) clearInterval(this.intervalId);
    }

    public dispose() {
        super.dispose();
        this.stopTimeCriteriaAnimation();
    }
}
