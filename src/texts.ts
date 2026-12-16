// In seconds.
export const FOREGROUND = Number(process.env.PI_BACKGROUND_AFTER ?? 30), FIRST_OUTPUT = 3, LIMIT = 3600;

export const bash = `Execute a bash command in the current working directory. Returns stdout and stderr, cut to the last 2000 lines or 50KB. A command that takes long goes on as a job.`;
export const start = `Start a job: a command that keeps running until it is stopped, such as a server or a watcher. You get what it prints in the first ${FIRST_OUTPUT} seconds. It runs on when you end your turn, until job_stop or until this session closes, and you get a <job> should it end by itself. Any other command belongs in bash, however long it takes.`;
export const command = "Bash command to execute";
export const timeout = `Seconds until the command is stopped, which counts as failed. Defaults to ${LIMIT}, so set it for anything that may take longer.`;
export const asJob = "Set when it goes on as a job. exit_code is null until it ends.";

export const job = {
  list: "List your jobs. Ended ones are only counted, unless you ask for them with `state`. `ran_seconds` is how long a job has been working, or worked in all.",
  read: "Read the newest output of a job. `file` holds all of it when it is cut.",
  stop: "Stop a job. Nothing more comes from it, and its output stays.",
  id: "The job's id, from job_list.",
  state: "Only those in this state.",
  cutOff: "Stopped because the session was closed.",
  command: "View or stop background jobs",
};

export const instructions = `A command that takes longer than ${FOREGROUND} seconds goes on as a job, and its result comes to you as a <job>, so carry on or end your turn. Do not look in on it again and again, and never put a command in the background yourself: job_start is for a server or a watcher. Stop a job when nobody needs it any more. To wake at a time or when something changes, run a command that ends then, such as \`sleep 5400\` or \`until curl -sf localhost:3000; do sleep 1; done\`, with a \`timeout\` that is long enough.`;
