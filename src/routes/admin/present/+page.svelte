<!--
	/ko/admin/present — 발표 화면 (2026-11-30, 기말 발표 12-07). 대본은 프로젝트 문서 claude/final-presentation-script.md.
	- 관리자 페이지와 같은 확인: 로그인 세션 + is_admin. 관리자가 아니면 발표 화면을 그리지 않는다
	- 내용은 비밀이 아니다 (사이트의 공개 데이터). 방문자에게 보이지 않게 둔 것은 사이트 기능이 아니라 발표 도구라서
	- 로그인은 관리자 페이지에서 한다 (여기에는 로그인 칸을 두지 않는다)
-->
<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { getApConfig } from '$lib/data';
	import { gameToday } from '$lib/game-date';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import { checkAdmin } from '../admin-data';
	import { getSupabase } from '../supabase';
	import Deck from './Deck.svelte';

	type View = { kind: 'loading' } | { kind: 'denied'; message: string } | { kind: 'admin' };
	let view = $state<View>({ kind: 'loading' });

	const ap = getApConfig();
	const today = gameToday(new Date(), ap.purchase.resetTime, ap.purchase.resetTimezone);
	const adminHref = resolve(localizeHref('/admin') as Pathname);

	onMount(() => {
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
				view = (await checkAdmin(sb))
					? { kind: 'admin' }
					: { kind: 'denied', message: '관리자 계정이 아니에요.' };
			} catch (e) {
				view = { kind: 'denied', message: (e as Error).message };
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
		<PageTitle title="발표 화면" />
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
