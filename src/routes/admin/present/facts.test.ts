import { describe, expect, it } from 'vitest';
import { planFromData } from '$lib/calc/planner-adapter';
import { getGameConfig, getIncomeSources, listRecruits } from '$lib/data';
import { incomeDefaults, toIncomeInput } from '$lib/state/income-settings';
import { DEMO_SHORT_MIN, DEMO_TARGETS, countServerLogic, demoGems, presentFacts } from './facts';

// 발표 화면의 숫자는 데이터에서 읽는다 — 값을 박지 않고 데이터와 맞는지만 본다
const TODAY = '2026-12-07';

describe('presentFacts', () => {
	const f = presentFacts(TODAY);
	const cs = getGameConfig().chargeSystem;

	it('천장 비용 = (천장 − 마일리지 티켓 연 수) × 1회', () => {
		expect(f.pityGemsNaive).toBe(cs.hardPity.count * f.single);
		expect(f.pityGems).toBe((f.hardPity - f.mileagePulls) * f.single);
		// 티켓은 10연 단위, 천장 안에서 받는 장수만큼
		const tickets = cs.mileage.tenPullTicketAt.filter((t) => t < cs.hardPity.count).length;
		expect(f.mileagePulls).toBe(tickets * 10);
	});

	it('확률: 반천장이 있으면 같은 연 수에서 더 높고, 천장 전 확률은 1보다 작다', () => {
		expect(f.probSoft).toBeGreaterThan(f.probPlain);
		expect(f.probBeforePity).toBeGreaterThan(f.probSoft);
		expect(f.probBeforePity).toBeLessThan(1);
	});

	it('★3 전체 확률은 픽업 확률보다 크다, 스택 종류 이름은 game-config 그대로', () => {
		expect(f.star3Rate).toBeGreaterThan(f.pickupRate);
		expect(f.stackNames).toEqual(cs.chargeTypes.map((t) => t.name));
	});

	it('미래시 수는 오늘 이후에 끝나는 기간, 이벤트 청휘석은 수급원 데이터', () => {
		const upcoming = listRecruits({ from: TODAY });
		expect(f.recruits.total).toBe(upcoming.length);
		expect(f.recruits.estimated + f.recruits.announced).toBe(upcoming.length);
		expect(f.eventGems).toBe(getIncomeSources().sources.find((s) => s.id === 'event')!.amount);
	});
});

describe('countServerLogic', () => {
	it('함수 이름과 변경 기록 트리거가 걸린 표를 겹치지 않게 센다', () => {
		const sql = [
			'create function public.a() returns void as $$ $$;\ncreate or replace function public.a() returns void as $$ $$;',
			'CREATE FUNCTION public.b() returns int as $$ select 1 $$;',
			'create trigger log after insert or update or delete on public.x for each row execute function public.log_change();',
			'create trigger log after insert or update or delete on public.x for each row execute function public.log_change();\ncreate trigger touch before update on public.y for each row execute function public.t();'
		];
		expect(countServerLogic(sql)).toEqual({ sqlFunctions: 2, loggedTables: 1 });
	});

	it('레포의 마이그레이션에는 서버 로직이 있다', () => {
		const { server } = presentFacts(TODAY);
		expect(server.sqlFunctions).toBeGreaterThan(0);
		expect(server.loggedTables).toBeGreaterThan(0);
	});
});

describe('시연 목표', () => {
	it('시연 목표 키는 "기간 id~학생 id" 모양', () => {
		for (const key of [...DEMO_TARGETS.spread, ...DEMO_TARGETS.clustered]) {
			expect(key).toMatch(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+~[a-z][a-z0-9_]*$/);
		}
	});
});

describe('demoGems', () => {
	// 데이터에 따라 값은 달라진다 — 만든 방법대로 3순위가 1,000개대로 모자라는지만 본다
	const targets = DEMO_TARGETS.clustered.map((key) => {
		const [recruitId, studentId] = key.split('~');
		return { recruitId, studentId };
	});
	const run = (gems: number) =>
		planFromData({
			today: TODAY,
			targets,
			gems,
			singleTickets: 0,
			tenPullTickets: 0,
			stacks: {},
			mileage: 0,
			income: toIncomeInput(incomeDefaults(TODAY), 0)
		});

	it('1,000개 단위, 몰린 3명은 1·2순위 확보 + 3순위만 1,000개대 부족', () => {
		const gems = demoGems(TODAY);
		expect(gems % 1000).toBe(0);
		const r = run(gems);
		if (r.kind !== 'ok') throw new Error(r.kind);
		const [a, b, c] = r.result.outcomes;
		expect([a.kind, b.kind, c.kind]).toEqual(['secured', 'secured', 'short']);
		if (c.kind !== 'short') throw new Error('short');
		expect(c.shortfallGems).toBeGreaterThanOrEqual(DEMO_SHORT_MIN);
		expect(c.shortfallGems).toBeLessThan(DEMO_SHORT_MIN + 1000);
	});
});
