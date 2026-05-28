import { SQL } from "bun";
import { encode as encodeMacro } from "../src/pap.ts" with { type: 'macro' };
import { mergeHelp } from "../src/help.ts" with { type: 'macro' };
import { encode } from "../src/pap.ts";

const papHelp = encodeMacro(mergeHelp({
  usage: "psql [options] -c <sql_command>",
  command_desc: "PostgreSQL query tool",
  flag: ["-h", "-U", "-d", "-c", "--ascii"],
  desc: [
    "Database host (default: localhost)",
    "Database user (default: postgres)",
    "Database name (default: postgres)",
    "SQL command to execute",
    "Display formatted output"
  ]
}));

export function help(decoder?: (pap: string) => void) {
  if (decoder) decoder(papHelp);
  else process.stdout.write(papHelp + '\n');
}

export async function run(args: string[], decoder?: (pap: string) => void) {
  const isHumanHelp = args.includes('--h') || args.includes('--ha') || args.includes('--ah') || args.includes('-hasci') || args.includes('-hascii') || args.includes('--hasci') || args.includes('--hascii');

  if (args.includes('--help') || args.includes('-h') || isHumanHelp) {
    if (isHumanHelp && !decoder) {
      const { mark0ToAscii } = await import('../.internal/pakakas-konsep/markzero-ascii.ts');
      help(mark0ToAscii);
    } else {
      help(decoder);
    }
    return;
  }

  const flags = {
    ascii: args.includes('--ascii') || args.includes('--a') || isHumanHelp,
  };

  const getArg = (flag: string) => {
      const idx = args.indexOf(flag);
      return (idx !== -1 && args[idx + 1]) ? args[idx + 1] : null;
  };

  const host = getArg("-h") || "localhost";
  const user = getArg("-U") || "postgres";
  const db = getArg("-d") || process.env.PGDATABASE || "postgres";
  const command = getArg("-c");

  if (!command) {
      help();
      return;
  }

  // Connection string builder
  // We prioritize environment variables for passwords to avoid leakage
  const pass = process.env.PGPASSWORD || "";
  const connectionString = `postgres://${user}:${encodeURIComponent(pass)}@${host}:5432/${db}`;
  
  // @ts-ignore - Bun.SQL exists in Bun environment
  const sql = new SQL(connectionString);

  try {
    const results = await sql.unsafe(command);
    const papData = encode([results]);

    if (flags.ascii && !decoder) {
      console.table(results);
    } else if (decoder) {
      decoder(papData);
    } else {
      process.stdout.write(papData + '\n');
    }
  } catch (err: any) {
    console.error(`psql: ${(err as Error).message}`);
    process.exit(1);
  } finally {
    await sql.close();
  }
}

if (import.meta.main) {
  run(process.argv.slice(2));
}
