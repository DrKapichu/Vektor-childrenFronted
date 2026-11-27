import { ApiWrapper } from "./apiWrapper";
import { LoginResult, Meta, LevelInfo, GameDefinition, EnterGameResult, EnterPhaseResultEx, EnterPhaseResult, PhaseDefinition, IStimuli, StimuliAndSolution, ResponseResultExtended, IResponseAnalysisResult, IGameDefinition, IStimuliAndSolution } from "./nswagclient";

export type FakeApiResponses = {
	availableActivities?: IGameDefinition[],
	enterPhase?: EnterPhaseResultEx,
	nextStimuliAndSolution?: StimuliAndSolution,
	registerResponse?: ResponseResultExtended,
	partialMeta?: Meta
}

export class ApiWrapperFake extends ApiWrapper {
	constructor(config?: FakeApiResponses) {
		super("htttp://");
		this.config = config || {};
	}
	private config: FakeApiResponses;
	registerGameDef(def: IGameDefinition) {
		this.config.availableActivities = this.config.availableActivities || [];
		if (this.config.availableActivities.some(o => o.id == def.id)) {
			this.config.availableActivities = this.config.availableActivities.filter(o => o.id != def.id);
		}
		this.config.availableActivities.push(new GameDefinition(def));
	}

	async login(username: string) {
		const result = new LoginResult();
		result.sessionId = "123";
		return result;
	}
	private createPromise<T>(result: T) { return new Promise<T>((res, rej) => res(result)); }
	private createMeta() {
		return this.config?.partialMeta ||
			<Meta><unknown>({
				level: new LevelInfo({ current: 0, top: 0 }),
				endCriteria: { "end": { value: 0, percentage: 0 }, "fail": { value: 0, percentage: 0 }, "target": { value: 0, percentage: 0 } } // ProgressInfo({ endPercentage: 0, failPercentage: 0, targetPercentage: 0 })
			});
	}

	async getAvailableActivities() {
		const result = this.config?.availableActivities || [
			new GameDefinition({ id: "test", phases: [
				new PhaseDefinition({ type: "test"})
			]}) as IGameDefinition
		];
		return this.createPromise(result as GameDefinition[]);
	 }
	async enterGame(gameId: string) { 
		this.currentGameDef = this.config.availableActivities?.find(o => o.id == gameId);
		return this.createPromise(new EnterGameResult({ hasConfigurables: false }));
	}
	private currentGameDef?: IGameDefinition;
	async enterPhase(config?: object) {
		const currPhases = this.currentGameDef?.phases || [];
		return this.createPromise(
			this.config?.enterPhase ||
			new EnterPhaseResultEx({
				enterPhaseResult: new EnterPhaseResult({
					gameRuns: [],
					phaseDefinition: currPhases[0] || new PhaseDefinition({ type: "" })
				}),
				meta: this.createMeta()
			}));
	}
	async getConfigurables() { return this.createPromise(undefined); };
	async nextStimuli() {
		console.log("nextStimuli", this.config?.nextStimuliAndSolution);
		return this.createPromise(this.config?.nextStimuliAndSolution?.stimuli || new IStimuli({}));
	}

	setNextStimuliAndSolution(next: IStimuliAndSolution) {
		this.config = this.config || {};
		this.config.nextStimuliAndSolution = next as StimuliAndSolution;
	}
	async nextStimuliAndSolution() {
		console.log("nextStimuliAndSolution", this.config?.nextStimuliAndSolution);
		return this.createPromise(this.config?.nextStimuliAndSolution || new StimuliAndSolution({ stimuli: new IStimuli(), solution: undefined }));
	}
	async registerResponse(response: any) {
		return this.createPromise(this.config?.registerResponse || new ResponseResultExtended({
			analysis: {} as IResponseAnalysisResult, // new IResponseAnalysisResult2({}),
			meta: this.createMeta()
		}));
	}
}
