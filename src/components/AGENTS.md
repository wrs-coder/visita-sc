# Presentation rules
- SidebarSyncInfo only displays the current account's existing device-sync report and listens for its completion event; never start a network request from it, because status text must not increase sync traffic.

- Release dialogs filter both current notes and history with releaseSectionsFor and resolve invite audiences with releaseViewer; preserve audience metadata in update responses so store prompts cannot show SC-only news to elders or wives.
- Screen guides (screen-guide.ts + ScreenGuide) mark real items with data-guide and keep "seen" only in device localStorage, waiting for dialogs and other guides to close, because guides must never touch saved data or stack on each other.
