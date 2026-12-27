---
title: Introduction
description: Run a command in a disposable Linux microVM on your own computer.
group: Get started
order: 1
---

Nestlet runs a command in a disposable Linux microVM with its own kernel. With `--rm`, the machine and everything it wrote are deleted when the command ends.

Start with [Your first machine](/docs/nestlet/first-machine), which opens a shell in Alpine with one command.

## Choose your starting point

- [Installation](/docs/nestlet/installation): install the CLI and run `nestlet daemon install --user`.
- [Your first machine](/docs/nestlet/first-machine): open a shell in Alpine with one command.
- [How Nestlet works](/docs/nestlet/how-it-works): where a machine's files go, and what is left when it ends.
- [Run a web server](/docs/nestlet/web-server): reach a server in a machine from your computer.
- [machine.exec()](/docs/nestlet/reference/machine-exec): run a command and read its output and exit status.

## Inside a machine

The TypeScript SDK starts a machine from your program. This needs `npm install nestlet` and access to `/dev/kvm`. The first run pulls Alpine from Docker Hub.

```ts title="example.mts"
import { Machine } from 'nestlet';

await using vm = await Machine.start({ image: 'alpine' });
const result = await vm.exec(['uname', '-s']);
const text = new TextDecoder().decode(result.stdout);
console.log(text); // Linux
```
