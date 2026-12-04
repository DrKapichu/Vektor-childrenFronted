import { ExtendedError } from "../ErrorHandling";
import { UserSessionApiClient, AccountApiClient, ApiException, GameDefinition, EnterPhaseResultEx, Meta, StimuliAndSolution, ResponseResultExtended, JsonObject, ConfigOverrides, GameHistory, ClientInfo, LoginData } from "./nswagclient";
import { ServiceProvider } from "./serviceProvider";

export enum TriggerTime { // TODO: avoid enums - API should use strings instead 
	POST_RACE,
	POST_RACE_SUCCESS,
	POST_RACE_FAIL,
	LEAVE_TEST,
	END_OF_DAY,
	START_OF_DAY,
	MAP,
	MAP_POST_WIN
}

export interface GamesInfo {
	available: GameDefinition[];
	history: GameHistory[];
}

export class ApiWrapper {
	private static instance: ApiWrapper;

	private client: UserSessionApiClient;

	private static readonly DEFAULT_TIMEOUT_MS = 15000;

	private static async fetchWithTimeout(url: RequestInfo, init?: RequestInit, timeoutMs = ApiWrapper.DEFAULT_TIMEOUT_MS): Promise<Response> {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeoutMs);
		if (init?.signal) {
			init.signal.addEventListener("abort", () => controller.abort(), { once: true });
		}
		try {
			return await fetch(url, { ...init, signal: controller.signal });
		} finally {
			clearTimeout(timer);
		}
	}

	constructor(private baseUrl: string) {
		if (ApiWrapper.instance != null) {
			console.error("ApiWrapper already instantiated");
			this.client = new UserSessionApiClient("");
			return;
			// throw new Error('ApiWrapper already instantiated');
		}
		ApiWrapper.instance = this;

		this.client = new UserSessionApiClient(this.baseUrl, { fetch: (url, init) => ApiWrapper.fetchWithTimeout(url, init) });
	}

	private getClientInfo() {
		return <ClientInfo>{
			userAgent: navigator.userAgent,
			platform: navigator.platform,
			language: navigator.language,
			screenResolution: `${screen.width}x${screen.height}`,
			colorDepth: screen.colorDepth
		};
	}
	async sendError(error: ExtendedError) {
		const extended = <any>error;

		const clientInfo = this.getClientInfo();
		// extended.username = username;
		extended.localTime = new Date(Date.now()).toISOString()
		extended.clientInfo = clientInfo;
		try {
			await ApiWrapper.fetchWithTimeout(`${this.baseUrl}/log/log`, {
				method: "POST",
				headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
				body: JSON.stringify(extended)
			}, 5000);
		} catch (err) {
			console.error(err);
		}
	}

	async login(username: string, overrides?: ConfigOverrides) {
		const accountClient = new AccountApiClient(this.baseUrl, { fetch: (url, init) => ApiWrapper.fetchWithTimeout(url, init) });

		overrides = overrides || <ConfigOverrides>{};
		const populateOverridesFromUrlQuery = () => {
			const p = ServiceProvider.instance.urlParameters;
			if (!overrides.trainingPlan) overrides.trainingPlan = p.get("trainingPlan") || p.get("tp") || undefined;
		};
		populateOverridesFromUrlQuery();

		// minu kami
		const result = await accountClient.loginExt(username, <LoginData>{ overrides: overrides, clientInfo: this.getClientInfo() });
		if (!result.error) {
			if (!result.sessionId) {
				throw new Error('No sessionId provided');
			}

			this.client = new UserSessionApiClient(this.baseUrl, { 
				fetch: (url, init) => {
					if (!init) init = {};
					const headers = init?.headers ? new Headers(init.headers) : new Headers();
					headers.set("Authorization", `Basic ${btoa(result.sessionId)}`);
					headers.set("sessionId", result.sessionId);
					headers.set("username", username);
					init.headers = headers;
					init.cache = "no-cache";
					return ApiWrapper.fetchWithTimeout(url, init);
				}});
		}
		return result;
	}

	async getAvailableActivities() { return await this.call(() => this.client.availableGames()); }
	async getGamesAvailableAndHistory() { 
		const [history, available] = await Promise.all([
			this.call(() => this.client.gameHistory()),
			this.call(() => this.getAvailableActivities())
		]);
		return <GamesInfo>{ available: available || [], history: history || [] };
	}
	private isInPhase: boolean = false;
	private currentEnterPhaseResult?: EnterPhaseResultEx;

	async checkTriggers(triggers?: TriggerTime[]) {
		return await this.call(() => this.client.checkTriggers(triggers || []), true);
	}
	async enterGame(gameId: string) {
		this.isInPhase = false;
		return await this.call(() => this.client.enterGame(gameId));
	}
	async enterPhase(config?: object) {
		if (this.isInPhase) // already called enterPhase - use previously retrieved result
			return this.currentEnterPhaseResult;
		this.currentEnterPhaseResult = await this.call(() => this.client.enterPhase(config));
		this.isInPhase = true;
		return this.currentEnterPhaseResult;
	}
	async exitPhase() { return await this.call(() => this.client.exitPhase())};
	async exitGame() { return await this.call(() => this.client.exitGame())};

	async getConfigurables() { return await this.call(() => this.client.configurables())};
	async nextStimuli() { return await this.call(() => this.client.nextStimuli()); }
	async nextStimuliAndSolution() {
		const start = Date.now();
		const result = await this.call(() => this.client.nextStimuliAndSolution());
		// console.log("get stimsol", Date.now() - start);
		this.isInPhase = !!result;
		return result;
	 }
	async registerResponse(response: any) { 
		// console.log("registerresponse", response);
		return await this.call(() => this.client.responseExtended(response));
		// return await this.call(async () => { const r = await this.client.responseExtended(response); console.log("registerResponse", r); return r; })//this.client.responseExtended(response)); { return this.client.responseExtended(response); });
	}
	async getUserData() { return await this.call(() => this.client.userDataGet()); }
	async patchUserData(patch: {[key: string]: any}, replace?: boolean) { return await this.call(() => this.client.userDataPatch(replace, patch as JsonObject)); }
	async logout() {
		this.isInPhase = false;
		return await this.call(() => this.client.logout());
	};


	protected async call<T>(someCall: () => T | undefined, ignoreError: boolean = false) {
		try {
			return await someCall();
		} catch (err) {
			if (ignoreError) {
				console.error("call error", JSON.stringify(err));
			} else {
				throw err;
			}
		}
	}
	protected async callWithErrorMessage<T>(somecall: () => T | undefined, errorMessage?: string) {
		const result = await somecall();
		if (result == undefined) {
			throw new Error(errorMessage || 'Error!');
		}
		return result;
	}
}

export class ApiWrapperAutologin extends ApiWrapper {
	private username?: string;
	private sessionId?: string;
	constructor(baseUrl: string, defaultUsername: string) {
		super(baseUrl);
		this.username = defaultUsername;
	}
	
	override async login(username: string) {
		const result = await super.login(username);
		this.sessionId = result.sessionId;
		return result;
	}

	protected override async call<T>(someCall: () => T | undefined, ignoreError: boolean = false) {
		if (this.sessionId == null && this.username) {
			await this.login(this.username);
		}

		try {
			//return super.call(() => someCall());
			return await someCall();
		} catch (err) {
			const parseError = (e: any) => {
				if (e instanceof ApiException) return e;
				if (typeof e !== "object") return { message: JSON.stringify(e), status: 0 };
				if (typeof e.status === "number") {
					return { message: e.message as string, status: e.status };
				}
				return null;
			};

			const e2 = parseError(err);
			if (e2?.status == 403 || e2?.status == 401) {
				if (this.username) {
					await this.login(this.username);
					return await someCall();
				}
			}
			if (ignoreError) {
				console.log("call error", e2);
			} else {
				throw err;
			}
		}
	}
}
