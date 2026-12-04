<!--
	발표 화면 (기말 발표 2026-12-07, docs/006 6-6). 관리자로 로그인한 브라우저에서만 보인다.

	2026-12-04 다시 만듦 (사용자 리허설 피드백)
	- 사이트의 한 화면이다: 왼쪽 목록이 그대로 보이고, 목록의 "발표 화면" ↔ 계산기를 오가며 발표한다.
	  예전처럼 화면 위에 띄운 전체 화면 + 시연 단추(공유 링크)는 "데모를 트는" 느낌이라 뺐다 — 시연은 내 사이트를 그대로 쓴다
	- 마지막으로 본 장을 기억한다 ($lib/present.ts) → 계산기에서 돌아오면 그 장부터
	- 10장: 표지 · 모집(+ 스택) · 미래시 · 플래너 계산 · 서버와 클라이언트 · 클라이언트 설계 · 데이터가 바뀌는 길 · 디자인 · 데이터 신뢰 · 감사합니다
	- 크기 단계 (12-04 저녁): 장 제목 1.9em · 핵심 문장 1.2em 안팎 · 판 안 글 0.8em 안팎 · 보조 0.7em. 판은 한 장에 셋 안팎
	- 글자 크기는 판 크기(컨테이너 쿼리)에서 정하고 안쪽은 em으로 — 목록 폭을 뺀 1024 ~ 1920px 화면에서 같은 비율로 들어간다
	- 게임 값은 facts.ts가 데이터·계산 함수에서 읽는다 (박지 않는다)
	- 키보드: → PageDown Space 다음 / ← PageUp 이전 / Home End / F 전체 화면(왼쪽 목록까지 함께). 발표용 리모컨은 PageUp·PageDown을 보낸다
	- 모션은 상태 변화 전달용만 (디자인 문서 1-2 원칙 6) — 장을 넘길 때 효과를 넣지 않는다
	- 문구는 한국어만 (관리자 화면이라 메시지 파일에 넣지 않는다)
-->
<script lang="ts">
	import Badge from '$lib/components/Badge.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import VanitasSymbol from '$lib/components/VanitasSymbol.svelte';
	import { formatDate, formatInt, formatPercent, formatRate } from '$lib/format';
	import { readPresentSlide, writePresentSlide } from '$lib/present';
	import { demoGems, missingDemoTargets, presentFacts } from './facts';

	let { today }: { today: string } = $props();

	const f = $derived(presentFacts(today));
	// 플래너 시연의 보유 청휘석 — 오늘 날짜로 정한다 (facts.ts demoGems). 발표자가 플래너에 이 값을 넣는다
	const gems = $derived(demoGems(today));
	const missing = missingDemoTargets();

	const TITLES = [
		'VANITAS',
		'학생을 데려오는 법',
		'미래시',
		'픽업 플래너의 계산',
		'서버와 클라이언트',
		'클라이언트 설계',
		'데이터가 바뀌는 길',
		'디자인',
		'추정은 추정이라고',
		'감사합니다'
	];

	// 브라우저에서만 그린다(ssr = false) → 처음부터 저장된 장으로 (1장이 잠깐 보였다 넘어가지 않게)
	let slide = $state(readPresentSlide(TITLES.length));

	function go(n: number) {
		slide = Math.min(Math.max(n, 0), TITLES.length - 1);
		writePresentSlide(slide);
	}

	function toggleFullscreen() {
		if (document.fullscreenElement) document.exitFullscreen();
		else document.documentElement.requestFullscreen?.();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const t = e.target as HTMLElement | null;
		if (t?.closest('input, textarea, select, [contenteditable]')) return;
		const next = ['ArrowRight', 'PageDown', ' '].includes(e.key);
		const prev = ['ArrowLeft', 'PageUp'].includes(e.key);
		const fullscreen = e.key === 'f' || e.key === 'F';
		if (next || prev || fullscreen || e.key === 'Home' || e.key === 'End') e.preventDefault();
		if (next) go(slide + 1);
		else if (prev) go(slide - 1);
		else if (e.key === 'Home') go(0);
		else if (e.key === 'End') go(TITLES.length - 1);
		else if (fullscreen) toggleFullscreen();
	}

	const pct = (p: number) => formatPercent(p);
	const softAt = $derived((f.softPity / f.hardPity) * 100);
</script>

<svelte:window {onkeydown} />

{#snippet heading(kicker: string, title: string)}
	<!-- 오른쪽 위 홈 링크 원(레이아웃)과 겹치지 않게 오른쪽을 비운다 -->
	<header class="flex shrink-0 flex-col gap-[0.15em] pr-16">
		<span class="text-[0.75em] font-bold tracking-wide text-navy/80">{kicker}</span>
		<h1 class="text-[1.9em] leading-tight font-bold text-ink">{title}</h1>
	</header>
{/snippet}

{#snippet stat(label: string, value: string, note: string)}
	<div class="flex flex-col gap-[0.2em] rounded-xl bg-slot px-[0.8em] py-[0.6em]">
		<span class="text-[0.8em] text-navy">{label}</span>
		<span class="font-num text-[1.5em] leading-none font-bold text-ink">{value}</span>
		<span class="text-[0.7em] text-navy">{note}</span>
	</div>
{/snippet}

{#snippet tag(label: string)}
	<span
		class="inline-block -skew-x-30 self-start rounded-[3px_8px] bg-navy px-[0.6em] py-[0.15em] text-[0.7em] font-bold text-white"
		><span class="inline-block skew-x-30">{label}</span></span
	>
{/snippet}

{#snippet server(label: string, where: string, items: string[])}
	<div
		class="flex items-center gap-[0.9em] rounded-xl border border-white bg-surface/92 px-[0.9em] py-[0.6em] shadow-e1"
	>
		<div class="flex w-[9em] shrink-0 flex-col gap-[0.25em]">
			{@render tag(label)}
			<span class="text-[0.66em] leading-tight text-navy">{where}</span>
		</div>
		<span class="text-[0.76em] leading-snug">{items.join(' · ')}</span>
	</div>
{/snippet}

{#snippet arrow(label: string, both = false)}
	<!-- 판 사이의 화살표. 글자는 배경 위라 navy (디자인 문서 5-19 대비 규칙) -->
	<div class="flex flex-col items-center justify-center gap-[0.3em] text-navy">
		<span class="text-center text-[0.62em] leading-tight">{label}</span>
		<svg viewBox="0 0 48 12" class="w-full" fill="none" stroke="currentColor" stroke-width="2">
			<path d="M3 6h42" stroke-linecap="round" />
			<path d="M39 1l6 5-6 5" stroke-linecap="round" stroke-linejoin="round" />
			{#if both}<path d="M9 1L3 6l6 5" stroke-linecap="round" stroke-linejoin="round" />{/if}
		</svg>
	</div>
{/snippet}

{#snippet step(name: string, where: string, what: string)}
	<div class="flex flex-col gap-[0.25em] rounded-xl bg-surface/92 p-[0.7em] shadow-e1">
		<span class="text-[0.9em] font-bold text-brand-strong">{name}</span>
		<span class="font-num text-[0.62em] text-navy">{where}</span>
		<span class="text-[0.72em] leading-snug text-ink">{what}</span>
	</div>
{/snippet}

{#snippet chevron()}
	<svg
		viewBox="0 0 12 24"
		class="w-[0.7em] shrink-0 self-center text-navy/70"
		fill="none"
		stroke="currentColor"
		stroke-width="2.5"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"><path d="M3 4l6 8-6 8" /></svg
	>
{/snippet}

{#snippet swatch(name: string, cls: string, use: string)}
	<div class="flex items-center gap-[0.45em]">
		<span class="size-[1.5em] shrink-0 rounded-[0.3em] border border-navy/15 {cls}"></span>
		<span class="flex flex-col leading-tight">
			<span class="font-num text-[0.68em] font-bold text-ink">{name}</span>
			<span class="text-[0.62em] text-navy">{use}</span>
		</span>
	</div>
{/snippet}

<main
	class="flex h-dvh flex-col gap-3 px-4 pt-5 pb-3 max-lg:h-[calc(100dvh-var(--tabbar-space))] lg:pt-6"
	aria-roledescription="발표"
	aria-label="VANITAS 발표 — {slide + 1}장 {TITLES[slide]}"
>
	<!-- 판: 글자 크기를 이 상자의 폭·높이에서 정한다 (안쪽은 모두 em) -->
	<section class="[container-type:size] relative min-h-0 flex-1">
		<div
			class="flex h-full flex-col gap-[0.9em] text-[clamp(0.9rem,min(1.92cqw,3.3cqh),2rem)] leading-snug text-ink"
		>
			{#if slide === 0}
				<!-- 1. 표지 -->
				<div class="flex flex-1 flex-col items-center justify-center gap-[0.9em] text-center">
					<span class="flex size-[6.5em] items-center justify-center rounded-full orb">
						<VanitasSymbol class="w-1/2 text-white" title="VANITAS" />
					</span>
					<div class="flex flex-col gap-[0.3em]">
						<span class="font-display text-[4.2em] leading-none font-bold text-navy">VANITAS</span>
						<span class="text-[1.4em] font-bold text-ink">블루 아카이브 재화·픽업 플래너</span>
					</div>
					<p class="text-navy">
						"지금 가진 재화로, 원하는 학생을, 언제까지 데려올 수 있나"를 판정하는 웹서비스
					</p>
					<span class="font-num text-[1.15em] font-bold text-navy">vanitas.live</span>
				</div>
			{:else if slide === 1}
				<!-- 2. 모집 · 천장 · 반천장 · 스택 (예전 2·3장을 합침. 12-04 저녁: 판 셋으로 줄이고, 막대의 0·100·200과 아래 설명을 같은 자리에) -->
				{@render heading('블루 아카이브 1분 요약', '학생은 "모집"(뽑기)으로 데려온다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1.1em]">
					<div class="grid grid-cols-[1fr_1.2fr] items-stretch gap-[1em]">
						<Panel title="모집" class="flex flex-col justify-center">
							<dl class="grid grid-cols-[auto_1fr] items-baseline gap-x-[1em] gap-y-[0.5em]">
								<dt class="text-[0.78em] text-navy">한 번 뽑는 데</dt>
								<dd class="font-num text-[1.05em] font-bold">
									청휘석 {formatInt(f.single)}개
									<span class="text-[0.7em] font-normal text-navy">(10회 {formatInt(f.ten)}개)</span
									>
								</dd>
								<dt class="text-[0.78em] text-navy">이번 픽업 학생</dt>
								<dd class="font-num text-[1.05em] font-bold">
									{formatRate(f.pickupRate / 100)}
									<span class="text-[0.7em] font-normal text-navy"
										>(★3 전체 {formatRate(f.star3Rate / 100)} 중)</span
									>
								</dd>
								<dt class="text-[0.78em] text-navy">운이 나빠도</dt>
								<dd class="font-num text-[1.05em] font-bold">
									{formatInt(f.hardPity)}번째엔 확정
									<span class="text-[0.7em] font-normal text-navy">= "천장"</span>
								</dd>
							</dl>
						</Panel>
						<Panel elevation="e2" marks class="flex flex-col justify-center">
							<p class="text-[1.15em] leading-snug font-bold">
								천장이 있으니 "얼마를 모으면 확정인가"는 <span class="text-secured"
									>셀 수 있는 문제</span
								>예요.
							</p>
							<p class="mt-[0.5em] text-[0.78em] text-navy">
								{formatInt(f.hardPity)}연 × {formatInt(f.single)}개 = {formatInt(f.pityGemsNaive)}개
								→ 모집 과정에서 얻는 티켓 {formatInt(f.mileagePulls)}연분을
								<span class="whitespace-nowrap"
									>빼면 <b class="font-num text-[1.3em] text-ink">{formatInt(f.pityGems)}개</b
									></span
								>
							</p>
						</Panel>
					</div>
					<Panel title="반천장과 모집 스택 — 2026년 11월 10일부터 한국 서버">
						<div class="flex flex-col gap-[0.6em]">
							<!-- 막대의 0 · 반천장 · 천장 = 아래 세 칸의 왼쪽 끝 · 가운데 · 오른쪽 끝 -->
							<div class="relative h-[1.5em] rounded-full bg-slot">
								<div
									class="absolute inset-y-0 left-0 rounded-l-full bg-sky/70"
									style:width="{softAt}%"
								></div>
								<div
									class="absolute inset-y-0 right-0 rounded-r-full bg-brand/70"
									style:left="{softAt}%"
								></div>
								<span
									class="absolute top-1/2 left-[0.7em] -translate-y-1/2 font-num text-[0.72em] font-bold text-navy"
									>0</span
								>
								<span
									class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface px-[0.6em] font-num text-[0.72em] font-bold text-navy shadow-e1"
									style:left="{softAt}%">{f.softPity}</span
								>
								<span
									class="absolute top-1/2 right-[0.7em] -translate-y-1/2 font-num text-[0.72em] font-bold text-white"
									>{f.hardPity}</span
								>
							</div>
							<div class="grid grid-cols-3 gap-[0.6em] text-[0.74em] leading-snug">
								<div class="flex flex-col text-left">
									<span class="font-bold">1 ~ {f.softPity - 1}번째</span>
									<span class="text-navy">한 번에 {formatRate(f.pickupRate / 100)}</span>
								</div>
								<div class="flex flex-col text-center">
									<span class="font-bold">{f.softPity}번째 · 반천장</span>
									<span class="text-navy">★3 확정, 그중 픽업 {formatRate(f.softPickupChance)}</span>
								</div>
								<div class="flex flex-col text-right">
									<span class="font-bold">{f.hardPity}번째 · 천장</span>
									<span class="text-navy">픽업 학생 확정 — 나오면 스택은 0으로</span>
								</div>
							</div>
							<div
								class="grid grid-cols-2 gap-[1em] rounded-lg bg-slot px-[0.8em] py-[0.5em] text-[0.74em] leading-snug"
							>
								<span
									>{f.softPity}연 안에 나올 확률
									<b class="font-num text-[1.2em]">{pct(f.probSoft)}</b>
									<span class="text-navy">(반천장이 없다면 {pct(f.probPlain)})</span></span
								>
								<span
									>못 뽑으면 <b>{f.stackNames.join(' · ')}</b>이 다음 픽업으로 이월
									<span class="text-navy">— 지난번이 이번 비용을 바꾼다</span></span
								>
							</div>
						</div>
					</Panel>
				</div>
			{:else if slide === 2}
				<!-- 3. 미래시 (12-04 저녁: 질문을 따옴표로 크게, 왼쪽 판은 작게) -->
				{@render heading('미래시', '앞으로의 픽업을 미리 안다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center">
					<div class="grid grid-cols-[1fr_1.35fr] items-stretch gap-[1.2em]">
						<Panel title="미래시란" class="flex flex-col justify-center">
							<ul
								class="flex list-disc flex-col gap-[0.55em] pl-[1.1em] text-[0.82em] leading-snug"
							>
								<li>한국 서버는 일본 서버의 일정을 몇 달 뒤에 따라가요</li>
								<li>그래서 누가 언제 픽업에 나올지 미리 알 수 있어요</li>
								<li>
									지금 데이터: <b class="font-num">{f.recruits.total}기간</b
									>{#if f.recruits.lastEnd}{` · ${formatDate(f.recruits.lastEnd)}까지`}{/if}
								</li>
								<li>
									<span class="inline-flex flex-wrap items-center gap-[0.4em]"
										>공식 공지 전이면 <span class="*:text-[0.85em]!"><Badge>추정</Badge></span>
										<span class="text-navy"
											>(추정 {f.recruits.estimated} · 공지 {f.recruits.announced})</span
										></span
									>
								</li>
							</ul>
						</Panel>
						<Panel elevation="e2" marks class="flex flex-col justify-center">
							<span class="text-[0.78em] font-bold text-navy">그래서 플레이어가 묻는 것</span>
							<blockquote
								class="relative mt-[0.5em] pl-[1.1em] text-[1.25em] leading-snug font-bold"
							>
								<span
									aria-hidden="true"
									class="absolute -top-[0.2em] -left-[0.1em] text-[2.2em] leading-none text-brand"
									>“</span
								>지금 재화와 앞으로 받을 재화로, 원하는 학생을 몇 명까지 확정으로 데려올 수 있을까?
								안 된다면 무엇을 바꾸면 될까?<span aria-hidden="true" class="text-brand">”</span>
							</blockquote>
							<span class="mt-[0.9em] text-[0.78em] text-navy"
								>일정 보기·계산기 하나로는 답이 안 나와요 →
								<b class="text-ink">VANITAS가 답을 제시해요</b></span
							>
						</Panel>
					</div>
				</div>
			{:else if slide === 3}
				<!-- 4. 플래너 계산 -->
				{@render heading('픽업 플래너', '"언제" 뽑느냐가 몇 명을 바꾼다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="grid grid-cols-4 gap-[0.7em]">
						{#each [['① 수급', '날짜별 잔고 곡선 — 일일·주간 보상, 총력전·대결전·이벤트 일정표'], ['② 뽑는 날', '각 픽업 기간의 마지막 날. 그날까지 받은 재화로 뽑는다'], ['③ 우선순위대로', '1순위부터 하나씩, 가장 불리하게(천장까지) 넣는다. 넣으면 뒤 날짜 잔고가 모두 준다'], ['④ 못 넣으면', '"부족 N개" — 뒤 순위가 앞 순위를 밀어내지 않는다 → 메우는 방법']] as [t, d] (t)}
							<div class="flex flex-col gap-[0.4em] rounded-xl bg-surface/92 p-[0.8em] shadow-e1">
								<span class="font-bold text-brand-strong">{t}</span>
								<span class="text-[0.8em] leading-snug">{d}</span>
							</div>
						{/each}
					</div>
					<Panel elevation="e2" marks>
						<div class="flex flex-col gap-[0.3em]">
							<span class="text-[0.85em] text-navy"
								>시연: 보유 청휘석 {formatInt(gems)}개, 목표 3명</span
							>
							<span class="text-[1.2em] font-bold">
								단순히 나누면 {formatInt(gems)} ÷ {formatInt(f.pityGems)} =
								<span class="font-num">{Math.floor(gems / f.pityGems)}</span>명 — 정말 그럴까?
							</span>
						</div>
						{#if missing.length}
							<p role="alert" class="mt-[0.5em] text-[0.7em] font-bold text-blocked">
								시연 목표가 지금 미래시에 없어요: {missing.join(', ')} — facts.ts의 DEMO_TARGETS를 고쳐
								주세요
							</p>
						{/if}
					</Panel>
				</div>
			{:else if slide === 4}
				<!-- 5. 서버와 클라이언트 (12-04 저녁 다시: 서버는 셋 — 웹·DB·빌드. 글은 줄이고 대본으로 설명) -->
				{@render heading('기술 ① 구조', '서버와 클라이언트 — 서버는 하는 일에 따라 셋으로')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="grid grid-cols-[1fr_5.5em_1.8fr] grid-rows-3 gap-x-[0.5em] gap-y-[0.6em]">
						<div
							class="row-span-3 flex flex-col justify-center gap-[0.6em] rounded-xl border border-white bg-surface p-[0.9em] shadow-e2"
						>
							{@render tag('클라이언트')}
							<div class="flex flex-col leading-tight">
								<span class="text-[1.1em] font-bold">브라우저</span>
								<span class="text-[0.68em] text-navy">SvelteKit 앱 (하이드레이션 뒤)</span>
							</div>
							<ul class="flex list-disc flex-col gap-[0.3em] pl-[1.1em] text-[0.78em] leading-snug">
								<li>화면 그리기 · 화면 이동</li>
								<li>계산 — 입력을 바꾸면 그 자리에서</li>
								<li>입력 저장 · 공유 링크</li>
							</ul>
							<span class="font-num text-[0.6em] text-navy"
								>Svelte 5 · TypeScript · Tailwind 4 · Paraglide</span
							>
						</div>
						{@render arrow('페이지 요청 · HTML', true)}
						{@render server('웹 서버', 'Cloudflare 엣지 · SvelteKit', [
							'요청마다 페이지를 그려 보낸다 (SSR)',
							'주소로 언어(/ko·/ja)',
							'도메인·주소 정리',
							'관리자 화면 검색 제외'
						])}
						{@render arrow('로그인 · 계정 저장', true)}
						{@render server('DB 서버', 'Supabase · PostgreSQL', [
							'권한 규칙(RLS)',
							`SQL 함수 ${f.server.sqlFunctions}개 — 저장·충돌 확인`,
							`변경 기록 트리거 (표 ${f.server.loggedTables}개)`,
							'구글·카카오 로그인'
						])}
						<div></div>
						{@render server('빌드 서버', 'Cloudflare Pages · GitHub Actions', [
							'DB → 검사 → 새 사이트',
							'이틀마다 DB 백업 PR',
							'PR마다 자동 검사'
						])}
					</div>
					<p class="text-center text-[0.78em] text-navy">
						API 서버 하나에 몰지 않고 — <b class="text-ink"
							>요청은 웹 서버, 데이터를 지키는 일은 DB 서버, 바꾸는 일은 빌드 서버, 한 사람의 계산은
							브라우저</b
						>
					</p>
				</div>
			{:else if slide === 5}
				<!-- 6. 클라이언트 설계 (12-04 저녁: 말을 쉽게) -->
				{@render heading('기술 ② 클라이언트', '계산은 화면을 모른다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="flex items-stretch gap-[0.35em] [&>div]:flex-1 [&>div]:basis-0">
						{@render step(
							'데이터',
							'data/*.json',
							'빌드 때 앱에 함께 묶인 게임 데이터 (미래시·규칙·수급원)'
						)}
						{@render chevron()}
						{@render step(
							'오늘의 규칙 고르기',
							'$lib/data · 어댑터',
							'그 날짜에 맞는 규칙과 값을 골라 계산에 넘긴다'
						)}
						{@render chevron()}
						{@render step(
							'계산',
							'$lib/calc · 순수 함수',
							'숫자를 넣으면 답만 돌려준다 — 어느 화면인지 모른다'
						)}
						{@render chevron()}
						{@render step(
							'입력 보관',
							'$lib/state',
							'계산기들이 함께 쓰는 입력 한 벌 (보유 재화·수급 조건)'
						)}
						{@render chevron()}
						{@render step(
							'화면',
							'Svelte 5 · $derived',
							'입력이 바뀌면 그 자리에서 다시 계산해 그린다'
						)}
					</div>
					<div class="grid grid-cols-2 gap-[1em]">
						<Panel title="계산이 화면을 모르면">
							<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.82em]">
								<li>화면 없이 계산만 시험한다 — 테스트도 실제 데이터로</li>
								<li>플래너가 천장 계산기의 확률 계산을 그대로 가져다 쓴다</li>
								<li>
									11월 모집 개편: 규칙은 데이터로, 새 방식은 계산 하나 추가 — 화면은 거의 그대로
								</li>
							</ul>
						</Panel>
						<Panel title="입력이 사는 곳">
							<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.82em]">
								<li>한 사람의 입력 = 저장 파일 하나 → 이 브라우저(localStorage)</li>
								<li>
									공유 링크 <span class="font-num">?g=47000&amp;tg=…</span> — 받은 사람의 저장값은 건드리지
									않는다
								</li>
								<li>로그인하면 계정과 맞춘다 — 둘이 다르면 몰래 덮지 않고 묻는다</li>
							</ul>
						</Panel>
					</div>
				</div>
			{:else if slide === 6}
				<!-- 7. 데이터가 바뀌는 길 -->
				{@render heading('기술 ③ 관리자와 배포', '데이터가 바뀌는 길 — 방문자는 DB를 읽지 않는다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="flex items-stretch gap-[0.35em] [&>div]:flex-1 [&>div]:basis-0">
						{@render step(
							'관리자 페이지',
							'클라이언트',
							'저장 전에 빌드와 같은 규칙(validate.py)으로 검사 — 새 오류가 생기면 저장하지 않는다'
						)}
						{@render chevron()}
						{@render step(
							'DB 서버',
							'SQL 함수 · 트리거',
							'저장 = 한 트랜잭션: 데이터 + 변경 기록 + 배포 요청'
						)}
						{@render chevron()}
						{@render step('DB 웹훅', 'deploy_requests', '배포 요청 한 줄이 빌드 서버를 부른다')}
						{@render chevron()}
						{@render step('빌드 서버', 'build:pages', 'DB → JSON → validate.py → vite build')}
						{@render chevron()}
						{@render step('웹 서버', 'vanitas.live', '1~2분 뒤 새 판 — 열린 탭에는 새 판 알림')}
					</div>
					<div class="grid grid-cols-2 gap-[1em]">
						<Panel title="실패해도 안전하게">
							<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.82em]">
								<li>DB가 멈추거나 검사에 걸리면 빌드를 멈춘다 → 사이트는 이전 판 그대로</li>
								<li>이틀마다 DB를 레포로 내보내 PR — git에도 변경 기록이 남는다</li>
							</ul>
						</Panel>
						<Panel title="비밀 키 없이">
							<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.82em]">
								<li>공개용 키 + 관리자 로그인 + 행 보안 규칙(is_admin)</li>
								<li>관리자 화면은 보안 장치가 아니다 — 막는 것은 DB 규칙</li>
							</ul>
						</Panel>
					</div>
				</div>
			{:else if slide === 7}
				<!-- 8. 디자인 — 디자인 문서 vanitas-design.md. 대본은 개념, 화면은 구체적인 것 (12-04 저녁: 두 열 높이 맞춤) -->
				{@render heading(
					'디자인 · 게임 저작물 없이 색·글꼴·도형 문법으로만',
					'싯딤의 상자에서 계산 도구를 여는 느낌'
				)}
				<div class="flex min-h-0 flex-1 flex-col justify-center">
					<div class="grid grid-cols-[1fr_1.05fr] items-stretch gap-[1em]">
						<Panel title="원칙" class="flex flex-col">
							<ol
								class="flex flex-1 flex-col justify-between gap-[0.5em] text-[0.8em] leading-snug"
							>
								<li>
									<b>장식은 배경에, 숫자는 깨끗하게</b><br /><span class="text-navy"
										>배경(격자·삼각형) · 판 · 데이터 3층</span
									>
								</li>
								<li>
									<b>높이 = 중요도</b><br /><span class="text-navy"
										>배경 &lt; 입력판 &lt; 결과판 &lt; 알림 — 파란 그림자 네 단계</span
									>
								</li>
								<li>
									<b>각도는 60° 하나</b><br /><span class="text-navy"
										>배경의 정삼각형 = 기울인 버튼·탭·배지</span
									>
								</li>
								<li>
									<b>화면이 바뀌어도 기계는 한 대</b><br /><span class="text-navy"
										>목록·배경은 남고 판만 가라앉았다 떠오른다 (View Transitions)</span
									>
								</li>
								<li>
									<b>누르면 게임처럼</b><br /><span class="text-navy"
										>빛나는 원 + 삼각형 여섯, 460ms — 움직임은 상태가 바뀔 때만</span
									>
								</li>
							</ol>
						</Panel>
						<div class="flex flex-col gap-[1em]">
							<Panel title="토큰 — layout.css 한 곳">
								<div class="flex flex-col gap-[0.6em]">
									<div class="grid grid-cols-3 gap-[0.5em]">
										{@render swatch('brand', 'bg-brand', '로고·큰 면')}
										{@render swatch('brand-strong', 'bg-brand-strong', '작은 글자·링크')}
										{@render swatch('navy', 'bg-navy', '보조 글자·탭')}
										{@render swatch('ink', 'bg-ink', '본문·숫자')}
										{@render swatch('sky', 'bg-sky', '배경 장식만')}
										{@render swatch('blush', 'bg-blush', '배경 장식만')}
									</div>
									<div class="flex flex-wrap items-center gap-[0.5em] *:text-[0.72em]!">
										<Badge tone="secured">확보</Badge>
										<Badge tone="shortfall">부족</Badge>
										<Badge tone="blocked">불가</Badge>
										<Badge>도전</Badge>
									</div>
									<p class="text-[0.68em] text-navy">
										판정 색 = 게임 상성표의 색. 색만으로 말하지 않는다(늘 글자와 함께), 글자 대비
										4.5:1 이상
									</p>
								</div>
							</Panel>
							<Panel title="글꼴" class="flex flex-1 flex-col justify-center">
								<div class="flex flex-col gap-[0.4em]">
									<p class="flex items-baseline justify-between gap-[0.6em]">
										<span class="text-[1.1em] font-bold">경기천년제목</span>
										<span class="text-[0.66em] text-navy"
											>한국판 게임 UI와 같은 서체 · 2,350자로 줄임</span
										>
									</p>
									<p class="flex items-baseline justify-between gap-[0.6em]">
										<span class="font-num text-[1.1em] font-bold">Oxanium 47,000</span>
										<span class="text-[0.66em] text-navy"
											>숫자 폭이 같아 값이 바뀌어도 안 흔들린다</span
										>
									</p>
								</div>
							</Panel>
						</div>
					</div>
				</div>
			{:else if slide === 8}
				<!-- 9. 데이터 신뢰 -->
				{@render heading('데이터', '추정은 추정이라고 말한다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="grid grid-cols-3 gap-[0.8em]">
						{@render stat('출처', `${f.sources}건`, '모든 수치에 출처와 확인 여부')}
						{@render stat(
							'이벤트 1회 청휘석',
							`${formatInt(f.eventGems)}개`,
							f.eventVerified ? '운영자 실측 기록으로 보정' : '추정'
						)}
						{@render stat('미래시', `추정 ${f.recruits.estimated}기간`, '화면에 "추정"으로 표시')}
					</div>
					<Panel>
						<ul class="flex list-disc flex-col gap-[0.4em] pl-[1.2em]">
							<li>
								<b>validate.py</b> — 빌드가 검사하고, 관리자 화면도 저장 전에 같은 규칙으로 막는다
							</li>
							<li>테스트는 실제 데이터를 읽는다 — 데이터 실수가 테스트에서 드러난다</li>
							<li>일본 서버 공지로 배너 구성을 대조해 미래시를 바로잡는다</li>
						</ul>
					</Panel>
				</div>
			{:else}
				<!-- 10. 감사합니다 (12-04 저녁: 배운 것·다음은 대본으로만, 화면은 로고와 주소) -->
				<div class="flex flex-1 flex-col items-center justify-center gap-[1em] text-center">
					<span class="flex size-[8em] items-center justify-center rounded-full orb">
						<VanitasSymbol class="w-1/2 text-white" title="VANITAS" />
					</span>
					<span class="text-[3.2em] leading-tight font-bold">감사합니다</span>
					<span class="font-num text-[1.7em] font-bold text-navy">vanitas.live</span>
				</div>
			{/if}
		</div>
	</section>

	<!-- 아래 띠: 장 이동. 발표 중에는 키보드·리모컨을 쓰고, 이 띠는 눌러서 옮길 때만 -->
	<nav
		class="flex shrink-0 items-center justify-between gap-4 text-sm text-navy"
		aria-label="장 이동"
	>
		<span class="font-num tabular-nums">{slide + 1} / {TITLES.length}</span>
		<div class="flex items-center gap-1.5">
			<button
				type="button"
				onclick={() => go(slide - 1)}
				disabled={slide === 0}
				class="rounded px-2 py-1 hover:bg-surface/70 disabled:opacity-40"
				aria-label="이전 장">◀</button
			>
			{#each TITLES as title, i (title)}
				<button
					type="button"
					onclick={() => go(i)}
					aria-label="{i + 1}장 {title}"
					aria-current={i === slide ? 'step' : undefined}
					class="h-2 rounded-full {i === slide ? 'w-6 bg-navy' : 'w-2 bg-navy/30 hover:bg-navy/60'}"
				></button>
			{/each}
			<button
				type="button"
				onclick={() => go(slide + 1)}
				disabled={slide === TITLES.length - 1}
				class="rounded px-2 py-1 hover:bg-surface/70 disabled:opacity-40"
				aria-label="다음 장">▶</button
			>
		</div>
		<button type="button" onclick={toggleFullscreen} class="rounded px-2 py-1 hover:bg-surface/70"
			>전체 화면 (F)</button
		>
	</nav>
</main>
