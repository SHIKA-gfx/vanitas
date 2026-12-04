<!--
	발표 화면 (기말 발표 2026-12-07, docs/006 6-6). 관리자로 로그인한 브라우저에서만 보인다.

	2026-12-04 다시 만듦 (사용자 리허설 피드백)
	- 사이트의 한 화면이다: 왼쪽 목록이 그대로 보이고, 목록의 "발표 화면" ↔ 계산기를 오가며 발표한다.
	  예전처럼 화면 위에 띄운 전체 화면 + 시연 단추(공유 링크)는 "데모를 트는" 느낌이라 뺐다 — 시연은 내 사이트를 그대로 쓴다
	- 마지막으로 본 장을 기억한다 ($lib/present.ts) → 계산기에서 돌아오면 그 장부터
	- 10장: 표지 · 모집(+ 스택) · 미래시 · 플래너 계산 · 서버와 클라이언트 · 클라이언트 설계 · 데이터가 바뀌는 길 · 디자인 · 데이터 신뢰 · 마무리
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
		'마무리'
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
		<span class="font-num text-[1.75em] leading-none font-bold text-ink">{value}</span>
		<span class="text-[0.7em] text-navy">{note}</span>
	</div>
{/snippet}

{#snippet card(tag: string, name: string, items: string[], strong = false)}
	<div
		class="flex flex-col gap-[0.5em] rounded-xl border border-white p-[0.8em] {strong
			? 'bg-surface shadow-e2'
			: 'bg-surface/92 shadow-e1'}"
	>
		<div class="flex flex-col items-start gap-[0.35em]">
			<span
				class="inline-block -skew-x-30 rounded-[3px_8px] bg-navy px-[0.6em] py-[0.15em] text-[0.7em] font-bold text-white"
				><span class="inline-block skew-x-30">{tag}</span></span
			>
			<span class="text-[0.95em] leading-tight font-bold text-ink">{name}</span>
		</div>
		<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.1em] text-[0.78em] leading-snug">
			{#each items as item (item)}<li>{item}</li>{/each}
		</ul>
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
			class="flex h-full flex-col gap-[0.9em] text-[clamp(0.9rem,min(2.05cqw,3.5cqh),2.1rem)] leading-snug text-ink"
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
				<!-- 2. 모집 · 천장 · 반천장 · 스택 (예전 2·3장을 합침, 2026-12-04) -->
				{@render heading('블루 아카이브 1분 요약', '학생은 "모집"(뽑기)으로 데려온다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[0.9em]">
					<div class="grid grid-cols-3 gap-[0.8em]">
						{@render stat(
							'모집 1회',
							`청휘석 ${formatInt(f.single)}개`,
							`10회는 ${formatInt(f.ten)}개 · 청휘석 = 게임 재화`
						)}
						{@render stat(
							'이번 픽업 학생이 나올 확률',
							formatRate(f.pickupRate / 100),
							`★3 전체 ${formatRate(f.star3Rate / 100)} 중 픽업 학생`
						)}
						{@render stat(
							'운이 나빠도',
							`${formatInt(f.hardPity)}번째엔 확정`,
							'= "천장". 언젠가 반드시 나온다'
						)}
					</div>
					<Panel elevation="e2" marks>
						<p class="text-[1.15em] leading-snug font-bold">
							천장이 있으니 "얼마를 모으면 확정인가"는 <span class="text-secured"
								>셀 수 있는 문제</span
							>예요.
						</p>
						<p class="mt-[0.3em] text-[0.85em] text-navy">
							{formatInt(f.hardPity)}연 × {formatInt(f.single)}개 = {formatInt(f.pityGemsNaive)}개 →
							모집 과정에서 얻는 티켓 {formatInt(f.mileagePulls)}연분을 빼면
							<b class="font-num text-[1.15em] text-ink">{formatInt(f.pityGems)}개</b>
						</p>
					</Panel>
					<Panel title="반천장과 모집 스택 — 2026년 11월 10일부터 한국 서버">
						<div class="flex flex-col gap-[0.7em]">
							<!-- 0 · 반천장 · 천장 막대 -->
							<div class="relative h-[2em] rounded-full bg-slot">
								<div
									class="absolute inset-y-0 left-0 rounded-l-full bg-sky/70"
									style:width="{softAt}%"
								></div>
								<div
									class="absolute inset-y-0 right-0 rounded-r-full bg-brand/70"
									style:left="{softAt}%"
								></div>
								<span
									class="absolute top-1/2 left-[0.8em] -translate-y-1/2 font-num text-[0.85em] font-bold text-navy"
									>0</span
								>
								<span
									class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface px-[0.6em] font-num text-[0.85em] font-bold text-navy shadow-e1"
									style:left="{softAt}%">{f.softPity}</span
								>
								<span
									class="absolute top-1/2 right-[0.8em] -translate-y-1/2 font-num text-[0.85em] font-bold text-white"
									>{f.hardPity}</span
								>
							</div>
							<div class="grid grid-cols-3 gap-[0.8em] text-[0.8em]">
								<div class="flex flex-col">
									<span class="font-bold">반천장 · {f.softPity}번째</span>
									<span class="text-navy"
										>★3 확정, 그중 픽업 {formatRate(f.softPickupChance)} → {f.softPity}연 안에
										<b class="font-num text-ink">{pct(f.probSoft)}</b>
										(반천장이 없다면 {pct(f.probPlain)})</span
									>
								</div>
								<div class="flex flex-col">
									<span class="font-bold">천장 · {f.hardPity}번째</span>
									<span class="text-navy">픽업 학생 확정 — 나오면 스택은 0으로</span>
								</div>
								<div class="flex flex-col">
									<span class="font-bold">못 뽑으면 이월</span>
									<span class="text-navy"
										>{f.stackNames.join(' · ')}이 다음 픽업으로 → 지난번에 얼마나 뽑았는지가 이번
										비용을 바꾼다</span
									>
								</div>
							</div>
						</div>
					</Panel>
				</div>
			{:else if slide === 2}
				<!-- 3. 미래시 -->
				{@render heading('미래시', '앞으로의 픽업을 미리 안다')}
				<div class="grid min-h-0 flex-1 grid-cols-[1.1fr_1fr] items-center gap-[1em]">
					<Panel title="미래시란">
						<ul class="flex list-disc flex-col gap-[0.4em] pl-[1.2em]">
							<li>한국 서버는 일본 서버의 일정을 몇 달 뒤에 따라가요</li>
							<li>그래서 누가 언제 픽업에 나올지 미리 알 수 있어요</li>
							<li>
								지금 데이터: <b class="font-num">{f.recruits.total}</b
								>기간{#if f.recruits.lastEnd}{` · ${formatDate(f.recruits.lastEnd)}까지`}{/if}
							</li>
							<li class="flex flex-wrap items-center gap-[0.4em]">
								공식 공지 전이면
								<span class="*:text-[0.8em]!"><Badge>추정</Badge></span>
								<span class="text-navy"
									>(추정 {f.recruits.estimated} · 공지 {f.recruits.announced})</span
								>
							</li>
						</ul>
					</Panel>
					<Panel elevation="e2" marks>
						<div class="flex flex-col gap-[0.5em]">
							<span class="text-navy">그래서 플레이어의 질문은</span>
							<p class="text-[1.25em] leading-snug font-bold">
								지금 재화와 앞으로 받을 재화로, 원하는 학생을 몇 명까지 확정으로 데려올 수 있을까?
								안 된다면 무엇을 바꾸면 될까?
							</p>
							<span class="text-[0.85em] text-navy"
								>일정 보기·계산기 하나로는 답이 안 나와요 → VANITAS가 판정해요</span
							>
						</div>
					</Panel>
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
							<span class="text-navy">시연: 보유 청휘석 {formatInt(gems)}개, 목표 3명</span>
							<span class="text-[1.3em] font-bold">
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
				<!-- 5. 서버와 클라이언트 (2026-12-04 새로) -->
				{@render heading('기술 ① 구조', '서버와 클라이언트 — 누가 무엇을 하나')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[0.9em]">
					<div class="grid grid-cols-[1fr_4.5em_1.1fr_4.5em_1fr] items-stretch gap-[0.4em]">
						{@render card('서버', 'Cloudflare Pages (엣지)', [
							'요청마다 HTML을 그려 보낸다 (SSR) — 첫 화면·링크 미리보기',
							'주소의 언어(/ko·/ja), 도메인 정리, 관리자 화면 검색 제외',
							'DB에 접속하지 않고 비밀값도 없다 — 데이터는 빌드 때 함께 묶였다'
						])}
						{@render arrow('HTML · JS · 게임 데이터')}
						{@render card(
							'클라이언트',
							'브라우저 (SvelteKit 앱)',
							[
								'받은 화면이 그대로 살아난다 (하이드레이션)',
								'계산은 모두 여기서 — 입력할 때마다 서버 왕복 0',
								'입력은 이 브라우저에 저장, 공유는 링크(URL)에 담는다'
							],
							true
						)}
						{@render arrow('로그인했을 때만', true)}
						{@render card('DB · 로그인', 'Supabase', [
							'게임 데이터 정본 · 로그인 · 계정 저장값',
							'브라우저가 공개용 키 + 로그인 토큰으로 바로 묻는다',
							'지키는 건 DB 규칙(RLS) — 저장값은 자기 행만, 게임 데이터 쓰기는 관리자만'
						])}
					</div>
					<Panel title="왜 이렇게 나눴나" elevation="e2" marks>
						<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.85em]">
							<li>
								<b>계산 → 브라우저</b>: 개인 입력에 바로 반응해야 한다. 서버 비용·대기 0, 입력값이
								서버로 가지 않는다
							</li>
							<li>
								<b>게임 데이터 → 빌드 때</b>: 하루 몇 번 바뀌는 값을 방문마다 DB에서 읽지 않는다.
								DB가 멈춰도 사이트는 그대로
							</li>
							<li>
								<b>쓰기 → DB 규칙</b>: 서버에 쓰기 API를 만들지 않았다. 공개 서버에 관리용
								경로·비밀값이 없고, 보안은 DB 한 곳에서
							</li>
						</ul>
					</Panel>
					<p class="text-center text-[0.68em] text-navy">
						SvelteKit 2 · Svelte 5 · TypeScript · Tailwind 4 · Paraglide(ko·ja) · Supabase(DB·Auth)
						· Cloudflare Pages · Vitest · GitHub Actions
					</p>
				</div>
			{:else if slide === 5}
				<!-- 6. 클라이언트 설계 (2026-12-04 새로) -->
				{@render heading('기술 ② 클라이언트', '계산은 화면을 모른다')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="flex items-stretch gap-[0.35em] [&>div]:flex-1 [&>div]:basis-0">
						{@render step(
							'데이터',
							'data/*.json',
							'빌드 때 앱에 묶인 게임 데이터 (미래시·규칙·수급원)'
						)}
						{@render chevron()}
						{@render step(
							'읽기 · 어댑터',
							'$lib/data · *-adapter',
							'그 날짜의 규칙을 골라 계산 입력으로'
						)}
						{@render chevron()}
						{@render step('계산', '$lib/calc', '순수 함수 — 천장·확률, 플래너, 수급, 레벨업')}
						{@render chevron()}
						{@render step('상태', '$lib/state', '계산기들이 함께 쓰는 입력 (보유 재화·수급 조건)')}
						{@render chevron()}
						{@render step(
							'화면',
							'Svelte 5 runes',
							'$derived — 입력이 바뀌면 그 자리에서 다시 계산'
						)}
					</div>
					<div class="grid grid-cols-2 gap-[1em]">
						<Panel title="계산은 화면을 모른다">
							<ul class="flex list-disc flex-col gap-[0.35em] pl-[1.2em] text-[0.82em]">
								<li>화면 없이 테스트한다 (Vitest) — 테스트도 실제 데이터를 읽는다</li>
								<li>플래너는 천장 계산기의 확률 함수를 그대로 가져다 쓴다</li>
								<li>
									11월 모집 개편: 규칙 값은 데이터로, 새 방식은 계산 하나로 — 화면은 거의 그대로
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
							'브라우저',
							'저장 전에 빌드와 같은 규칙(validate.py)으로 검사 — 새 오류가 생기면 저장하지 않는다'
						)}
						{@render chevron()}
						{@render step(
							'Supabase',
							'Postgres',
							'저장 = 한 트랜잭션: 데이터 + 변경 기록 + 배포 요청'
						)}
						{@render chevron()}
						{@render step(
							'DB 웹훅',
							'deploy_requests',
							'배포 요청 한 줄이 Cloudflare 배포 훅을 부른다'
						)}
						{@render chevron()}
						{@render step('빌드', 'build:pages', 'DB → JSON → validate.py → vite build')}
						{@render chevron()}
						{@render step('배포', 'vanitas.live', '1~2분 뒤 방문자에게 — 열린 탭에는 새 판 알림')}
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
				<!-- 8. 디자인 (2026-12-04 새로) — 디자인 문서 vanitas-design.md -->
				{@render heading('디자인', '싯딤의 상자에서 계산 도구를 여는 느낌')}
				<div class="grid min-h-0 flex-1 grid-cols-[1fr_1.05fr] items-center gap-[1em]">
					<Panel title="원칙">
						<ol class="flex flex-col gap-[0.55em] text-[0.82em]">
							<li>
								<b>장식은 배경에, 숫자는 깨끗하게</b><br /><span class="text-navy"
									>배경 · 판 · 데이터 3층. 격자·삼각형은 배경에만</span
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
								<b>움직임은 상태가 바뀔 때만</b><br /><span class="text-navy"
									>값이 바뀜 · 화면 전환 · 답이 나옴 (200~350ms)</span
								>
							</li>
							<li>
								<b>게임 저작물은 쓰지 않는다</b><br /><span class="text-navy"
									>캐릭터·로고·아이콘 없이 색·글꼴·도형 문법으로만</span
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
								<p class="text-[0.7em] text-navy">
									판정 색 = 게임 상성표의 색. 색만으로 말하지 않는다(늘 글자와 함께), 글자 대비
									4.5:1 이상
								</p>
							</div>
						</Panel>
						<Panel title="글꼴">
							<div class="flex flex-col gap-[0.4em]">
								<p class="flex items-baseline justify-between gap-[0.6em]">
									<span class="text-[1.1em] font-bold">경기천년제목</span>
									<span class="text-[0.68em] text-navy"
										>한국판 게임 UI와 같은 서체 · 2,350자로 줄임</span
									>
								</p>
								<p class="flex items-baseline justify-between gap-[0.6em]">
									<span class="font-num text-[1.1em] font-bold">Oxanium 47,000</span>
									<span class="text-[0.68em] text-navy"
										>숫자 폭이 같아 값이 바뀌어도 안 흔들린다</span
									>
								</p>
							</div>
						</Panel>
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
				<!-- 10. 마무리 -->
				{@render heading('마무리', '배운 것과 다음')}
				<div class="flex min-h-0 flex-1 flex-col justify-center gap-[1em]">
					<div class="grid grid-cols-2 gap-[1em]">
						<Panel title="배운 것">
							<ul class="flex list-disc flex-col gap-[0.4em] pl-[1.2em]">
								<li>
									계산을 데이터와 떼어 두니, 11월 모집 개편에도 데이터 몇 줄과 계산 하나로 대응
								</li>
								<li>불확실한 값을 숨기지 않고 표시하는 것이 신뢰가 된다</li>
								<li>직접 쓰는 사람의 실측이 가장 좋은 검증</li>
							</ul>
						</Panel>
						<Panel title="다음">
							<ul class="flex list-disc flex-col gap-[0.4em] pl-[1.2em]">
								<li>스토리 길잡이 사전 콘텐츠</li>
								<li>일본어판 (구조는 준비됨)</li>
								<li>미래시 공지 반영은 관리자 페이지로 계속</li>
							</ul>
						</Panel>
					</div>
					<div class="flex items-center justify-center gap-[0.8em] py-[0.5em]">
						<span class="flex size-[3em] items-center justify-center rounded-full orb">
							<VanitasSymbol class="w-1/2 text-white" />
						</span>
						<span class="font-num text-[1.8em] font-bold text-navy">vanitas.live</span>
						<span class="text-[1.6em] font-bold">감사합니다</span>
					</div>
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
