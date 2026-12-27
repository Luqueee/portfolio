---
title: machine.exec()
description: Run a command as root inside a guest and collect its output and exit status.
group: TypeScript SDK
order: 6
---

Runs one command as root in a started machine and resolves with its output and exit status. Get the machine from `Machine.start`.

```ts
exec(command, options?) : Promise<ExecResult>
```

## Parameters

`command`: `readonly string[] | string`. An array is the argument list, passed as is. A string runs through the guest's shell, which expands variables and wildcards: `'echo /etc/os-*'` prints `/etc/os-release`.

`options`: `ExecOptions`, optional.

| Option | Type | Description |
|---|---|---|
| `timeoutMs` | `number?` | Longest the command may run, in milliseconds. Default 60 000 (also for 0), at most 600 000. |
| `maxOutputBytes` | `number?` | Most bytes kept from each of stdout and stderr. Default 64 KiB (also for 0), at most 1 MiB. |

```ts title="Running machine"
const result = await machine.exec(
  ['uname', '-s'],
  { timeoutMs: 10_000 },
);

console.log(result.exitCode); // 0
```

## Returns

| Field | Type | Description |
|---|---|---|
| `stdout`, `stderr` | `Uint8Array` | The bytes the command wrote, up to the output limit. |
| `exitCode` | `number?` | The exit status, set when the process exited on its own. |
| `signal` | `number?` | The signal number, set when a signal ended the process. |
| `stdoutTruncated` | `boolean` | true when stdout went over the limit and the rest was dropped. |
| `stderrTruncated` | `boolean` | The same for stderr. |

## Errors

A nonzero exit or a signal resolves the promise. It rejects with `MachineError`, exported by `nestlet`, when the command runs past `timeoutMs` (`kind` is `deadline-exceeded`) or when the host or the connection to it fails.

## Check the exit status

Because a failed command still resolves, read `exitCode` before you use the output. A process killed by a signal has no exit code, so fall back to `signal`. Decode the output with `TextDecoder` when the command writes text.

Here `test` exits with 1 because the file is missing, so the script prints `1`.

```ts title="Running machine"
const r = await machine.exec([
  'test', '-f', '/missing',
]);
if (r.exitCode !== 0) {
  console.error(r.signal ?? r.exitCode);
}
```
