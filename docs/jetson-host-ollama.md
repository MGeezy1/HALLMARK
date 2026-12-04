# Running on NVIDIA Jetson with the host's Ollama

Notes from running Saint Nick on a **Jetson AGX Orin** (arm64, JetPack / Ubuntu 24.04) with
inference on the **host's GPU Ollama** instead of the bundled `ollama` sidecar. Most of this
applies to any host that already runs Ollama natively.

## Use the host Ollama, not the sidecar

The bundled sidecar ([offline-inference.md](offline-inference.md)) runs the stock
`ollama/ollama` image. On a Jetson that image does not use the integrated GPU, so it falls back
to CPU. A host Ollama built for Jetson uses the GPU.

1. Turn the sidecar off with a `docker-compose.override.yml` next to `docker-compose.yml`
   (Compose loads it automatically):

   ```yaml
   services:
     ollama:
       profiles: ["offline-ollama"]   # only starts with --profile offline-ollama
   ```

2. Point the app at the host in `.env`. Set every value: an **empty** value makes Compose fall
   back to the sidecar defaults (`http://ollama:11434`, `llama3.1:8b`).

   ```
   SANTA_LLM_PROVIDER=ollama
   SANTA_LLM_BASE_URL=http://host.docker.internal:11434
   SANTA_LLM_MODEL=qwen3-coder:30b
   SANTA_LLM_PRIVATE_ENDPOINTS=host.docker.internal:11434
   ```

   In the UI, an LLM profile with format **ollama** and base URL
   `http://host.docker.internal:11434/v1` works too. A saved profile takes precedence over these
   variables.

3. Ollama must listen beyond loopback (`OLLAMA_HOST=0.0.0.0:11434`), and any host firewall must
   let the Compose bridge subnets reach port 11434. Check the subnets with
   `docker network inspect <project>_default`. A host firewall that only allows loopback and a
   VPN interface fails with a timeout from the connection test.

## Model choice

Planning needs strict tool calls. In our runs:

| Model | Result |
| --- | --- |
| `qwen3:14b` | Invented asset IDs in `add_intent`; looped on `report_planning_wait`. |
| `qwen3-coder:30b` (MoE, ~3B active, ~18 GB) | Well-formed tool calls, ~1 s warm round trip, but still loops on `report_planning_wait` when a worker pauses. |
| `llama3.1:8b` | Not tried; weaker at tool use than the above. |

A Mixture-of-Experts model does **less** GPU work per token than a smaller dense model, so
`qwen3-coder:30b` runs cooler and faster than `qwen3:14b`. A hosted model for the `goals` and
`planner` agents only (System → Agents → Default model) avoids the planner loops; workers can
stay local.

## Thermals and power

Inference keeps the GPU near full load for the whole task. A Jetson module **must** have a
heatsink on its thermal transfer plate. A fan blowing across a bare module is not enough: the
board shuts off within minutes with no shutdown in the journal (`journalctl -b -1` just stops).

- Fit an active heatsink made for the module (AGX Orin: 100 × 87 mm footprint, M3 mounting).
- Cap power while testing: `sudo nvpmodel -m <id>` (see `/etc/nvpmodel.conf` for IDs; 30 W is a
  good start). `nvpmodel -q` shows the current mode.
- Fan profile: set `FAN_DEFAULT_PROFILE cool` in `/etc/nvfancontrol.conf`, then
  `sudo systemctl stop nvfancontrol && sudo rm -f /var/lib/nvfancontrol/status && sudo systemctl start nvfancontrol`.
- Fewer concurrent workers (System → Settings) gives the GPU idle gaps.
- Watch temperatures with `cat /sys/class/thermal/thermal_zone*/temp` (millidegrees C).

While cooling is not sorted, stop auto-start so a reboot does not resume a task and overheat
again: `docker update --restart=no <project>-saintnick-1 <project>-saintnick-runner-1`. Set it
back with `--restart=unless-stopped`.

## Disk

Jetson eMMC is small (64 GB on AGX Orin). The app image is about 9 GB and a full build uses
about 15 GB of build cache. Run `docker builder prune -af` after building, and keep Ollama
models on NVMe (`OLLAMA_MODELS=/path/on/nvme`).

## Building

- The Dockerfiles use `--platform=$BUILDPLATFORM`, so Docker needs **buildx** (BuildKit). The
  classic builder fails. Docker Compose v2 and buildx can be installed per user under
  `~/.docker/cli-plugins/`.
- The worker and egress-proxy images are in the `build-only` profile, and `up --build` skips
  them. Build them explicitly, or tasks fail with "no such image":

  ```
  docker compose --profile build-only build saintnick-worker saintnick-egress-proxy
  ```

- A task keeps its worker container. After rebuilding the worker image, start a new task to use
  it.

## Binding to a VPN address

To reach the UI over a VPN such as Tailscale without exposing it on the LAN, set
`SANTA_BIND_ADDR` to the VPN address. Docker can start before the VPN interface exists, and then
the port bind fails. A `@reboot` cron job that waits for the address and then runs
`docker compose up -d` fixes that.

## Target approval stalls

Approving the target domain pins its resolved IPs, but a tool that dials an IP literal (for
example `WebFetch` to a CDN address) raises a separate approval. If a worker hits a pending
approval it pauses with "OPERATOR INPUT REQUESTED", and a local planner can then loop trying to
register a wait. To recover:

1. Approve the pending request.
2. Reply to the paused intent, or tell the main agent that approval is granted and which work
   to dispatch.

Task activity is written to the database (`activity` table), not to container logs. A task can
show "created" in the list while its planner is working.
