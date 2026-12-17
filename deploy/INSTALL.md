# Install AIOMobile

Serve AIOMobile at `/mobile/` on the **same HTTPS origin** as AIOStreams. Your existing server handles admin login, API requests and live updates. Route only `/mobile` and `/mobile/…` to the static files.

| Starting point | Go to |
| --- | --- |
| Docker and Traefik already serve AIOStreams | [Build from source](#install-from-source-with-traefik) |
| You downloaded a ready-built deployment archive | [Use an archive](#install-from-a-release-archive) |
| You have a separate static server or proxy | [Other reverse proxies](#other-reverse-proxies) |
| AIOMobile is already running | [Update](#updating-an-existing-deployment) or [roll back](#rollback) |

## Install from source with Traefik

Use this path for the latest changes on `main`. You need Git, Node.js 22.18 or newer, npm and Docker Compose. The example assumes Traefik's Docker provider, a `websecure` entry point and an existing external network shared with Traefik.

### 1. Build the site

```sh
git clone https://github.com/thetoadsage/aiomobile.git
cd aiomobile
npm ci
npm run build
mkdir -p deploy/site/mobile
cp -R dist/. deploy/site/mobile/
cd deploy
```

You can build elsewhere and transfer the prepared `deploy/` directory to the server. Include the hidden `.env.example` file.

### 2. Configure routing

Work in the directory containing `compose.yaml`. Keep this Compose project separate from AIOStreams. For a **new** installation, run `cp .env.example .env`, then edit `.env`.

| Variable | Example | What to enter |
| --- | --- | --- |
| `AIOSTREAMS_HOSTNAME` | `aio.example.com` | Hostname only, without the scheme or path |
| `AIO_DOCKER_NETWORK` | `aio_network` | External network Traefik uses to reach the container |
| `AIO_TLS_RESOLVER` | `letsencrypt` | Your certificate resolver |
| `AIO_AUTH_MIDDLEWARE` | `authelia@docker` | Your existing authentication middleware |

An empty middleware value falls back to `authelia@docker`. If your proxy handles authentication another way, adapt the router labels to match it. Keep existing access controls in place. No AIOStreams password or API key belongs in this file.

### 3. Start the static server

```sh
docker compose -p aiomobile config --quiet
docker compose -p aiomobile run --rm --no-deps aiomobile -t
docker compose -p aiomobile up -d --no-deps aiomobile
docker compose -p aiomobile ps
```

The second command checks Nginx configuration. The container listens on port 8080 inside Docker. Its health check tests Nginx, so [verify the public route](#check-the-installation) too.

## Install from a release archive

1. Compare the deployment archive’s SHA-256 digest with its entry in `SHA256SUMS`. Check the release notes for included features. Older archives can differ from `main`.
2. Extract the **deploy** archive into a new, empty directory. It already contains `site/mobile/`. The **source** archive requires a build.
3. From the extracted directory, follow [Configure routing](#2-configure-routing) and [Start the static server](#3-start-the-static-server).

## Check the installation

1. Open `https://YOUR-AIOSTREAMS-HOST/mobile/`. Complete any proxy sign-in, then sign in as an AIOStreams administrator.
2. Leave **AIOStreams base URL** blank. Open Streams and Usenet. An empty stream list is normal when nobody is streaming.
3. If you see a blank page, check that `/mobile/manifest.json`, `/mobile/sw.js` and the JS and CSS linked from the page return their own content. HTML in place of JavaScript usually means a missing file or a routing error.
4. If data only updates periodically, check the proxy’s [live connection settings](#other-reverse-proxies).

### iPhone testing

In Safari, tap **Share → Add to Home Screen**. Turn on **Open as Web App** if offered, then tap **Add**. Launch the installed app and sign in again if prompted.

## Updating an existing deployment

Back up the site, configuration and private `.env` outside the web root. Build the new source in a separate checkout with `npm ci` and `npm run build`, or unpack a verified deploy archive into a staging directory.

For a source build, run this from the new checkout. Set `live` to the existing site’s **mobile directory**. For a deploy archive, set `new` to its extracted `site/mobile` directory.

```sh
set -eu
new=dist
live=/path/to/aiomobile/site/mobile
test -f "$live/index.html"
cp -R "$new/assets/." "$live/assets/"
cp -R "$new/icons/." "$live/icons/"
cp "$new/manifest.json" "$live/"
for file in index.html sw.js; do
  cp "$new/$file" "$live/$file.new"
  mv "$live/$file.new" "$live/$file"
done
```

Keep old assets for open clients. Publish the worker last so it can fetch every file it references. Static changes need no restart. If the Nginx configuration or image changed, repeat [the service checks](#3-start-the-static-server) from the live Compose directory and recreate the static container if needed.

[Check the installation](#check-the-installation), then reopen the app and tap **Update** if prompted.

## Rollback

Use the backup as the source for the same copy sequence. Keep both sets of assets until open clients have updated. Restore the previous configuration if needed and recreate only the static service with `docker compose -p aiomobile up -d --no-deps --force-recreate aiomobile`.

To uninstall the standalone service and its route, run `docker compose -p aiomobile down` from its Compose directory. This leaves the external network and files intact.

## Other reverse proxies

From the source checkout run `npm ci` and `npm run build`. Copy the contents of `dist/` into your web root’s `mobile/` directory. A ready-built archive supplies the same files in `site/mobile/`.

For Nginx, these locations assume the app is at `/srv/www/mobile/`. Add them inside your existing HTTPS server block. Apply your existing access controls to these locations too. Check any inherited security headers when adding location-specific headers.

```nginx
location = /mobile { return 301 /mobile/; }
location = /mobile/sw.js {
    root /srv/www;
    add_header Cache-Control "no-cache, no-store" always;
    try_files $uri =404;
}
location /mobile/assets/ {
    root /srv/www;
    add_header Cache-Control "public, max-age=31536000, immutable" always;
    try_files $uri =404;
}
location /mobile/ {
    root /srv/www;
    add_header Cache-Control "no-cache" always;
    try_files $uri $uri/ /mobile/index.html;
}
```

On your existing AIOStreams dashboard API proxy, disable buffering and caching for SSE and allow long-lived connections:

```nginx
proxy_http_version 1.1;
proxy_set_header Connection "";
proxy_buffering off;
proxy_cache off;
proxy_read_timeout 1h;
```

Keep the existing `proxy_pass` and authentication directives. Validate the configuration before reloading, then [check the installation](#check-the-installation).

## Building release archives

Maintainers need the source checkout, Node.js 22.18 or newer, npm and Python 3.9 or newer. Check the version in `package.json` first. Packaging overwrites files of the same name in `releases/`.

```sh
npm ci
npm run release:package
```

This runs lint, unit tests, type checking and the production build. Run browser tests separately with `npm run test:e2e`. Review both archives, `SHA256SUMS` and the generated release notes before publishing. Include only checks performed for that build.
