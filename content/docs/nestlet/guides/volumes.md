---
title: Share a directory with a volume
seoTitle: Mount a Host Directory in a Disposable VM | Nestlet
description: Mount a host directory into a machine so files written inside it survive the machine.
group: Guides
order: 14
---

A volume is a host directory that you register with the runtime and mount into a machine. Files written there stay on your computer after the machine is destroyed, and several machines can mount the same volume.

Volumes work on Linux, with the embedded engine or a host. macOS and Windows hosts do not support them.

## The program

It creates a volume, writes one file into it and one onto the machine disk, takes a disk snapshot and destroys the machine.

```ts title="main.mts" tab="TypeScript" src="nestlet/storage-lifecycle/main.mts"
```

```python title="main.py" tab="Python" src="nestlet/storage-lifecycle/main.py"
```

```go title="main.go" tab="Go" src="nestlet/storage-lifecycle/main.go"
```

```sh title="main.sh" tab="CLI" src="nestlet/storage-lifecycle/main.sh"
```

Run it:

```sh title="Terminal" tab="TypeScript"
node main.mts
```

```sh title="Terminal" tab="Python"
python main.py
```

```sh title="Terminal" tab="Go"
go run main.go
```

```sh title="Terminal" tab="CLI"
sh main.sh
```

```text title="Output" src="nestlet/storage-lifecycle/output/main.mts.txt"
```

The volume file is on your computer, the machine disk file came back with the snapshot, and the snapshot has no volume data. [Storage](/docs/nestlet/concepts/storage) compares what survives what.

## Keep one client open

A volume created with the SDK belongs to the runtime that created it. With the embedded engine, the top-level TypeScript `Volume` class closes its runtime when no machine or snapshot is held, and the volume is forgotten: `Volume.create` followed by `Volume.open` fails with `not-found` in SDK {{nestletSdkVersion}}. Use `createNestletClient()` and its `machines.createVolume`, and keep the client open while you use the volume. In Python, use one `nestlet.connect()` block. In Go, use one `Connect` client.

## Mount options

Volumes mount read-write by default, owned by guest user 0:0. The CLI takes options after the path: `--volume docs-data:/data:ro` or `:rw,uid=1000,gid=1000`. Register an existing directory with `--path`:

```sh title="Terminal"
nestlet volume create docs-data --path /home/you/data
nestlet run --rm --volume docs-data:/data alpine ls /data
nestlet volume rm docs-data
```

Removing a volume only unregisters it. A directory you gave with `--path` is left alone.

## Limits

- A machine with a volume cannot be restarted.
- A fork or snapshot of a machine with mounts must say whether each volume is `shared` or `copy`. A disk snapshot does not include volume files.
- A volume exposes host files to the guest, including to code running as guest root. Mount only what the machine needs. See [security](/docs/nestlet/security).

## Related

- [Copy files](/docs/nestlet/guides/files)
- [Fork a machine](/docs/nestlet/guides/fork)
- [Storage](/docs/nestlet/concepts/storage)
