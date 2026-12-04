import { describe, expect, it } from 'vitest';
import { PRESENT_SLIDE_KEY, readPresentSlide, writePresentSlide } from './present';

function memory(initial: Record<string, string> = {}) {
	const data = { ...initial };
	return {
		data,
		getItem: (k: string) => data[k] ?? null,
		setItem: (k: string, v: string) => {
			data[k] = v;
		}
	};
}

describe('발표 화면 마지막 장', () => {
	it('저장한 장을 그대로 읽는다', () => {
		const s = memory();
		writePresentSlide(4, s);
		expect(s.data[PRESENT_SLIDE_KEY]).toBe('4');
		expect(readPresentSlide(10, s)).toBe(4);
	});

	it('없거나 깨졌으면 처음 장, 장 수가 줄었으면 마지막 장으로', () => {
		expect(readPresentSlide(10, memory())).toBe(0);
		expect(readPresentSlide(10, memory({ [PRESENT_SLIDE_KEY]: 'x' }))).toBe(0);
		expect(readPresentSlide(10, memory({ [PRESENT_SLIDE_KEY]: '2.5' }))).toBe(0);
		expect(readPresentSlide(10, memory({ [PRESENT_SLIDE_KEY]: '-3' }))).toBe(0);
		expect(readPresentSlide(10, memory({ [PRESENT_SLIDE_KEY]: '12' }))).toBe(9);
	});

	it('저장소를 쓸 수 없으면 처음 장', () => {
		const broken = {
			getItem: () => {
				throw new Error('blocked');
			}
		};
		expect(readPresentSlide(10, broken)).toBe(0);
	});
});
