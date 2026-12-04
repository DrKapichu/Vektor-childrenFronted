import { ApiWrapper, GamesInfo, TriggerTime } from "./apiWrapper";
import {
	LoginResult,
	Meta,
	LevelInfo,
	GameDefinition,
	EnterGameResult,
	EnterPhaseResultEx,
	EnterPhaseResult,
	PhaseDefinition,
	IStimuli,
	StimuliAndSolution,
	ResponseResultExtended,
	IResponseAnalysisResult,
	IGameDefinition,
	IStimuliAndSolution,
	UserDataDto,
	GameHistory,
	ExitPhaseResult,
	ExitGameResultDto,
	PhaseInfo,
	CriterionInfo,
	TriggerActionData,
} from "./nswagclient";

export type FakeApiResponses = {
	availableActivities?: IGameDefinition[],
	enterPhase?: EnterPhaseResultEx,
	nextStimuliAndSolution?: StimuliAndSolution,
	registerResponse?: ResponseResultExtended,
	partialMeta?: Meta
}

interface ActiveRound {
	stimuli: any;
	solution: any;
	checkResponse: (response: any) => boolean;
}

interface ActiveSession {
	gameId: string;
	phaseDef: PhaseDefinition;
	roundIndex: number;
	totalRounds: number;
	targetCorrect: number;
	correctCount: number;
	wrongCount: number;
	level: number;
	topLevel: number;
	currentRound?: ActiveRound;
	inPhase: boolean;
	phaseEnterResult?: EnterPhaseResultEx;
}

function deepMerge(target: any, source: any): any {
	if (!source || typeof source !== "object") return target;
	for (const key of Object.keys(source)) {
		const val = source[key];
		if (val && typeof val === "object" && !Array.isArray(val)) {
			if (!target[key] || typeof target[key] !== "object") {
				target[key] = {};
			}
			deepMerge(target[key], val);
		} else {
			target[key] = val;
		}
	}
	return target;
}

function pickUniqueInts(count: number, maxExclusive: number): number[] {
	const pool = Array.from({ length: maxExclusive }, (_, i) => i);
	const result: number[] = [];
	for (let i = 0; i < count && pool.length > 0; i++) {
		const idx = Math.floor(Math.random() * pool.length);
		result.push(pool.splice(idx, 1)[0]);
	}
	return result;
}

const ROTATION_PUZZLES = [
	{
		id: "rot-1",
		correctIndex: 0,
		difficulty: 2.0,
		alternatives: [
			{ shape: -4, graphemes: [-6, 14, -1, 16] },
			{ shape: 4, graphemes: [-6, 14, -1, 16] },
			{ shape: -4, graphemes: [6, 14, -1, 16] },
		],
		rotations: [89, 410, 293, 228],
	},
	{
		id: "rot-2",
		correctIndex: 1,
		difficulty: 2.5,
		alternatives: [
			{ shape: 3, graphemes: [5, -11, 2, -8] },
			{ shape: -3, graphemes: [5, -11, 2, -8] },
			{ shape: -3, graphemes: [-5, -11, 2, -8] },
		],
		rotations: [45, 195, 315, 120],
	},
	{
		id: "rot-3",
		correctIndex: 2,
		difficulty: 3.0,
		alternatives: [
			{ shape: 5, graphemes: [-4, 9, -7, 12] },
			{ shape: -5, graphemes: [4, 9, -7, 12] },
			{ shape: -5, graphemes: [-4, 9, -7, 12] },
		],
		rotations: [130, 260, 35, 210],
	},
	{
		id: "rot-4",
		correctIndex: 0,
		difficulty: 3.5,
		alternatives: [
			{ shape: 2, graphemes: [-3, 10, -2, 15] },
			{ shape: -2, graphemes: [-3, 10, -2, 15] },
			{ shape: 2, graphemes: [3, 10, -2, 15] },
		],
		rotations: [60, 175, 290, 340],
	},
	{
		id: "rot-5",
		correctIndex: 1,
		difficulty: 4.0,
		alternatives: [
			{ shape: -6, graphemes: [7, -13, 3, -9] },
			{ shape: 6, graphemes: [7, -13, 3, -9] },
			{ shape: 6, graphemes: [-7, -13, 3, -9] },
		],
		rotations: [20, 145, 275, 330],
	},
];

const BUILD_WORD_PUZZLES = [
	{ text: "sol", alternatives: ["s", "o", "l", "a", "t"] },
	{ text: "bok", alternatives: ["b", "o", "k", "m", "r"] },
	{ text: "hus", alternatives: ["h", "u", "s", "e", "n"] },
	{ text: "banan", alternatives: ["b", "a", "n", "g", "m"] },
];

export class ApiWrapperFake extends ApiWrapper {
	private config: FakeApiResponses;
	private session?: ActiveSession;
	private historyByGame: Map<string, GameHistory> = new Map();
	private demoUserData: UserDataDto;

	constructor(config?: FakeApiResponses) {
		super("http://offline-demo.local");
		this.config = config || {};
		this.demoUserData = new UserDataDto({
			trainingDay: 3,
			targetTrainingDays: 40,
			userData: {
				inventory: {
					hat01: {}, hat02: {}, hat03: {},
					suit01: {}, suit02: {}, suit03: {},
					shield01: {}, shield02: {},
					staff01: {}, staff02: {},
				},
				equipped: {},
				bodyParts: {
					skin: "skin01",
					hair: "hair01",
					eyes: "eyes01",
				},
				level: 1,
			},
			metaphorData: {
				battleData: {
					availableMonster: ["wolf", "rabbit", "bull", "tiger", "bear"],
					defeatedMonster: {},
				},
				petData: {
					currentlySelectedPet: 0,
					unlockedPets: ["bull", "rabbit", "wolf"],
				},
			},
		} as any);

		if (!this.config.availableActivities) {
			this.config.availableActivities = this.createDefaultActivities();
		}
	}

	private createDefaultActivities(): IGameDefinition[] {
		const now = Date.now();
		return [
			new GameDefinition({
				id: "WM_grid",
				title: "Memory Grid",
				whenUnlocked: now - 6000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "WM_grid",
						title: "Memory Grid",
						type: "WM_GRID",
						stimuliType: "WM_GRID",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "forestGreen1" },
						settings: { size: { x: 4, y: 4, z: 1 } },
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "npals",
				title: "Ten Pals",
				whenUnlocked: now - 5000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "npals",
						title: "Ten Pals",
						type: "PhaseTenPals",
						stimuliType: "NPALS",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "jungleBlue1" },
						endCriteriaData: {
							target: { type: "CORRECT_TOTAL", value: 5 },
							end: { type: "TIME", value: 90 },
						},
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "numberline",
				title: "Number Line",
				whenUnlocked: now - 4000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "numberline",
						title: "Number Line",
						type: "PhaseArrows",
						stimuliType: "NUMBERLINE",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "ice1" },
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "WM_circle",
				title: "Memory Circle",
				whenUnlocked: now - 3000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "WM_circle",
						title: "Memory Circle",
						type: "WM_CIRCLE",
						stimuliType: "WM_CIRCLE",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "volcano1" },
						settings: { size: { x: 10, y: 1, z: 1 } },
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "WM_numbers",
				title: "Memory Numbers",
				whenUnlocked: now - 2000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "WM_numbers",
						title: "Memory Numbers",
						type: "WM_NUMBERS",
						stimuliType: "WM_NUMBERS",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "forestRed1" },
						settings: { size: { x: 3, y: 3, z: 1 } },
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "rotation",
				title: "Rotate Shape",
				whenUnlocked: now - 1000,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "rotation",
						title: "Rotate Shape",
						type: "ROTATE",
						stimuliType: "ROTATE",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "rock1" },
					} as any),
				],
			} as any),
			new GameDefinition({
				id: "buildwords",
				title: "Build Words",
				whenUnlocked: now - 500,
				autostart: false,
				invisible: false,
				phases: [
					new PhaseDefinition({
						id: "buildwords",
						title: "Build Words",
						type: "WORD",
						stimuliType: "WORD",
						phase: "TEST",
						progVisualizer: "halfScreen",
						progVisualizerData: { planet: "forestGreen3" },
					} as any),
				],
			} as any),
		];
	}

	registerGameDef(def: IGameDefinition) {
		this.config.availableActivities = this.config.availableActivities || [];
		if (this.config.availableActivities.some(o => o.id == def.id)) {
			this.config.availableActivities = this.config.availableActivities.filter(o => o.id != def.id);
		}
		this.config.availableActivities.push(new GameDefinition(def));
	}

	override async sendError(error: any) {
		console.warn("[Offline Demo] Error logged locally:", error);
	}

	override async login(username: string) {
		const result = new LoginResult();
		result.sessionId = `offline-${username || "demo"}`;
		return result;
	}

	override async logout() {
		this.session = undefined;
		return undefined;
	}

	override async getUserData() {
		return this.demoUserData;
	}

	override async patchUserData(patch: { [key: string]: any }, replace?: boolean): Promise<void> {
		if (replace) {
			this.demoUserData = new UserDataDto(patch as any);
		} else {
			deepMerge(this.demoUserData, patch);
		}
	}

	override async checkTriggers(_triggers?: TriggerTime[]): Promise<TriggerActionData[] | undefined> {
		return [];
	}

	private createMeta(session?: ActiveSession): Meta {
		if (this.config?.partialMeta) {
			return this.config.partialMeta;
		}
		const s = session;
		const totalRounds = s?.totalRounds || 5;
		const targetCorrect = s?.targetCorrect || 4;
		const roundIndex = s?.roundIndex || 0;
		const correctCount = s?.correctCount || 0;
		const wrongCount = s?.wrongCount || 0;
		const isNpals = s?.phaseDef.stimuliType === "NPALS";
		const finished = s ? (correctCount >= targetCorrect || roundIndex >= totalRounds) : false;

		return new Meta({
			level: new LevelInfo({
				current: s ? Math.max(1, Math.round(s.level * 10) / 10) : 1,
				top: s ? Math.max(1, Math.round(s.topLevel * 10) / 10) : 1,
			}),
			endCriteria: {
				end: new CriterionInfo({
					type: isNpals ? "TIME" : "TRIALS",
					value: isNpals ? 90 : totalRounds,
					percentage: Math.min(1, roundIndex / totalRounds),
				}),
				target: new CriterionInfo({
					type: "CORRECT_TOTAL",
					value: targetCorrect,
					percentage: Math.min(1, correctCount / targetCorrect),
				}),
				fail: new CriterionInfo({
					type: "WRONG_TOTAL",
					value: totalRounds,
					percentage: Math.min(1, wrongCount / totalRounds),
				}),
			},
			phaseInfo: new PhaseInfo({
				finished,
				hasUpcomingPhase: false,
			}),
		} as any);
	}

	override async getAvailableActivities() {
		const result = this.config?.availableActivities || this.createDefaultActivities();
		return result.map(g => {
			const phase = g.phases?.[0];
			return Object.assign(new GameDefinition(g), {
				progVisualizerData: (g as any).progVisualizerData || phase?.progVisualizerData || { planet: "forestGreen1" },
			});
		});
	}

	override async getGamesAvailableAndHistory(): Promise<GamesInfo> {
		const available = await this.getAvailableActivities();
		const history = Array.from(this.historyByGame.values());
		return { available, history };
	}

	override async enterGame(gameId: string) {
		const activities = this.config.availableActivities || [];
		const gameDef = activities.find(o => o.id == gameId) || activities[0];
		const phaseDef = (gameDef?.phases?.[0]
			? new PhaseDefinition(gameDef.phases[0])
			: new PhaseDefinition({ id: gameId, title: gameId, type: gameId, stimuliType: gameId.toUpperCase() } as any));

		const totalRounds = phaseDef.stimuliType === "WORD" ? BUILD_WORD_PUZZLES.length : 5;
		const targetCorrect = Math.max(3, totalRounds - 1);

		this.session = {
			gameId,
			phaseDef,
			roundIndex: 0,
			totalRounds,
			targetCorrect,
			correctCount: 0,
			wrongCount: 0,
			level: 2,
			topLevel: 2,
			inPhase: false,
		};

		return new EnterGameResult({ hasConfigurables: false });
	}

	override async enterPhase(_config?: object) {
		if (this.config?.enterPhase) {
			return this.config.enterPhase;
		}
		if (!this.session) {
			await this.enterGame("WM_grid");
		}
		const s = this.session!;
		if (s.inPhase && s.phaseEnterResult) {
			return s.phaseEnterResult;
		}
		const result = new EnterPhaseResultEx({
			enterPhaseResult: new EnterPhaseResult({
				gameRuns: [],
				phaseDefinition: s.phaseDef,
			}),
			meta: this.createMeta(s),
		});
		s.inPhase = true;
		s.phaseEnterResult = result;
		return result;
	}

	override async exitPhase() {
		const s = this.session;
		const won = s ? s.correctCount >= Math.ceil(s.targetCorrect * 0.6) : true;
		if (s) {
			const existing = this.historyByGame.get(s.gameId);
			const prevRuns = existing?.numCompletedRuns || 0;
			const prevTotal = existing?.numTotalRuns || 0;
			const newRuns = won ? Math.min(3, prevRuns + 1) : prevRuns;
			this.historyByGame.set(
				s.gameId,
				new GameHistory({
					id: s.gameId,
					invisible: false,
					isCompleted: false,
					numCompletedRuns: newRuns,
					numTotalRuns: prevTotal + 1,
					whenUnlocked: existing?.whenUnlocked || Date.now() - 1000,
					whenLastStart: Date.now(),
				} as any)
			);
			if (won && this.demoUserData.trainingDay != null) {
				this.demoUserData.trainingDay = Math.min(
					this.demoUserData.targetTrainingDays || 40,
					this.demoUserData.trainingDay + 1
				);
			}
			s.inPhase = false;
			s.phaseEnterResult = undefined;
		}
		return new ExitPhaseResult({
			won,
			numWon: s?.correctCount || 0,
			numTotal: s?.roundIndex || 0,
			minutesLeftToday: 20,
		});
	}

	override async exitGame() {
		this.session = undefined;
		return new ExitGameResultDto({ hasUpcomingPhase: false });
	}

	override async getConfigurables() {
		return undefined;
	}

	override async nextStimuli() {
		const res = await this.nextStimuliAndSolution();
		return res?.stimuli;
	}

	setNextStimuliAndSolution(next: IStimuliAndSolution) {
		this.config = this.config || {};
		this.config.nextStimuliAndSolution = next as StimuliAndSolution;
	}

	override async nextStimuliAndSolution() {
		if (this.config?.nextStimuliAndSolution) {
			return this.config.nextStimuliAndSolution;
		}
		const s = this.session;
		if (!s) {
			return undefined;
		}
		if (s.correctCount >= s.targetCorrect || s.roundIndex >= s.totalRounds) {
			return undefined;
		}

		const round = this.generateRound(s);
		s.currentRound = round;
		return new StimuliAndSolution({
			stimuli: round.stimuli as IStimuli,
			solution: round.solution,
		});
	}

	override async registerResponse(response: any) {
		if (this.config?.registerResponse) {
			return this.config.registerResponse;
		}
		const s = this.session;
		if (!s) {
			return new ResponseResultExtended({
				analysis: { isCorrect: true, isFinished: true } as IResponseAnalysisResult,
				meta: this.createMeta(),
			});
		}

		const isCorrect = s.currentRound ? s.currentRound.checkResponse(response) : true;
		s.roundIndex += 1;
		if (isCorrect) {
			s.correctCount += 1;
			s.level = Math.min(8, s.level + 0.5);
			s.topLevel = Math.max(s.topLevel, s.level);
		} else {
			s.wrongCount += 1;
			s.level = Math.max(1, s.level - 0.5);
		}

		return new ResponseResultExtended({
			analysis: {
				isCorrect,
				isFinished: true,
			} as IResponseAnalysisResult,
			meta: this.createMeta(s),
		});
	}

	private generateRound(s: ActiveSession): ActiveRound {
		const stimType = (s.phaseDef.stimuliType || s.gameId).toUpperCase();

		if (stimType === "WM_GRID" || stimType === "WM_CIRCLE" || stimType === "WM_NUMBERS") {
			const size = s.phaseDef.settings?.size || { x: 4, y: 4, z: 1 };
			const totalItems = Math.max(4, size.x * size.y);
			const seqLen = Math.max(2, Math.min(totalItems, Math.floor(s.level) + 1));
			const sequence = pickUniqueInts(seqLen, totalItems);
			return {
				stimuli: {
					type: stimType,
					sequence,
					showDemoAnimation: false,
				},
				solution: { values: sequence },
				checkResponse: (resp: any) => {
					if (!Array.isArray(resp) || resp.length !== sequence.length) return false;
					return sequence.every((val, i) => Number(resp[i]) === val);
				},
			};
		}

		if (stimType === "NPALS") {
			const values = [3, 6, 2, 7, 4, 8, 1, 9, 5];
			const value = values[s.roundIndex % values.length];
			const maxValue = 10;
			const expected = maxValue - value;
			return {
				stimuli: {
					type: "NPALS",
					value,
					maxValue,
					barType: "COLORS/BARS/NUMBERS",
					problemIndex: s.roundIndex,
					maxTime: 20,
					totalItemCount: s.totalRounds,
					showInstructions: false,
				},
				solution: { value: expected },
				checkResponse: (resp: any) => Number(resp) === expected,
			};
		}

		if (stimType === "NUMBERLINE") {
			const targets = [5, 2, 8, 3, 7, 4, 6, 9, 1];
			const answer = targets[s.roundIndex % targets.length];
			return {
				stimuli: {
					type: "NUMBERLINE",
					answer,
					alternatives: [answer],
					showDemoAnimation: false,
					playNumberSound: false,
					showHelpArrow: false,
					revealAnswer: true,
					line: {
						min: 0,
						max: 10,
						step: 1,
						firstAltFilled: false,
						numberFrequency: 1,
						numberDecimals: 0,
						numberFraction: 0,
						fiveMarker: "5",
					},
					display: {
						decimals: 0,
						fraction: 0,
						revealAnswer: true,
					},
				},
				solution: { answer },
				checkResponse: (resp: any) => {
					const val = Array.isArray(resp) ? Number(resp[0]) : Number(resp);
					return Math.abs(val - answer) <= 0.5;
				},
			};
		}

		if (stimType === "WORD" || stimType === "READING_BUILDWORDS") {
			const puzzle = BUILD_WORD_PUZZLES[s.roundIndex % BUILD_WORD_PUZZLES.length];
			return {
				stimuli: {
					type: "WORD",
					stimuliType: "WORD",
					target: { text: puzzle.text },
					alternatives: puzzle.alternatives,
					filePath: "",
				},
				solution: { text: puzzle.text },
				checkResponse: (resp: any) =>
					String(resp || "").trim().toLowerCase() === puzzle.text.toLowerCase(),
			};
		}

		// Default: ROTATE
		const puzzle = ROTATION_PUZZLES[s.roundIndex % ROTATION_PUZZLES.length];
		return {
			stimuli: {
				type: "ROTATE",
				...puzzle,
			},
			solution: { correctIndex: puzzle.correctIndex },
			checkResponse: (resp: any) => Number(resp) === puzzle.correctIndex,
		};
	}
}
