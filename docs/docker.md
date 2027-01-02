# Eteru VFX in Docker

## Start the studio on a Docker host

Run this in the repository root on the target machine with Docker and the Compose plugin.

```sh
docker compose up --build --detach --wait
```

Open [the studio](http://127.0.0.1:8082/). To publish on a LAN, set `VFX_BIND` to the Docker host's LAN IPv4 address and optionally set `VFX_PORT` before running Compose. The default binding is loopback. Keep the same host and port to keep the browser's saved projects accessible. The service runs the built web app only. It needs no database, writable volume or access to the Docker socket. MCP remains a separate command-line tool.

```sh
docker compose ps
docker compose logs --tail=40 studio
docker compose down
```

The default build creates a fresh site from the TypeScript sources. To reuse a local `dist/` after `npm ci` and `npm run build`, set `VFX_TARGET=prebuilt` before running Compose with BuildKit. The browser revalidates the catalog, entry JS and CSS. Hashed modules can be cached across deployments.

## Quick deployment from Windows to an existing Proxmox guest

Run `deploy.bat` to build and deploy. Run `deploy.bat --check` to validate the local profile and Compose file, or `deploy.bat --prebuilt` to deploy the last build without rebuilding. The equivalent CLI is `npm run docker:deploy`.

The optional remote workflow needs Node 20+, npm, tar, an existing SSH profile with a trusted host key, a shared transfer folder and a Linux guest with QEMU Guest Agent, Docker Compose, curl, ip, cmp, flock and sha256sum. The SSH account needs authorization to execute the guest deployment command via `sudo -n qm guest exec`. Use an existing administrative profile. The script does not add keys or change SSH settings.

Keep the machine-specific profile in `.vfx-workspace/docker.json`, outside version control and outside the public distribution. Replace the example values with the deployment host's existing configuration.

```json
{
  "pve": "my-hypervisor",
  "vm": 123,
  "share": "Z:\\exchange\\eteru-vfx",
  "mount": "/mnt/shared/exchange/eteru-vfx",
  "bind": "192.0.2.10",
  "port": 8082
}
```

`share` and `mount` must be views of the same directory. The transfer archive contains only the release site and container configuration. The guest verifies its SHA-256 before extraction and serializes deployments under `/opt/eteru-vfx`. Compose starts only the `eteru-vfx` project. Checks compare the served HTML, CSS, JS and catalog manifest with the release. A failed startup or mismatch triggers a return to the previous verified release when available. Inspect old images and release folders before removing them.

For a manual rollback, use the following on the Docker host after a successful upgrade. Verify the intended release and make sure no deployment is in progress.

```sh
cd /opt/eteru-vfx/previous
docker compose -p eteru-vfx --env-file deploy.env up --no-build --detach --wait studio
```
