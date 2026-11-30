// index.ts의 수급원·일정표 조회 함수 테스트. index.test.ts에 합쳐도 된다.
import { describe, expect, it } from 'vitest';
import { addDays } from '$lib/game-date';
import {
	getIncomeSources,
	getSchedule,
	listEvents,
	listIncomePresets,
	listRaidSeasons
} from './index';

describe('수급원', () => {
	it('프리셋은 메모 키(_comment)를 빼고 파일 순서대로', () => {
		expect(listIncomePresets().map((p) => p.id)).toEqual(['full', 'major', 'loginOnly']);
	});

	it('프리셋은 무료 수급원만 가리킨다', () => {
		const ids = new Set(getIncomeSources().sources.map((s) => s.id));
		for (const p of listIncomePresets()) for (const id of p.include) expect(ids.has(id)).toBe(true);
	});
});

describe('레이드 시즌', () => {
	it('목록 안은 그대로, 목록이 끝나면 28일 주기로 이어 붙인다', () => {
		// 일정표는 관리자 페이지에서 늘어나므로 마지막 시즌을 데이터에서 읽는다
		const schedule = getSchedule();
		const listedLast = schedule.raids.filter((r) => r.kind === 'grandAssault').at(-1)!;
		const { intervalDays, durationDays } = schedule.cadence.grandAssault;
		expect([intervalDays, durationDays]).toEqual([28, 7]);

		const seasons = listRaidSeasons('grandAssault', addDays(listedLast.start, intervalDays * 3));
		const last = seasons.filter((s) => !s.projected).at(-1);
		expect(last).toMatchObject({ season: listedLast.season, start: listedLast.start });

		const projected = seasons.filter((s) => s.projected);
		expect(projected.map((s) => [s.season, s.start, s.end])).toEqual(
			[1, 2, 3].map((k) => [
				listedLast.season + k,
				addDays(listedLast.start, intervalDays * k),
				addDays(listedLast.start, intervalDays * k + durationDays)
			])
		);
		expect(projected.every((s) => s.status === 'estimated')).toBe(true);
	});

	it('until 뒤에 시작하는 시즌은 뺀다', () => {
		const seasons = listRaidSeasons('totalAssault', '2026-09-30');
		expect(seasons.at(-1)?.season).toBe(86);
		expect(seasons.some((s) => s.projected)).toBe(false);
	});
});

describe('이벤트', () => {
	it('시작일 순서, 목록 밖은 추정하지 않는다', () => {
		const events = listEvents();
		const starts = events.map((e) => e.start);
		expect(starts).toEqual([...starts].sort());
		// 목록 밖을 추정해 붙이지 않는다 — 일정표의 이벤트 그대로
		expect(events).toEqual(getSchedule().events);
	});
});
