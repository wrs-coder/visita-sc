# Presentation rules
- SidebarSyncInfo only displays the current account's existing device-sync report and listens for its completion event; never start a network request from it, because status text must not increase sync traffic.
