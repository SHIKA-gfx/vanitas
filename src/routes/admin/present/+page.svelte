<!--
	/ko/admin/present — 발표 화면 (기말 발표 2026-12-07, docs/006 6-6). 대본은 Claude 문서 "VANITAS 기말 발표 대본".
	- 2026-12-04 다시 만듦: 따로 띄운 전체 화면이 아니라 사이트의 한 화면이다. 왼쪽 목록의 "발표 화면"(관리자 표시가 있을 때만)으로 열고,
	  목록에서 계산기로 갔다가 다시 "발표 화면"을 누르면 마지막으로 본 장부터 이어 간다
	- 관리자 페이지와 같은 확인: 로그인 세션 + is_admin. 내용은 비밀이 아니다 (사이트의 공개 데이터) — 방문자에게 보이지 않게 둔 것은
	  사이트 기능이 아니라 발표 도구라서
	- 발표 중에 확인 때문에 멈추지 않게: 이 탭에서 한 번 확인했으면 다시 묻지 않고, 관리자 표시가 있으면 먼저 그리고 뒤에서 확인한다.
	  확인이 네트워크 오류로 끝나면 그대로 둔다 — "관리자가 아님"·"로그인 없음"이 확실할 때만 닫는다
	- 로그인은 관리자 페이지에서 한다 (여기에는 로그인 칸을 두지 않는다)
-->
<script lang="ts" module>
	// 이 탭(문서)에서 관리자 확인에 성공했는지. 목록으로 화면을 오가도 남는다 → 다시 열 때 기다리지 않는다
	let verified = false;
</script>

<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { getApConfig } from '$lib/data';
	import { gameToday } from '$lib/game-date';
	import { hasAdminMarker } from '$lib/admin-marker';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import { checkAdmin } from '../admin-data';
	import { getSupabase } from '../supabase';
	import Deck from './Deck.svelte';

	type View = { kind: 'loading' } | { kind: 'denied'; message: string } | { kind: 'admin' };
	let view = $state<View>(verified || hasAdminMarker() ? { kind: 'admin' } : { kind: 'loading' });

	const ap = getApConfig();
	const today = gameToday(new Date(), ap.purchase.resetTime, ap.purchase.resetTimezone);
	const adminHref = resolve(localizeHref('/admin') as Pathname);

	onMount(() => {
		if (verified) return;
		const sb = getSupabase();
		if (!sb) {
			view = { kind: 'denied', message: 'Supabase 설정이 없어요 (docs/006 5-4).' };
			return;
		}
		sb.auth.getSession().then(async ({ data: { session } }) => {
			if (!session) {
				view = { kind: 'denied', message: '관리자 페이지에서 먼저 로그인해 주세요.' };
				return;
			}
			try {
				if (await checkAdmin(sb)) {
					verified = true;
					view = { kind: 'admin' };
				} else {
					view = { kind: 'denied', message: '관리자 계정이 아니에요.' };
				}
			} catch (e) {
				// 네트워크 오류: 이미 그리고 있으면 그대로 (발표 중 멈추지 않게)
				if (view.kind !== 'admin') view = { kind: 'denied', message: (e as Error).message };
			}
		});
	});
</script>

<svelte:head>
	<title>발표 | VANITAS</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if view.kind === 'admin'}
	<Deck {today} />
{:else}
	<main class="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
		<PageTitle title="발표 화면" icon="present" />
		{#if view.kind === 'loading'}
			<p class="text-sm text-navy">확인하는 중…</p>
		{:else}
			<Panel>
				<div class="flex flex-col items-start gap-3">
					<p class="text-sm text-ink">{view.message}</p>
					<a
						href={adminHref}
						class="text-sm font-bold text-brand-strong underline underline-offset-2"
						>관리자 페이지로</a
					>
				</div>
			</Panel>
		{/if}
	</main>
{/if}
