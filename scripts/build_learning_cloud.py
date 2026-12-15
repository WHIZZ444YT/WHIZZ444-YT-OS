"""Shared status panel for the private Academy synchronization adapter."""

CLOUD_ASSETS = ('<link rel="stylesheet" href="/assets/learning-cloud.css">'
                '<script type="module" src="/assets/learning-cloud.mjs"></script>')
CLOUD_PANEL = (
    '<section class="content-section learning-cloud" aria-label="Academy cloud sync" data-learning-cloud>'
    '<h2>Academy cloud sync</h2><p role="status" data-learning-cloud-status>Learning records are saved on this device.</p>'
    '<a href="/academy/settings/" data-learning-backup-link hidden>Open device backup</a>'
    '<button type="button" data-learning-cloud-retry hidden>Sync now</button> '
    '<a href="/account/" data-learning-cloud-sign-in hidden>Open account sign-in</a>'
    '<section data-learning-cloud-detail hidden><h3>Review conflicting revisions</h3>'
    '<p>Both versions are retained until you choose a revision. Submitted work can be kept as saved or revised through its editor.</p>'
    '<ol data-learning-cloud-conflicts></ol><button type="button" data-learning-cloud-more hidden>Show more conflicts</button></section>'
    '</section>'
)
