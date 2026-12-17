# Deploy AIOMobile

[Install from source](INSTALL.md#install-from-source-with-traefik) · [Use another proxy](INSTALL.md#other-reverse-proxies) · [Update](INSTALL.md#updating-an-existing-deployment) · [Roll back](INSTALL.md#rollback)

The Compose example serves `site/mobile/` through Nginx. Build the site before starting the container. Traefik routes `/mobile/` to it and leaves login and API requests with AIOStreams.

Copy `.env.example` to a private `.env` for a new installation. Keep backups and credentials outside the web root.
