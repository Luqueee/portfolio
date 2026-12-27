---
title: How Nestlet works
description: Follow one command into a guest and see what survives when it ends.
group: Concepts
order: 4
---

Follow one `nestlet run --rm` from your terminal into a machine and back, and see why a file written in one machine never shows up in the next.

## Who runs the command?

The CLI sends your command to the host over a Unix socket. If the host isn't running, systemd starts it on that first connection, using the user service `nestlet daemon install --user` installed. The host boots a machine with QEMU and waits for Nestlet's agent, a small program that runs inside every guest and carries out commands for the host. The agent runs yours and streams the output back to your terminal.

On a Mac, launchd starts the host when you log in, and machines boot with Apple's Virtualization.framework instead of QEMU. On Windows, the host starts when you sign in, the CLI reaches it over a named pipe, and QEMU boots machines with the Windows Hypervisor Platform.

> Booted is not ready: a machine can run commands before a server inside it accepts connections. [Run a web server](/docs/nestlet/web-server) shows what that looks like from your computer.

## Where the files go

The host keeps images in a local catalog and pulls from Docker Hub the first time you name one. Each machine boots from a disk made from that image, and everything the machine writes goes to its own overlay. Two machines from the same image never see each other's changes.

When a `--rm` command ends, the host deletes the machine and its overlay. The image stays.

> Without `--rm`, a plain `nestlet run` leaves the machine running when the command ends. `nestlet ps` lists it and `nestlet rm -f` deletes it. In the SDK, `stop()` powers a machine off and keeps its disk; `destroy()`, or the end of an `await using` block, deletes it.

## Try it: leave a file behind

The first command writes a file in one machine and reads it back. The second starts a new machine from the same image and looks for that file.

```console title="Terminal"
$ nestlet run --rm alpine /bin/sh -c 'echo hello > /tmp/nestlet-note && cat /tmp/nestlet-note'
hello
$ nestlet run --rm alpine /bin/sh -c 'test ! -e /tmp/nestlet-note && echo clean'
clean
```

The second machine prints `clean`: the file went away with the first machine's overlay.
