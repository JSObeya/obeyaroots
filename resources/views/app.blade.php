<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="icon" type="image/png" href="/images/obeya-logo.png">
    <link rel="apple-touch-icon" href="/images/obeya-logo.png">
    @if(request()->is('shared/*'))
        <meta name="robots" content="noindex, nofollow">
        <meta name="referrer" content="no-referrer">
    @endif
    <title inertia>{{ config('app.name', 'Obeya Family Roots') }}</title>
    <script>
        (function () {
            try {
                var stored = localStorage.getItem('lineage-theme');
                var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (stored === 'dark' || (!stored && prefersDark)) {
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                }
            } catch (e) {}
        })();
    </script>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body class="h-full bg-parchment text-ink dark:bg-charcoal dark:text-stone-100 font-sans text-base leading-relaxed selection:bg-forest/20 dark:selection:bg-gold/30">
    @inertia
</body>
</html>
