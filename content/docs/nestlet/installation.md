---
title: Installation
description: Install the Nestlet CLI and host on Linux, an Apple Silicon Mac or Windows, then run nestlet daemon install.
group: Get started
order: 2
---

Install the `nestlet` CLI and its host on Linux x86-64, on an [Apple Silicon Mac](/docs/nestlet/installation#set-up-the-host-on-macos) or on [Windows](/docs/nestlet/installation#set-up-the-host-on-windows). On Linux, run `nestlet daemon install` for a system host or `nestlet daemon install --user` for a user host. System installation verifies the release and requests sudo; it does not require GitHub CLI. Only run it if you trust the installed CLI, which controls the commands sent to sudo.

## Before you start

On Linux:

- Linux x86-64 with read and write access to `/dev/kvm`
- QEMU, `qemu-img` and OVMF firmware
- `mkfs.ext4`, from e2fsprogs
- A systemd user session
- passt, for machines with network access

On macOS:

- A Mac with Apple Silicon
- macOS 27.2.1 is the version tested, on an Apple M5
- Nestlet 0.7.3 or later

On Windows:

- Windows x86-64. Tested on Windows Server 2025 build 26100 in a virtual machine only; Windows 11 and physical computers are not tested
- The Windows Hypervisor Platform turned on
- Nestlet 0.7.4 or later

## Install the binaries

The installer downloads `nestlet` and `nestletd` from the latest release into `~/.local/bin`. It checks the archive against the release's SHA-256 and installs nothing if it doesn't match or completion generation fails. On macOS the files go into `~/.local/share/nestlet/versions/`, with links in `~/.local/bin`.

```sh title="Terminal"
curl -fsSL https://github.com/Luqueee/nestlet/releases/latest/download/install.sh | sh
```

If `~/.local/bin` is not on your PATH, the installer prints a warning with the `export` line to add to your shell profile.

The installer configures completion for Bash, Zsh and Fish found on PATH. Open a new shell session to use it. Bash and Zsh scripts go under `${XDG_DATA_HOME:-~/.local/share}/nestlet`, with entries in `~/.bashrc` and `${ZDOTDIR:-$HOME}/.zshrc`. Fish uses `${XDG_CONFIG_HOME:-~/.config}/fish/completions/nestlet.fish`. Shells configured not to read their usual startup files need manual configuration.

For a source build, or to activate completion in the current shell, run:

```sh title="Terminal"
# Bash
source <(nestlet completion bash)
# Zsh
autoload -Uz compinit && compinit
source <(nestlet completion zsh)
# Fish
nestlet completion fish | source
```

Add the matching command to your shell's startup file for future sessions.

> Build from source: run `cargo build --locked -p nestlet-runtime --bins` in the repository and put both binaries on your PATH.

## Optional: check who built the release

The SHA-256 check catches a damaged download. To also confirm that GitHub Actions built the release from the Nestlet repository, check its build provenance, signed with Sigstore. The installer deletes the archive it downloads, so fetch it again and verify it with the GitHub CLI, signed in. Enter the version printed by the installer. On macOS the file name ends in `-aarch64-macos.tar.gz`:

```sh title="Terminal"
read -r version
f="nestlet-${version}-x86_64-linux-musl.tar.gz"
curl -fsSLO "https://github.com/Luqueee/nestlet/releases/download/v${version}/$f"
gh attestation verify "$f" --repo Luqueee/nestlet
```

`gh` exits with a nonzero status if the archive has no valid provenance from that repository.

## Set up the host on Linux

Run `nestlet daemon install --user` as your normal user; it doesn't use sudo. It checks KVM, QEMU, the OVMF firmware, `mkfs.ext4` and passt, downloads the guest kernel and disks (about 16 MB) into `~/.local/share/nestlet/guest/`, and installs a systemd user service for the host. From then on, systemd starts the host the first time you run a command.

```sh title="Terminal"
nestlet daemon install --user
```

When a check fails, the command prints a `missing` line with the package for your distribution and exits with status 1. Without OVMF, for example: ``missing OVMF firmware not found: install the `edk2-ovmf` (Arch, Fedora) or `ovmf` (Debian, Ubuntu) package; …``.

Install the package and run the command again. It skips what is already in place, so you can run it as often as you need.

If the `/dev/kvm` check fails, add yourself to the `kvm` group with `sudo usermod -aG kvm $USER`, then log out and back in.

> No systemd? Run `nestlet daemon install --user --no-units`, then keep `nestletd` running in a terminal while you use the CLI.

> After logout: the user service stops when you log out. `nestlet daemon install --user --linger` keeps it running.

## Set up the host on macOS

Run `nestlet daemon install` as your normal user. It checks the guest files, which came with the programs, and registers a launch agent that starts the host now and at each login. It prints the path of the host's socket, which the SDKs read from `NESTLET_SOCKET`.

```console title="Terminal"
$ nestlet daemon install
nestlet daemon install (nestlet 0.7.3)
ok       program and guest files verified
ok       host running, and at each login: /Users/you/Library/LaunchAgents/dev.nestlet.nestletd.plist
ok       socket, NESTLET_SOCKET for the SDKs: /Users/you/.local/state/nestlet/run/host.sock
nestlet daemon install done: `nestlet run -it alpine /bin/sh`
```

Machines on a Mac run ARM64 images only. Shared directories, snapshots and forks are not available: the host refuses them by name. The [macOS host reference](https://github.com/Luqueee/nestlet/blob/main/docs/runtime/README.md#macos-host) lists every difference.

## Set up the host on Windows

In PowerShell, install Nestlet:

```powershell title="PowerShell"
powershell -c "irm https://github.com/Luqueee/nestlet/releases/latest/download/install.ps1 | iex"
```

Open a new terminal, so that `nestlet` is on your PATH, and set up the host:

```powershell title="PowerShell"
nestlet daemon install
```

The installer puts the programs, QEMU and the guest files in `%LOCALAPPDATA%\nestlet` and adds `nestlet` to your PATH. `nestlet daemon install` starts the host, sets it to start at each sign-in and prints its pipe, which the TypeScript SDK reads from `NESTLET_SOCKET`. Neither needs administrator permission.

Turning on the Windows Hypervisor Platform does. When it is off, the command fails with: ``the Windows Hypervisor Platform is not enabled: run `Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform` in PowerShell as administrator, then restart Windows; if it is enabled already, turn on virtualization in the firmware settings``

Shared directories, memory snapshots, system disks, `build` and bridges are not available, and neither are the Go and Python SDKs. The [Windows host reference](https://github.com/Luqueee/nestlet/blob/main/docs/runtime/README.md#windows-host) lists every difference.

## Update on macOS and Windows

If you used the installer, `nestlet update` installs a newer signed release and updates a host you had set up. It asks before it stops running machines, and leaves a stopped host stopped. `--channel stable|dev` picks the channel. `--branch` is Linux only.

Version 0.7.4 and earlier do not have the command on these systems. Run the installer once more, then `nestlet daemon install`. This stops running machines.

## Run a command

Start a machine from the Alpine image and print its kernel name. The first run pulls Alpine from Docker Hub; later runs use the local copy.

```console title="Terminal"
$ nestlet run alpine uname -s
Linux
```

## Give a machine network access

Machines start offline. `--network` connects one to the internet through [passt](https://passt.top/), which the host starts for that machine and stops with it. Install the `passt` package from your distribution; the installation prints an `ok` line for it, or a `warning` if it is missing. On macOS and Windows the installed files include a program for this, `nestlet-net`.

Check that a machine can resolve names:

```console title="Terminal"
$ nestlet run --network alpine nslookup example.com
Server:		10.0.2.3
Address:	10.0.2.3:53

Non-authoritative answer:
Name:	example.com
Address: 104.20.23.154
…
```

`10.0.2.3` is the DNS server that passt or `nestlet-net` provides inside the machine. Without `--network`, the same command fails with `Connection refused`. If a Linux host has no passt, it refuses to start the machine.

A machine with network access can't reach services that listen only on your computer's `127.0.0.1`. It can reach your local network, including your computer's own address on it, and so can any code you run in it. Only give it to workloads you trust. To forbid networking on a host, set `"nat": false` in `~/.config/nestlet/host.json`, or `%LOCALAPPDATA%\nestlet\host.json` on Windows.

## Copy files in and out

`nestlet cp` copies a file or a directory between your computer and a running machine. Write the side in the machine as `MACHINE:PATH`, with an absolute path. Start a machine, send it the current directory without `node_modules`, then bring the directory back under a new name:

```sh title="Terminal"
nestlet run --name box alpine true
nestlet cp --exclude node_modules . box:/app
nestlet cp box:/app ./app-from-box
```

The first line prints how to enter or remove the machine; the copies print nothing when they succeed. If the destination is a directory, the copy goes inside it under the source name. Otherwise it takes the destination name. A source of `.` or ending in `/.` copies what the directory holds. Symbolic links are copied as links, and existing files are overwritten. The image needs `sh` and `tar`. Remove the machine with `nestlet rm -f box`.
