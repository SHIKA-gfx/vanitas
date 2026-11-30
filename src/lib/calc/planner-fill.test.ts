import { describe, expect, it } from 'vitest';
import { createShortfallFiller, fillShortfall, type FillLever } from './planner-fill';
import { planFromData, type PlannerIncomeInput, type PlannerQuery } from './planner-adapter';

/** 무료 보상을 하나도 받지 않고 AP를 사는 사람 — 바꿀 수 있는 무료 방법이 모두 남아 있다 */
const NOTHING: PlannerIncomeInput = {
	included: [],
	tacticalDaily: 20,
	raidTier: 'bronze',
	participation: 'none',
	subscriptions: { 'monthly-pass': 0, 'half-pass': 0 },
	apPurchasesPerDay: 3
};

const ALL_FREE = [
	'daily-mission',
	'weekly-mission',
	'arona-attendance',
	'tactical-tournament',
	'raid-score',
	'raid-rank',
	'raid-daily-entry',
	'eliminate-raid-score',
	'eliminate-raid-reward',
	'eliminate-raid-daily-entry',
	'event'
];

/** 무료로 바꿀 수 있는 것이 없는 사람 (등급·참여도·전술대회 순위 맨 위, AP 구매 없음) */
const MAXED: PlannerIncomeInput = {
	included: ALL_FREE,
	tacticalDaily: 45,
	raidTier: 'platinum',
	participation: 'full',
	subscriptions: { 'monthly-pass': 0, 'half-pass': 0 },
	apPurchasesPerDay: 0
};

const TODAY = '2026-10-25';
const CRUISE = { recruitId: '2026-11-10-pandemonium-cruise', studentId: 'makoto_swimsuit' };
const FES = { recruitId: '2026-11-17-fes-5-5th', studentId: 'rio' };
const NATSUZORA = { recruitId: '2026-12-22-natsuzora-rerun', studentId: 'seia_swimsuit' };

function query(over: Partial<PlannerQuery>): PlannerQuery {
	return {
		today: TODAY,
		targets: [],
		gems: 0,
		singleTickets: 0,
		tenPullTickets: 0,
		stacks: {},
		mileage: 0,
		income: NOTHING,
		...over
	};
}

/** 단계의 바꾸기를 수급 조건에 그대로 적용한다 (화면이 "수급 계산기에서 바꾸기"로 보내는 값) */
function apply(income: PlannerIncomeInput, lever: FillLever): PlannerIncomeInput {
	switch (lever.kind) {
		case 'source': {
			const next = { ...income, included: [...income.included, lever.id] };
			if (lever.participation === '절반') next.participation = 'half';
			if (lever.participation === '완주') next.participation = 'full';
			return next;
		}
		case 'tacticalRank':
			return { ...income, tacticalDaily: lever.to };
		case 'raidTier':
			return {
				...income,
				raidTier: { 실버: 'silver', 골드: 'gold', 플래티넘: 'platinum' }[lever.to]!
			};
		case 'participation':
			return { ...income, participation: lever.to === '완주' ? 'full' : 'half' };
		case 'apPurchases':
			return { ...income, apPurchasesPerDay: 0 };
		case 'subscription':
			return { ...income, subscriptions: { ...income.subscriptions, [lever.id]: lever.to } };
	}
}

function outcomeOf(q: PlannerQuery, i: number) {
	const r = planFromData(q, { alternatives: false });
	if (r.kind !== 'ok') throw new Error(r.kind);
	return r.result.outcomes[i];
}

/** 첫 목표의 부족 청휘석 (확보면 0) */
function shortfallOf(q: PlannerQuery): number {
	const o = outcomeOf(q, 0);
	return o.kind === 'short' ? o.shortfallGems : 0;
}

/**
 * 첫 목표가 꼭 n개 모자라게 하는 보유 청휘석 (2026-11-30).
 * 이벤트 수급량·레이드 일정이 관리자 페이지에서 바뀌어도 시나리오가 그대로 서게, 숫자를 박지 않고 데이터로 정한다.
 * 보유 0에서의 부족분 − n. 보유 청휘석은 부족분을 1:1로 줄인다
 */
function gemsShortBy(n: number, targets: PlannerQuery['targets'], income: PlannerIncomeInput) {
	const atZero = shortfallOf(query({ gems: 0, targets, income }));
	if (atZero <= n) throw new Error(`보유 0에서도 ${atZero}개만 모자라 시나리오를 만들 수 없다`);
	return atZero - n;
}

/** 첫 목표가 꼭 n개 모자라게 하는 남겨 둘 청휘석 — 남겨 둘 청휘석은 부족분을 1:1로 늘린다 */
function reserveShortBy(n: number, targets: PlannerQuery['targets'], income: PlannerIncomeInput) {
	const BIG = 100_000;
	const surplus = BIG - shortfallOf(query({ gems: 0, reserveGems: BIG, targets, income }));
	return surplus + n;
}

describe('fillShortfall — 언제 계산하나', () => {
	it('확보·불가 목표에는 메우는 방법이 없다', () => {
		expect(fillShortfall(query({ gems: 99999, targets: [FES] }), 0)).toBeNull();
		// 끝난 기간 (저장·공유된 낡은 목표)
		const ended = query({ today: '2026-11-20', targets: [CRUISE] });
		expect(outcomeOf(ended, 0).kind).toBe('unavailable');
		expect(fillShortfall(ended, 0)).toBeNull();
	});

	it('수급 입력이 잘못되면 계산하지 않는다', () => {
		const bad = query({ targets: [FES], income: { ...NOTHING, raidTier: 'diamond' } });
		expect(fillShortfall(bad, 0)).toBeNull();
	});
});

describe('fillShortfall — 무료 방법', () => {
	const q = query({ gems: 15000, targets: [FES] });
	const fill = fillShortfall(q, 0)!;

	it('무료 방법만으로 확보되면 그 단계에서 멈춘다', () => {
		expect(fill.securedAt).toBe(fill.steps.length - 1);
		expect(fill.remaining).toBe(0);
		expect(fill.steps.every((s) => s.kind === 'free')).toBe(true);
		// 마지막 단계 직전까지는 아직 부족, 부족은 단계마다 줄어든다
		const remaining = fill.steps.map((s) => s.remainingAfter);
		expect(remaining.at(-1)).toBe(0);
		for (let i = 1; i < remaining.length; i++) expect(remaining[i]).toBeLessThan(remaining[i - 1]);
	});

	it('효과가 큰 순서로 고른다 — 이 경우 AP 구매 줄이기가 먼저', () => {
		expect(fill.steps[0].lever).toEqual({ kind: 'apPurchases', from: 3 });
		const worth = fill.steps.map((s) => s.gainGems + s.gainTickets * 1200);
		for (const w of worth) expect(w).toBeGreaterThan(0);
		for (let i = 1; i < worth.length; i++) expect(worth[i]).toBeLessThanOrEqual(worth[i - 1]);
	});

	it('다시 돌린 결과와 같다 — 단계를 모두 적용하면 확보, 마지막 하나를 빼면 부족', () => {
		const levers = fill.steps.map((s) => s.lever);
		const all = levers.reduce(apply, NOTHING);
		expect(outcomeOf({ ...q, income: all }, 0).kind).toBe('secured');
		const butLast = levers.slice(0, -1).reduce(apply, NOTHING);
		expect(outcomeOf({ ...q, income: butLast }, 0)).toMatchObject({
			kind: 'short',
			shortfallGems: fill.steps.at(-2)!.remainingAfter
		});
	});

	it('이벤트를 받지 않고 참여도가 "미참여"면, 켜기와 참여도 한 단계를 한 방법으로 본다', () => {
		const event = fill.steps.find((s) => s.lever.kind === 'source' && s.lever.id === 'event');
		expect(event?.lever).toMatchObject({ participation: '절반' });
		// 참여도는 이미 한 단계 올렸으므로 따로 또 올리지 않는다
		expect(fill.steps.some((s) => s.lever.kind === 'participation')).toBe(false);
	});

	it('10회 모집 티켓으로 받는 보상도 그 픽업까지 받는 장수로 센다 (1장 = 10연 = 1,200개로 비교)', () => {
		const ticket = fill.steps.find(
			(s) => s.lever.kind === 'source' && s.lever.id === 'eliminate-raid-reward'
		)!;
		expect(ticket).toMatchObject({ gainGems: 0, gainTickets: 1 });
		const i = fill.steps.indexOf(ticket);
		expect(fill.steps[i - 1].remainingAfter - ticket.remainingAfter).toBe(1200);
	});
});

describe('fillShortfall — 한 단계 위', () => {
	it('전술대회는 지금 일일 보상보다 많은 첫 순위 금액으로 올린다 (20 → 25개, 101~200위)', () => {
		// 다른 무료 방법은 다 쓴 상태라 전술대회만 남는다. 113개 부족 — 5개 × 29일이면 메워진다.
		// 부족분이 수급 데이터(이벤트·레이드 일정)를 따라 바뀌지 않게, 보유 청휘석을 부족분에서 거꾸로 정한다
		const income = { ...MAXED, tacticalDaily: 20 };
		const q = query({ gems: gemsShortBy(113, [FES], income), targets: [FES], income });
		expect(outcomeOf(q, 0)).toMatchObject({ kind: 'short', shortfallGems: 113 });
		const fill = fillShortfall(q, 0)!;
		expect(fill.securedAt).toBe(0);
		expect(fill.steps[0]).toMatchObject({
			kind: 'free',
			lever: { kind: 'tacticalRank', from: 20, to: 25, rank: '101~200위' },
			gainGems: 145
		});
	});

	it('한 단계만 올린다 — 모자라도 두 번 올리지 않는다', () => {
		const q = query({ gems: 5000, targets: [FES], income: { ...MAXED, tacticalDaily: 20 } });
		const fill = fillShortfall(q, 0)!;
		expect(fill.steps.filter((s) => s.lever.kind === 'tacticalRank')).toHaveLength(1);
	});

	it('이미 1위(45개)면 전술대회는 더 올리지 않는다', () => {
		const fill = fillShortfall(query({ gems: 8000, targets: [FES], income: MAXED }), 0)!;
		expect(fill.steps.length).toBeGreaterThan(0);
		expect(fill.steps.every((s) => s.kind === 'paid')).toBe(true);
	});
});

describe('fillShortfall — 과금과 한계', () => {
	it('무료로 모자라면 정액 상품을 이어서 더한다 — 과금은 무료 뒤에만', () => {
		const q = query({ gems: 5000, targets: [FES], income: { ...MAXED, participation: 'half' } });
		const fill = fillShortfall(q, 0)!;
		const kinds = fill.steps.map((s) => s.kind);
		expect(kinds[0]).toBe('free');
		const firstPaid = kinds.indexOf('paid');
		expect(firstPaid).toBeGreaterThan(0);
		expect(kinds.slice(firstPaid).every((k) => k === 'paid')).toBe(true);
		// 그 픽업(11/17~11/23 뽑기, 29일째)까지 받으려면 30일 상품 1회
		expect(fill.steps[firstPaid].lever).toMatchObject({ kind: 'subscription', from: 0, to: 1 });
	});

	it('정액 상품으로 확보되면, 확보되는 가장 적은 구매 횟수로 줄인다', () => {
		// 무료는 다 받고 있고, 남겨 둘 청휘석 때문에 978개 모자라다 (남겨 둘 청휘석을 부족분에서 거꾸로 정한다).
		// 그 픽업(12월 말, 60일 넘게 뒤)까지 받으려면 30일 상품 3회지만 1회(1,592개)로 확보된다
		const reserveGems = reserveShortBy(978, [NATSUZORA], MAXED);
		const base = query({ gems: 0, reserveGems, targets: [NATSUZORA], income: MAXED });
		expect(outcomeOf(base, 0)).toMatchObject({ kind: 'short', shortfallGems: 978 });
		const fill = fillShortfall(base, 0)!;
		expect(fill.securedAt).toBe(0);
		expect(fill.steps[0]).toMatchObject({
			lever: { kind: 'subscription', id: 'monthly-pass', from: 0, to: 1 },
			gainGems: 1592
		});
	});

	it('다 바꿔도 모자라면 남은 부족분을 알린다', () => {
		// 만마선은 무료 모집 200회로 확보되므로(2026-11-10) 페스로 본다
		const q = query({
			gems: 0,
			targets: [FES],
			income: {
				...MAXED,
				subscriptions: { 'monthly-pass': 'continuous', 'half-pass': 'continuous' }
			}
		});
		const fill = fillShortfall(q, 0)!;
		const before = outcomeOf(q, 0);
		expect(fill.steps).toEqual([]);
		expect(fill.securedAt).toBeNull();
		expect(fill.remaining).toBe(before.kind === 'short' ? before.shortfallGems : -1);
	});
});

describe('fillShortfall — 다른 목표와의 관계', () => {
	const q = query({ gems: 15000, targets: [FES, NATSUZORA] });

	it('도중에 함께 확보되는 목표와, 이 목표가 확보되며 밀려나는 목표를 알린다', () => {
		const fill = fillShortfall(q, 0)!;
		expect(fill.securedAt).not.toBeNull();
		const also = fill.steps.flatMap((s) => s.alsoSecured);
		// 2순위(12월 말)가 먼저 확보됐다가, 1순위가 확보되며 밀려난다 — 밀려난 목표의 새 부족분도 함께
		expect(also).toContain(1);
		const lost = fill.steps.at(-1)!.alsoLost;
		expect(lost.map((l) => l.index)).toEqual([1]);
		const levers = fill.steps.map((s) => s.lever);
		const after = outcomeOf({ ...q, income: levers.reduce(apply, NOTHING) }, 1);
		expect(after).toMatchObject({ kind: 'short', shortfallGems: lost[0].shortfallGems });
	});

	it('한 계산기로 여러 목표를 계산해도 따로 계산한 것과 같다', () => {
		const filler = createShortfallFiller(q);
		for (const i of [0, 1]) expect(filler(i)).toEqual(fillShortfall(q, i));
	});
});

describe('fillShortfall — 확률 목표 (v0.3, docs/007 10-2)', () => {
	const half = { ...FES, goal: { kind: 'half' as const } };

	it('확률 목표도 메운다 — 계획에 들면(도전) 멈춘다', () => {
		const q = query({ gems: 3000, targets: [half] });
		expect(outcomeOf(q, 0)).toMatchObject({ kind: 'short', goal: 'half' });
		const fill = fillShortfall(q, 0)!;
		expect(fill.securedAt).toBe(fill.steps.length - 1);
		expect(fill.remaining).toBe(0);
		const levers = fill.steps.map((s) => s.lever);
		expect(outcomeOf({ ...q, income: levers.reduce(apply, NOTHING) }, 0).kind).toBe('attempt');
		const butLast = levers.slice(0, -1).reduce(apply, NOTHING);
		expect(outcomeOf({ ...q, income: butLast }, 0)).toMatchObject({
			kind: 'short',
			shortfallGems: fill.steps.at(-2)?.remainingAfter ?? 0
		});
	});

	it('반천장까지는 확정보다 덜 바꿔도 된다 (같은 사람·같은 목표)', () => {
		const q = query({ gems: 3000, targets: [half] });
		const pity = fillShortfall(query({ gems: 3000, targets: [FES] }), 0)!;
		const fill = fillShortfall(q, 0)!;
		expect(fill.steps.length).toBeLessThanOrEqual(pity.steps.length);
		expect(outcomeOf(q, 0)).toMatchObject({ kind: 'short' });
		const shortHalf = outcomeOf(q, 0);
		const shortPity = outcomeOf(query({ gems: 3000, targets: [FES] }), 0);
		if (shortHalf.kind === 'short' && shortPity.kind === 'short')
			expect(shortHalf.shortfallGems).toBeLessThan(shortPity.shortfallGems);
	});
});
