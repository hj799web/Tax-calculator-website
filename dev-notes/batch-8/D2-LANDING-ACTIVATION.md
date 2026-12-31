# D2 landing activation — compatibility-first routing

Owner requested the institutional homepage as the default public entry point. The HTML entry selects #/welcome before Vue Router initializes for a bare URL with neither a hash nor a query. Explicit hash routes and existing query-only entry links are preserved; the latter retain their prior calculator behavior. The calculator route retains its existing name and / path, with /calculator as an alias. The App renders the calculator for either route by checking the route name. New homepage and shared navigation calculator links use /calculator. The previous /welcome route and welcome.html remain compatible. Shared budget and simulator paths are not changed.

Brand metadata and PWA shortcut destinations now reflect the public homepage and hash-based tool routes. Existing storage, calculation logic, research flags, and dependency versions are unchanged. Existing PWA identity, scope and start URL are preserved.

Tests: add bare landing, explicit calculator alias, legacy query entry, refresh and history navigation coverage; retain the existing legacy calculator, static welcome, bilingual profiles and tool link assertions. Independent CI must pass before merge or production release. Full visual and assistive-technology review remains outstanding. No research activation or D3 work is included.
