# Global navigation and app shell

The baseline is `ef40262ce4e7a2b0caa3935b2bdcce9089f7b5bf` on `main`, which includes merged phases 02 and 03.

| Surface | Before | Candidate |
|---|---|---|
| Sidebar | Static group labels | Generated anchors remain available and JavaScript turns group labels into disclosure buttons. Desktop collapsed mode keeps icon destinations reachable. |
| Academy context | Local Academy tabs and sidebar | Breadcrumbs link to Overview and Academy as applicable and identify the current page. |
| Mobile drawer | Existing Escape and focus restoration | Focus trapping excludes links in closed groups. Escape returns focus to the opener. |
| History and preferences | Sidebar width persisted | Group preferences persist independently. The active group opens on direct arrival and on history restoration. The generated current indicator follows the URL. |

Existing layout includes a sticky header, a persistent rail, and optional context panes. Existing nav grouping and chart controls are retained. New feature destinations require their own routes.

The Chromium regression navigates from Academy to a direct lesson URL at 320px, reloads, checks the active indicator, collapses the group, dismisses the drawer with Escape, and goes Back. The existing shared Chromium checks cover desktop and the no-script fallback. Build and compare both cutover manifests. Field timing, hosted private sessions and assistive technology speech require separate evidence.

Rollback by reverting the scoped commit or restoring the preceding static artifact. Navigation preferences use a separate browser key. No data migration is needed.
