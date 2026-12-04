/**
 * 발표 화면 (기말 발표 2026-12-07, docs/006 6-6).
 *
 * 2026-12-04 다시 만듦: 발표 화면도 사이트의 한 화면이다 — 왼쪽 목록에서 "발표 화면"과 계산기를 오가며 발표한다.
 * 목록의 "발표 화면"은 관리자 표시(admin-marker.ts)가 있는 브라우저에서만 보인다. 보안 장치가 아니다 (내용은 공개 데이터).
 */
export const PRESENT_PATH = '/admin/present';

/** 마지막으로 본 장 (0부터). 목록에서 다시 열면 이 장부터 이어 간다. 탭을 닫아도 남도록 localStorage */
export const PRESENT_SLIDE_KEY = 'vanitas:present-slide';

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem'>;

function browserStorage(): Storage | undefined {
	try {
		return globalThis.localStorage;
	} catch {
		return undefined;
	}
}

/** 저장된 장을 0 ~ count − 1로 읽는다. 없거나 깨졌으면 0 */
export function readPresentSlide(
	count: number,
	storage: Reader | undefined = browserStorage()
): number {
	try {
		const n = Number(storage?.getItem(PRESENT_SLIDE_KEY));
		return Number.isInteger(n) ? Math.min(Math.max(n, 0), count - 1) : 0;
	} catch {
		return 0;
	}
}

export function writePresentSlide(n: number, storage: Writer | undefined = browserStorage()): void {
	try {
		storage?.setItem(PRESENT_SLIDE_KEY, String(n));
	} catch {
		// 저장소가 막힌 브라우저 — 다음에 열면 처음 장부터
	}
}
