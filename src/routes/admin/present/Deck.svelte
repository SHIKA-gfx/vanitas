<!--
	발표 화면 (2026-11-30, 기말 발표 12-07). 관리자로 로그인한 브라우저에서만 보인다.
	- 개념 설명(모집·천장·스택·미래시)과 구조 설명을 사이트 디자인 그대로 보여 주고, 시연 단추로 실제 화면을 연다
	- 시연 단추 = 결과 공유 링크 — 누르면 그 입력값으로 계산기가 열린다(공유 보기). 돌아오면 보던 장에서 이어 간다
	- 게임 값은 facts.ts가 데이터·계산 함수에서 읽는다 (박지 않는다)
	- 키보드: → PageDown Space 다음 / ← PageUp 이전 / Home End / F 전체 화면. 발표용 리모컨은 PageUp·PageDown을 보낸다
	- 모션은 상태 변화 전달용만 (디자인 문서) — 장을 넘길 때 효과를 넣지 않는다
	- 문구는 한국어만 (관리자 화면이라 메시지 파일에 넣지 않는다)
-->
<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { localizeHref } from '$lib/paraglide/runtime';
	import { portal } from '$lib/actions/portal';
	import Badge from '$lib/components/Badge.svelte';
	import Panel from '$lib/components/Panel.svelte';
	import ShittimBackground from '$lib/components/ShittimBackground.svelte';
	import VanitasSymbol from '$lib/components/VanitasSymbol.svelte';
	import { formatDate, formatInt, formatPercent, formatRate } from '$lib/format';
	import { demoGems, demoLinks, missingDemoTargets, presentFacts, type DemoLink } from './facts';

	let { today }: { today: string } = $props();

	const f = $derived(presentFacts(today));
	// 플래너 시연의 보유 청휘석 — 오늘 날짜로 정한다 (facts.ts demoGems)
	const gems = $derived(demoGems(today));
	const DEMOS = $derived(demoLinks(gems));
	const missing = missingDemoTargets();

	const TITLES = [
		'VANITAS',
		'학생을 데려오는 법',
		'모집 스택',
		'미래시',
		'픽업 플래너의 계산',
		'다른 기능',
		'구조',
		'추정은 추정이라고',
		'마무리'
	];
	const STORE_KEY = 'vanitas:present-slide';

	let slide = $state(0);

	function go(n: number) {
		slide = Math.min(Math.max(n, 0), TITLES.length - 1);
		// 시연 화면에 갔다 돌아와도 보던 장에서 이어 가게 (탭이 닫히면 지워진다)
		try {
			sessionStorage.setItem(STORE_KEY, String(slide));
		} catch {
			// 저장소가 막힌 브라우저 — 처음 장부터
		}
	}

	function toggleFullscreen() {
		if (document.fullscreenElement) document.exitFullscreen();
		else document.documentElement.requestFullscreen?.();
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const t = e.target as HTMLElement | null;
		if (t?.closest('input, textarea, select')) return;
		const next = ['ArrowRight', 'PageDown', ' '].includes(e.key);
		const prev = ['ArrowLeft', 'PageUp'].includes(e.key);
		if (next || prev || e.key === 'Home' || e.key === 'End' || e.key === 'f' || e.key === 'F') {
			e.preventDefault();
		}
		if (next) go(slide + 1);
		else if (prev) go(slide - 1);
		else if (e.key === 'Home') go(0);
		else if (e.key === 'End') go(TITLES.length - 1);
		else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
	}

	onMount(() => {
		try {
			const saved = Number(sessionStorage.getItem(STORE_KEY));
			if (Number.isInteger(saved)) go(saved);
		} catch {
			// 처음 장부터
		}
	});

	// 링크 주소는 이 파일 안에서 resolve()로 만든다 (svelte/no-navigation-without-resolve)
	const demoHref = (d: DemoLink) => resolve(localizeHref(d.path) as Pathname);
	const adminHref = resolve(localizeHref('/admin') as Pathname);

	const pct = (p: number) => formatPercent(p);
</script>

<svelte:window {onkeydown} />

<svelte:head>
	<title>발표 | VANITAS</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#snippet demo(d: DemoLink, primary = false)}
	<!-- 공유 링크 쿼리는 resolve()한 주소 뒤에 붙인다 — 같은 탭에서 열고, 뒤로 가면 이 장으로 돌아온다 -->
	<a
		href="{demoHref(d)}{d.query ? `?${d.query}` : ''}"
		class="group inline-flex -skew-x-30 items-center rounded-[3px_8px] px-6 py-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-strong {primary
			? 'bg-brand-strong text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_8px_16px_-8px_rgb(10_111_214/0.8)] hover:bg-navy'
			: 'border border-navy/25 bg-surface/80 text-navy shadow-[inset_0_1px_0_#fff] hover:bg-surface hover:text-ink'}"
	>
		<span class="flex skew-x-30 flex-col items-start leading-tight">
			<span class="text-[clamp(1rem,1.5vw,1.5rem)]">{d.label}</span>
			<span class="text-[clamp(0.75rem,0.95vw,1rem)] font-normal opacity-80">{d.hint}</span>
		</span>
	</a>
{/snippet}

{#snippet heading(kicker: string, title: string)}
	<div class="flex flex-col gap-1">
		<span class="font-num text-[clamp(0.85rem,1.1vw,1.2rem)] font-bold tracking-wide text-navy/80"
			>{kicker}</span
		>
		<h1 class="text-[clamp(1.75rem,3.3vw,3.4rem)] leading-tight font-bold text-ink">{title}</h1>
	</div>
{/snippet}

{#snippet stat(label: string, value: string, note: string)}
	<div class="flex flex-col gap-1 rounded-xl bg-slot px-5 py-4">
		<span class="text-[clamp(0.9rem,1.2vw,1.25rem)] text-navy">{label}</span>
		<span class="font-num text-[clamp(1.8rem,3.4vw,3.6rem)] leading-none font-bold text-ink"
			>{value}</span
		>
		<span class="text-[clamp(0.8rem,1vw,1.05rem)] text-navy">{note}</span>
	</div>
{/snippet}

<div
	use:portal
	class="fixed inset-0 isolate z-[100] flex flex-col overflow-hidden bg-linear-to-b from-screen-top via-screen-mid to-screen-low text-[clamp(1rem,1.55vw,1.6rem)] text-ink"
	role="region"
	aria-roledescription="발표"
	aria-label="VANITAS 발표 — {slide + 1}장 {TITLES[slide]}"
>
	<ShittimBackground position="absolute" />

	<div class="relative flex min-h-0 flex-1 items-center justify-center px-[5vw] py-[3vh]">
		<div class="flex max-h-full w-full max-w-[min(92vw,165vh)] flex-col gap-[3vh]">
			{#if slide === 0}
				<!-- 1. 표지 -->
				<div class="flex flex-col items-center gap-[3vh] py-[6vh] text-center">
					<span
						class="flex size-[clamp(6rem,13vw,12rem)] items-center justify-center rounded-full orb"
					>
						<VanitasSymbol class="w-1/2 text-white" title="VANITAS" />
					</span>
					<div class="flex flex-col gap-2">
						<span
							class="font-display text-[clamp(3rem,7.5vw,7.5rem)] leading-none font-bold text-navy"
							>VANITAS</span
						>
						<span class="text-[clamp(1.25rem,2.4vw,2.4rem)] font-bold text-ink"
							>블루 아카이브 재화·픽업 플래너</span
						>
					</div>
					<p class="text-[clamp(1rem,1.6vw,1.6rem)] text-navy">
						"이 재화로, 원하는 학생을, 언제까지 데려올 수 있나"를 판정하는 웹서비스
					</p>
					<span class="font-num text-[clamp(1.1rem,1.8vw,1.8rem)] font-bold text-navy"
						>vanitas.live</span
					>
				</div>
			{:else if slide === 1}
				<!-- 2. 모집과 천장 -->
				{@render heading('블루 아카이브 1분 요약', '학생은 "모집"(뽑기)으로 데려온다')}
				<div class="grid grid-cols-3 gap-[2vw]">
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
						'= "천장". 기다리면 반드시 나온다'
					)}
				</div>
				<Panel elevation="e2" marks>
					<p class="text-[clamp(1.1rem,1.9vw,2rem)] leading-snug font-bold text-ink">
						천장이 있으니 "얼마를 모으면 확정인가"는 <span class="text-secured"
							>셀 수 있는 문제</span
						>예요.
					</p>
					<p class="mt-2 text-navy">
						{formatInt(f.hardPity)}연 × {formatInt(f.single)}개 = {formatInt(f.pityGemsNaive)}개 →
						가는 동안 받는 마일리지 티켓 {formatInt(f.mileagePulls)}연분을 빼면
						<b class="font-num text-ink">{formatInt(f.pityGems)}개</b>
					</p>
				</Panel>
			{:else if slide === 2}
				<!-- 3. 모집 스택 -->
				{@render heading(
					'2026년 11월 10일부터 한국 서버',
					'모집 스택 — 못 뽑은 횟수가 쌓여 넘어간다'
				)}
				<Panel>
					<div class="flex flex-col gap-[2.5vh] py-2">
						<!-- 0 · 반천장 · 천장 막대 -->
						<div class="relative h-[clamp(2.5rem,5vh,3.5rem)] rounded-full bg-slot">
							<div
								class="absolute inset-y-0 left-0 rounded-l-full bg-sky/70"
								style:width="{(f.softPity / f.hardPity) * 100}%"
							></div>
							<div
								class="absolute inset-y-0 rounded-r-full bg-brand/70"
								style:left="{(f.softPity / f.hardPity) * 100}%"
								style:right="0"
							></div>
							<span class="absolute top-1/2 left-4 -translate-y-1/2 font-num font-bold text-navy"
								>0</span
							>
							<span
								class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface px-3 font-num font-bold text-navy shadow-e1"
								style:left="{(f.softPity / f.hardPity) * 100}%">{f.softPity}</span
							>
							<span class="absolute top-1/2 right-4 -translate-y-1/2 font-num font-bold text-white"
								>{f.hardPity}</span
							>
						</div>
						<div class="grid grid-cols-2 gap-[2vw]">
							<div class="flex flex-col gap-1">
								<span class="font-bold text-ink">반천장 · {f.softPity}연째</span>
								<span class="text-navy">★3 확정, 그중 픽업 {formatPercent(f.softPickupChance)}</span
								>
							</div>
							<div class="flex flex-col gap-1">
								<span class="font-bold text-ink">천장 · {f.hardPity}연째</span>
								<span class="text-navy">픽업 학생 확정 — 나오면 스택은 0으로</span>
							</div>
						</div>
					</div>
				</Panel>
				<div class="grid grid-cols-3 gap-[2vw]">
					{@render stat(
						`${f.softPity}연 안에 나올 확률`,
						pct(f.probSoft),
						`반천장이 없다면 ${pct(f.probPlain)}`
					)}
					{@render stat(`${f.hardPity - 1}연까지`, pct(f.probBeforePity), '천장 전에 나올 확률')}
					{@render stat(
						'못 뽑으면',
						'다음으로 이월',
						`${f.stackNames.join(' · ')} — 종류마다 따로`
					)}
				</div>
			{:else if slide === 3}
				<!-- 4. 미래시와 질문 -->
				{@render heading('미래시', '앞으로의 픽업을 미리 안다')}
				<div class="grid grid-cols-[1.1fr_1fr] gap-[2vw]">
					<Panel title="미래시란">
						<ul class="flex list-disc flex-col gap-2 pl-6 text-ink">
							<li>한국 서버는 일본 서버의 일정을 몇 달 뒤에 따라가요</li>
							<li>그래서 누가 언제 픽업에 나올지 미리 알 수 있어요</li>
							<li>
								지금 데이터: <b class="font-num">{f.recruits.total}</b>기간{#if f.recruits.lastEnd}
									· {formatDate(f.recruits.lastEnd)}까지{/if}
							</li>
							<li class="flex flex-wrap items-center gap-2">
								공식 공지 전이면 <Badge>추정</Badge>
								<span class="text-navy"
									>(추정 {f.recruits.estimated} · 공지 {f.recruits.announced})</span
								>
							</li>
						</ul>
					</Panel>
					<Panel elevation="e2" marks>
						<div class="flex h-full flex-col justify-center gap-3">
							<span class="text-navy">그래서 플레이어의 질문은</span>
							<p class="text-[clamp(1.2rem,2.1vw,2.2rem)] leading-snug font-bold text-ink">
								지금 가진 재화와 앞으로 받을 재화로, 원하는 학생을 몇 명까지 확정으로 데려올 수
								있을까?
							</p>
							<span class="text-navy"
								>일정 보기·계산기 하나로는 답이 안 나와요 → VANITAS가 판정해요</span
							>
						</div>
					</Panel>
				</div>
			{:else if slide === 4}
				<!-- 5. 플래너 계산 -->
				{@render heading('픽업 플래너', '"언제" 뽑느냐가 몇 명을 바꾼다')}
				<div class="grid grid-cols-4 gap-[1.2vw]">
					{#each [['① 수급', '날짜별 잔고 곡선 — 일일·주간, 총력전·대결전·이벤트 일정표'], ['② 뽑는 날', '기간 마지막 날. 그날까지 받은 재화로 뽑는다'], ['③ 우선순위대로', '1순위부터 하나씩. 가장 불리하게(천장까지) 계산하고, 넣으면 뒤 날짜 잔고가 모두 준다'], ['④ 못 넣으면', '"부족 N개". 뒤 순위가 앞 순위를 밀어내지 않는다 → 메우는 방법·대안']] as [t, d] (t)}
						<div class="flex flex-col gap-2 rounded-xl bg-surface/92 p-4 shadow-e1">
							<span class="font-bold text-brand-strong">{t}</span>
							<span class="text-[clamp(0.85rem,1.15vw,1.2rem)] leading-snug text-ink">{d}</span>
						</div>
					{/each}
				</div>
				<Panel elevation="e2" marks>
					<div class="flex flex-wrap items-center justify-between gap-4">
						<div class="flex flex-col gap-1">
							<span class="text-navy">시연: 보유 청휘석 {formatInt(gems)}개, 목표 3명</span>
							<span class="font-bold text-ink">
								단순히 나누면 {formatInt(gems)} ÷ {formatInt(f.pityGems)} =
								<span class="font-num">{Math.floor(gems / f.pityGems)}</span>명 — 정말 그럴까?
							</span>
						</div>
						<div class="flex flex-wrap gap-2">
							{@render demo(DEMOS.plannerSpread, true)}
							{@render demo(DEMOS.plannerClustered)}
						</div>
					</div>
					{#if missing.length}
						<p role="alert" class="mt-3 text-sm font-bold text-blocked">
							시연 목표가 지금 미래시에 없어요: {missing.join(', ')} — facts.ts의 DEMO_TARGETS를 고쳐
							주세요
						</p>
					{/if}
				</Panel>
			{:else if slide === 5}
				<!-- 6. 다른 기능 -->
				{@render heading('같은 데이터, 같은 계산 함수', '다른 기능')}
				<div class="grid grid-cols-3 gap-[1.5vw]">
					<Panel title="천장·확률 계산기">
						<div class="flex flex-col gap-3">
							<p class="text-[clamp(0.9rem,1.25vw,1.3rem)] text-ink">
								같은 청휘석이라도 이월된 스택에 따라 판정이 바뀌어요
							</p>
							{@render demo(DEMOS.pity)}
						</div>
					</Panel>
					<Panel title="청휘석 수급 계산기">
						<div class="flex flex-col gap-3">
							<p class="text-[clamp(0.9rem,1.25vw,1.3rem)] text-ink">
								AP를 사는 데 쓰는 청휘석을 모집 연차로 — 재화 사이의 교환
							</p>
							{@render demo(DEMOS.income)}
						</div>
					</Panel>
					<Panel title="부가기능">
						<div class="flex flex-col gap-3">
							<p class="text-[clamp(0.9rem,1.25vw,1.3rem)] text-ink">
								스포일러 없이 읽는 순서 — 메인 {f.story.main}장 · 이벤트 {f.story.events}개
							</p>
							{@render demo(DEMOS.story)}
						</div>
					</Panel>
				</div>
				<p class="text-navy">
					계산은 화면·데이터를 모르는 순수 함수 → 화면 없이 테스트하고, 플래너가 계산기의 판정
					함수를 그대로 쓴다
				</p>
			{:else if slide === 6}
				<!-- 7. 구조 -->
				{@render heading('구조', '방문자는 DB를 읽지 않는다')}
				<div class="grid grid-cols-[1fr_auto_1.25fr_auto_1fr] items-center gap-[1vw]">
					<div class="flex flex-col gap-1 rounded-xl bg-surface/92 p-4 shadow-e1">
						<span class="font-bold text-ink">관리자 페이지</span>
						<span class="text-[clamp(0.8rem,1.05vw,1.1rem)] text-navy"
							>미래시·학생·출처·설정 편집<br />저장 전 validate.py 검사</span
						>
					</div>
					<span class="font-num text-2xl text-navy">→</span>
					<div class="flex flex-col gap-1 rounded-xl bg-surface/92 p-4 shadow-e1">
						<span class="font-bold text-ink">Supabase</span>
						<span class="text-[clamp(0.8rem,1.05vw,1.1rem)] text-navy"
							>게임 데이터(정본) · 로그인 · 계정 저장값<br />쓰기는 관리자만 (행 보안 규칙)</span
						>
					</div>
					<span class="font-num text-2xl text-navy">→</span>
					<div class="flex flex-col gap-1 rounded-xl bg-surface/92 p-4 shadow-e1">
						<span class="font-bold text-ink">Cloudflare Pages 빌드</span>
						<span class="text-[clamp(0.8rem,1.05vw,1.1rem)] text-navy"
							>DB → JSON → 검사 → 빌드<br />통과해야 사이트가 바뀐다</span
						>
					</div>
				</div>
				<div class="grid grid-cols-2 gap-[2vw]">
					<Panel title="안전하게">
						<ul class="flex list-disc flex-col gap-1 pl-6 text-[clamp(0.9rem,1.25vw,1.3rem)]">
							<li>DB가 멈춰도 사이트는 그대로 (빌드 때 한 번 읽음)</li>
							<li>비밀 키 없이 — 공개용 키 + 관리자 로그인 + 보안 규칙</li>
							<li>이틀마다 DB를 레포로 내보내 PR — git이 변경 기록</li>
						</ul>
					</Panel>
					<Panel title="기술">
						<p class="text-[clamp(0.9rem,1.25vw,1.3rem)] leading-relaxed">
							SvelteKit 2 · Svelte 5 · TypeScript · Tailwind 4 · Paraglide · Supabase(DB·Auth) ·
							Cloudflare Pages · Vitest · GitHub Actions
						</p>
						<div class="mt-3">{@render demo(DEMOS.admin)}</div>
					</Panel>
				</div>
			{:else if slide === 7}
				<!-- 8. 데이터 신뢰 -->
				{@render heading('데이터', '추정은 추정이라고 말한다')}
				<div class="grid grid-cols-3 gap-[1.5vw]">
					{@render stat('출처', `${f.sources}건`, '모든 수치에 출처와 확인 여부')}
					{@render stat(
						'이벤트 1회 청휘석',
						`${formatInt(f.eventGems)}개`,
						f.eventVerified ? '운영자 실측 기록으로 보정' : '추정'
					)}
					{@render stat('미래시', `추정 ${f.recruits.estimated}기간`, '화면에 "추정"으로 표시')}
				</div>
				<Panel>
					<ul class="flex list-disc flex-col gap-2 pl-6">
						<li>
							<b>validate.py</b> — 빌드 때도, 관리자 저장 전에도(브라우저에서) 같은 검사
						</li>
						<li>테스트는 실제 데이터를 읽는다 — 데이터 실수가 테스트에서 드러난다</li>
						<li>일본 서버 공지로 배너 구성을 대조해 미래시를 바로잡는다</li>
					</ul>
				</Panel>
			{:else}
				<!-- 9. 마무리 -->
				{@render heading('마무리', '배운 것과 다음')}
				<div class="grid grid-cols-2 gap-[2vw]">
					<Panel title="배운 것">
						<ul class="flex list-disc flex-col gap-2 pl-6 text-[clamp(0.95rem,1.35vw,1.4rem)]">
							<li>계산을 데이터와 떼어 두니, 11월 모집 개편에도 데이터 몇 줄과 계산 하나로 대응</li>
							<li>불확실한 값을 숨기지 않고 표시하는 것이 신뢰가 된다</li>
							<li>직접 쓰는 사람의 실측이 가장 좋은 검증</li>
						</ul>
					</Panel>
					<Panel title="다음">
						<ul class="flex list-disc flex-col gap-2 pl-6 text-[clamp(0.95rem,1.35vw,1.4rem)]">
							<li>스토리 길잡이 사전 콘텐츠</li>
							<li>일본어판 (구조는 준비됨)</li>
							<li>미래시 공지 반영은 관리자 페이지로 계속</li>
						</ul>
					</Panel>
				</div>
				<div class="flex items-center justify-center gap-4 py-[2vh]">
					<span
						class="flex size-[clamp(3rem,5vw,5rem)] items-center justify-center rounded-full orb"
					>
						<VanitasSymbol class="w-1/2 text-white" />
					</span>
					<span class="font-num text-[clamp(1.6rem,3vw,3rem)] font-bold text-navy"
						>vanitas.live</span
					>
					<span class="text-[clamp(1.4rem,2.6vw,2.6rem)] font-bold text-ink">감사합니다</span>
				</div>
			{/if}
		</div>
	</div>

	<!-- 아래 띠: 장 이동. 발표 중에는 키보드·리모컨을 쓰고, 이 띠는 눌러서 옮길 때만 -->
	<nav
		class="relative flex items-center justify-between gap-4 px-4 pb-3 text-sm text-navy"
		aria-label="장 이동"
	>
		<a href={adminHref} class="rounded px-2 py-1 hover:bg-surface/70">관리자로</a>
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
</div>
