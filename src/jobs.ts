import type { AgentToolResult, BashToolDetails, ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { type Row, work } from "./shared/work.ts";
import * as texts from "./texts.ts";

export type Job = Row & { text: string; exit_code?: number };
export type Details = BashToolDetails & { job?: Job } | undefined;
type Output = AgentToolResult<Details>;
type Run = (signal: AbortSignal, update: (partial: Output) => void) => Promise<Output>;

const TITLE_LENGTH = 80;
const textOf = (output: Output) => output.content.map(part => part.type === "text" ? part.text : "").join("").trim();

function titleOf(command: string) {
  const [line] = command.trim().split("\n");
  return line.length < command.trim().length || line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH)}…` : line;
}

function outcome(output: Output): Partial<Job> {
  const { exit_code } = (output.structuredContent ?? {}) as { exit_code?: number };
  return { state: output.isError ? "failed" : "done", text: textOf(output), exit_code, file: output.details?.fullOutputPath };
}

export function jobs(pi: ExtensionAPI) {
  const running = new Map<string, () => Promise<unknown>>();
  const { next, begin, update, end, full, fullSchema } = work<Job>(pi, "job", {
    texts: texts.job, columns: { exit_code: Type.Optional(Type.Number()) }, read: ({ text, file }) => ({ text, file }),
    stop: id => running.get(id)!(),
  });

  function run(command: string, start: Run, partly?: (partial: Output) => void) {
    const abort = new AbortController(), began = Date.now();
    let id: string | undefined;
    let last: Partial<Job> = { text: "" };
    const result = start(abort.signal, partial => {
      last = { text: textOf(partial), file: partial.details?.fullOutputPath };
      if (id) update(id, last); else partly?.(partial);
    });
    const over = result.then(outcome, (error: Error): Partial<Job> => ({ state: "failed", text: error.message }));

    function stop() {
      abort.abort();
      return over;
    }

    // Makes it a job, also when it has ended by now.
    function keep(holds: boolean, ended?: Partial<Job>) {
      const ran_seconds = Math.round((Date.now() - began) / 1000);
      const job = begin({ id: next(), title: titleOf(command), text: "", ...last, ...ended, ran_seconds }, holds);
      if (ended) return job;
      id = job.id;
      running.set(id, stop);
      over.then(fields => {
        running.delete(job.id);
        end(job.id, fields);
      });
      return job;
    }

    return { result, over, stop, keep };
  }

  return { run, full, fullSchema };
}
