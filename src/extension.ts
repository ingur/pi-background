import { setTimeout as delay } from "node:timers/promises";
import { type AgentToolResult, createBashToolDefinition, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { type TObject, Type } from "typebox";
import { type Details, type Job, jobs } from "./jobs.ts";
import { toolLine } from "./shared/look.ts";
import { answer } from "./shared/work.ts";
import * as texts from "./texts.ts";

const within = <Value>(over: Promise<Value>, seconds: number) => Promise.race([over, delay(seconds * 1000, undefined, { ref: false })]);

const piBash = createBashToolDefinition(process.cwd());
const drawResult = piBash.renderResult!;
type Draw = Parameters<typeof drawResult>;

// pi's drawing of output without its clock: a job tells its time itself.
function drawJob({ state, text }: Job, options: Draw[1], theme: Draw[2], context: Draw[3]) {
  clearInterval(context.state.interval);
  const shown = state === "working" ? `${text}\nRunning in the background`.trim() : text;
  return drawResult({ content: [{ type: "text", text: shown }], details: undefined }, options, theme, { ...context, state: {} as typeof context.state, durationMs: undefined });
}

export default function background(pi: ExtensionAPI) {
  const { run, full, fullSchema } = jobs(pi);

  function bash(ctx: ExtensionContext) {
    const { shellCommandPrefix: commandPrefix, shellPath } = pi.getSettings();
    return createBashToolDefinition(ctx.cwd, { commandPrefix, shellPath });
  }

  pi.on("before_agent_start", event => { event.systemPromptOptions.sections.background = texts.instructions; });

  pi.registerTool({
    name: "bash", label: "bash", description: texts.bash, promptSnippet: piBash.promptSnippet, promptGuidelines: piBash.promptGuidelines,
    parameters: Type.Object({
      command: Type.String({ description: texts.command }),
      timeout: Type.Optional(Type.Number({ description: texts.timeout })),
    }),
    outputSchema: Type.Object({
      ...(piBash.outputSchema as TObject).properties,
      exit_code: Type.Union([Type.Number(), Type.Null()]),
      job: Type.Optional(Type.String({ description: texts.asJob })),
    }),
    async execute(call, args, signal, update, ctx): Promise<AgentToolResult<Details>> {
      // The call of a script in codemode, which waits for it.
      if (call.includes("/")) return bash(ctx).execute(call, args, signal, update, ctx);
      const limited = { timeout: texts.LIMIT, ...args };
      const command = run(args.command, (aborted, partly) => bash(ctx).execute(call, limited, aborted, partly, ctx), update);
      signal?.addEventListener("abort", command.stop);
      const over = await within(command.over, texts.FOREGROUND);
      signal?.removeEventListener("abort", command.stop);
      if (over) return command.result;
      const job = command.keep(true), { id, text, file, ran_seconds } = job;
      return {
        content: [{ type: "text", text: full(job) }], details: { job },
        structuredContent: {
          output: text, truncated: Boolean(file), ...(file && { full_output_path: file }),
          exit_code: null, wall_time_seconds: ran_seconds!, job: id,
        },
      };
    },
    renderCall: piBash.renderCall,
    renderResult: (result, options, theme, context) =>
      result.details?.job ? drawJob(result.details.job, options, theme, context) : drawResult(result, options, theme, context),
  });

  pi.registerTool({
    name: "job_start", label: "Start job", description: texts.start, outputSchema: fullSchema,
    parameters: Type.Object({ command: Type.String({ description: texts.command }) }),
    async execute(call, args, _signal, _update, ctx) {
      const command = run(args.command, (aborted, partly) => bash(ctx).execute(call, args, aborted, partly, ctx));
      const job: Job = command.keep(false, await within(command.over, texts.FIRST_OUTPUT));
      return { ...answer(full(job), job), isError: job.state === "failed" };
    },
    renderCall: (args, theme) => toolLine(theme, "job_start", args.command),
    renderResult: ({ details }, options, theme, context) => drawJob(details as Job, options, theme, context),
  });
}
