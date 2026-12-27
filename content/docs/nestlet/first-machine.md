---
title: Your first machine
description: Open a shell in a fresh Alpine machine and throw it away.
group: Get started
order: 3
---

Open a shell in a new Alpine machine, check which kernel it runs, then exit and confirm the machine is gone.

## Before you start

- Nestlet installed and `nestlet daemon install --user` completed ([Installation](/docs/nestlet/installation))
- Internet access the first time you use an image

## Open a shell in Alpine

`-it` connects your terminal to the machine. The first run pulls the Alpine image from Docker Hub; later runs start from the local copy.

```sh title="Terminal"
nestlet run --rm -it alpine /bin/sh
```

`--rm` deletes the machine when the command ends; without it, the machine keeps running until you delete it with `nestlet rm -f`. The machine has no network access unless you add `--network`, which on Linux needs the `passt` package.

> No host answers? If the CLI prints `no host answers at /run/user/1000/nestlet/host.sock`, the host service isn't installed or isn't running. [Run setup again](/docs/nestlet/installation#set-up-the-host-on-linux).

> Other images: pass an image and a command. `nestlet run python:3.13-alpine python3 --version` prints `Python 3.13.18`. In Nestlet 0.6.3 and earlier, `debian` and `ubuntu` fail with `machine failed to start`; Alpine-based images work.

## Check the guest kernel

At the Alpine prompt, print the kernel name, then leave the shell. Exiting the shell deletes the machine and every file you changed in it.

```console title="Alpine guest"
/ # uname -s
Linux
/ # exit
```

## Confirm the machine is gone

Back on your computer, list the machines on the host. Your Alpine machine is gone, so only the header line is left.

```console title="Terminal"
$ nestlet ps
NAME   STATUS   IMAGE   UPTIME   RESOURCES
```
