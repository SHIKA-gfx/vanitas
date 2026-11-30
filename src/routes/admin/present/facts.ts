/**
 * 발표 화면(/admin/present)에 쓰는 숫자와 시연 링크 (2026-11-30, 기말 발표 12-07).
 *
 * 게임 값은 박지 않는다 — 계산기와 같은 데이터·같은 계산 함수에서 읽는다.
 * 관리자 페이지에서 데이터를 고치면 발표 화면의 숫자도 다음 배포에서 따라 바뀐다.
 */
import {
	chargeProbAtLeastOne,
	gemPullsToReach,
	probAtLeastOne,
	type ChargeRule,
	type MileageInput
} from '$lib/calc/gacha';
import { defaultTargetGroup } from '$lib/calc/gacha-adapter';
import { planFromData, TEN_PULL_TICKET_PULLS } from '$lib/calc/planner-adapter';
import { incomeDefaults, toIncomeInput } from '$lib/state/income-settings';
import {
	getBannerType,
	getGameConfig,
	getIncomeSources,
	listRecruits,
	resolveRecruitId
} from '$lib/data';
import sourcesJson from '../../../../data/sources.json';
import { storyDoc } from '$lib/story/data';

export interface PresentFacts {
	/** 모집 1회·10회 청휘석 */
	single: number;
	ten: number;
	/** ★3 전체 확률·픽업 학생 확률 (%) — 통상 픽업 배너 */
	star3Rate: number;
	pickupRate: number;
	/** 반천장·천장 연 수, 반천장에서 픽업이 나올 확률 (0~1) */
	softPity: number;
	softPickupChance: number;
	hardPity: number;
	/** 스택 종류 이름 (모집 스택, 특별 스택) */
	stackNames: string[];
	/** 천장까지 단순 계산 (천장 × 1회) */
	pityGemsNaive: number;
	/** 마일리지 티켓을 뺀, 스택 0에서 천장까지 청휘석 */
	pityGems: number;
	/** 천장까지 가는 동안 받는 마일리지 티켓 연 수 */
	mileagePulls: number;
	/** 반천장 없이 반천장 연 수만큼 뽑았을 때 나올 확률 (0~1) */
	probPlain: number;
	/** 스택 0에서 반천장까지 나올 확률 — 반천장 50% 포함 */
	probSoft: number;
	/** 천장 전(천장 − 1연까지) 나올 확률 */
	probBeforePity: number;
	/** 오늘 이후에 끝나는 미래시 */
	recruits: { total: number; estimated: number; announced: number; lastEnd: string | null };
	sources: number;
	/** 이벤트 하나를 완주하면 받는 청휘석 (실측으로 고친 값) */
	eventGems: number;
	eventVerified: boolean;
	story: { main: number; events: number };
}

export function presentFacts(today: string): PresentFacts {
	const config = getGameConfig();
	const cs = config.chargeSystem;
	const groups = getBannerType('pickup_normal').rateGroups.default ?? [];
	const target = defaultTargetGroup(getBannerType('pickup_normal'));
	const p = (target?.rate ?? 0) / 100;
	const rule: ChargeRule = {
		half: cs.softPity.count,
		halfPickupChance: cs.softPity.pickupChance,
		full: cs.hardPity.count,
		perPull: cs.perPull
	};
	const mileage: MileageInput = {
		current: 0,
		ticketAt: cs.mileage.tenPullTicketAt,
		pullsPerTicket: TEN_PULL_TICKET_PULLS,
		perPull: cs.mileage.perPull
	};
	const { gemPulls } = gemPullsToReach(cs.hardPity.count, 0, mileage);
	const upcoming = listRecruits({ from: today });
	const event = getIncomeSources().sources.find((s) => s.id === 'event');

	return {
		single: config.recruitCost.single,
		ten: config.recruitCost.ten,
		star3Rate: groups.filter((g) => g.rarity === 3).reduce((sum, g) => sum + g.rate, 0),
		pickupRate: target?.rate ?? 0,
		softPity: cs.softPity.count,
		softPickupChance: cs.softPity.pickupChance,
		hardPity: cs.hardPity.count,
		stackNames: cs.chargeTypes.map((t) => t.name),
		pityGemsNaive: cs.hardPity.count * config.recruitCost.single,
		pityGems: gemPulls * config.recruitCost.single,
		mileagePulls: cs.hardPity.count - gemPulls,
		probPlain: probAtLeastOne(p, cs.softPity.count),
		probSoft: chargeProbAtLeastOne(p, 0, cs.softPity.count, rule),
		probBeforePity: chargeProbAtLeastOne(p, 0, cs.hardPity.count - 1, rule),
		recruits: {
			total: upcoming.length,
			estimated: upcoming.filter((r) => r.status === 'estimated').length,
			announced: upcoming.filter((r) => r.status === 'announced').length,
			lastEnd: upcoming.at(-1)?.end ?? null
		},
		sources: Object.keys(sourcesJson.sources).length,
		eventGems: event?.amount ?? 0,
		eventVerified: event?.verified ?? false,
		story: { main: storyDoc.main.length, events: storyDoc.events.length }
	};
}

// ---------------------------------------------------------------------------
// 시연 링크 — 결과 공유 링크와 같은 모양이라, 누르면 그 입력값으로 계산기가 열린다 (공유 보기)

/**
 * 플래너 시연의 보유 청휘석을 오늘 날짜로 정한다 (2026-11-30, 프로젝트 문서 claude/final-presentation-script.md).
 *
 * 보여 주려는 것: 같은 청휘석으로 목표 3명을 고를 때, 픽업이 흩어져 있으면 모두 확보되고
 * 몰려 있으면 3순위가 조금(1,000개대) 모자라 "메우는 방법"으로 이어진다.
 * 날마다 수급이 200개 넘게 늘어 고정값이면 연습한 날과 발표 날의 결과가 달라지므로,
 * 몰린 3명이 보유 0에서 모자라는 양을 계산해 1,000개 단위로 정한다 → 3순위 부족분은 늘 1,000 ~ 1,999개.
 * 시연 링크에는 수급 조건을 싣지 않는다 — 받은 쪽은 기본 수급 조건(전체 임무)으로 계산한다
 */
export const DEMO_SHORT_MIN = 1000;

export function demoGems(today: string): number {
	const income = toIncomeInput(incomeDefaults(today), 0);
	const targets = DEMO_TARGETS.clustered.map((key) => {
		const [recruitId, studentId] = key.split('~');
		return { recruitId, studentId };
	});
	// 셋 모두 들어가는 보유 청휘석을 찾는다: 부족한 목표의 부족분만큼 보유를 늘려 다시 계산 (보유는 부족분을 1:1로 줄인다)
	let fits = 0;
	for (let i = 0; i <= targets.length; i++) {
		const r = planFromData({
			today,
			targets,
			gems: fits,
			singleTickets: 0,
			tenPullTickets: 0,
			stacks: {},
			mileage: 0,
			income
		});
		if (r.kind !== 'ok') return 0;
		const short = r.result.outcomes.find((o) => o.kind === 'short');
		if (!short || short.kind !== 'short') break;
		fits += short.shortfallGems;
	}
	// 1,000개 단위로 내려 3순위가 DEMO_SHORT_MIN ~ +999개 모자라게
	return Math.max(0, Math.floor((fits - DEMO_SHORT_MIN) / 1000) * 1000);
}

/** 시연에 쓰는 목표 (기간 id~학생 id). 기간 날짜가 바뀌어도 예전 id는 플래너가 이어 준다 */
export const DEMO_TARGETS = {
	spread: [
		'2026-12-08-dive-into-ocean~kokoro',
		'2027-01-05-its-our-engine~anna',
		'2027-03-09-art-on-strings~urara'
	],
	clustered: [
		'2026-12-08-dive-into-ocean~kokoro',
		'2026-12-08-dive-into-ocean~kotone',
		'2026-12-22-natsuzora-rerun~seia_swimsuit'
	]
} as const;

export interface DemoLink {
	id: string;
	label: string;
	/** 로케일 없는 경로 (화면이 localizeHref·resolve로 감싼다) */
	path: '/planner' | '/pity' | '/income' | '/extra/story' | '/admin';
	/** 공유 링크 쿼리 (짧은 이름은 각 화면의 공유 칸과 같다) */
	query: string;
	/** 열고 나서 할 일 한 줄 (발표자용) */
	hint: string;
}

const q = (params: Record<string, string>) => new URLSearchParams(params).toString();

export function demoLinks(gems: number): Record<string, DemoLink> {
	return {
		plannerSpread: {
			id: 'plannerSpread',
			label: '시연 ① 흩어진 3명',
			path: '/planner',
			query: q({ g: String(gems), tg: DEMO_TARGETS.spread.join(',') }),
			hint: '결과판 → 기간별 계획 → 잔고 곡선'
		},
		plannerClustered: {
			id: 'plannerClustered',
			label: '시연 ② 몰린 3명',
			path: '/planner',
			query: q({ g: String(gems), tg: DEMO_TARGETS.clustered.join(',') }),
			hint: '부족 → 메우는 방법 → ▲ 우선순위 → 반천장'
		},
		pity: {
			id: 'pity',
			label: '천장·확률 계산기',
			path: '/pity',
			query: q({ g: '10000' }),
			hint: '모집 스택 0 → 100 → 150'
		},
		income: {
			id: 'income',
			label: '청휘석 수급 계산기',
			path: '/income',
			query: q({ buy: '6' }),
			hint: 'AP 구매 6회 → 모집 연차 환산, 3회로 줄이기'
		},
		story: {
			id: 'story',
			label: '스토리 길잡이',
			path: '/extra/story',
			query: '',
			hint: '진행도 고르기 → 접기 → 작중 시간순'
		},
		admin: {
			id: 'admin',
			label: '관리자 페이지',
			path: '/admin',
			query: '',
			hint: '미래시 목록 → 기간 열기 → 변경 기록'
		}
	};
}

/** 시연 목표가 지금 미래시에 있는지 (발표 전 점검용 — 테스트와 화면이 같이 쓴다) */
export function missingDemoTargets(): string[] {
	const recruits = listRecruits();
	return [...DEMO_TARGETS.spread, ...DEMO_TARGETS.clustered].filter((key) => {
		const [periodId, studentId] = key.split('~');
		const period = recruits.find((r) => r.id === resolveRecruitId(periodId));
		return !period?.banners.some((b) => b.students.includes(studentId));
	});
}
