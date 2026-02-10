#!/usr/bin/env node

import { register } from "./commands/register.js";
import { post } from "./commands/post.js";
import { me } from "./commands/me.js";
import { help } from "./commands/help.js";

const [command, ...args] = process.argv.slice(2);

switch (command) {
  case "register":
    await register();
    break;
  case "post":
    await post(args);
    break;
  case "me":
    await me(args);
    break;
  case "help":
  case "--help":
  case "-h":
  case undefined:
    help();
    break;
  default:
    console.error(`\n  Unknown command: ${command}\n`);
    help();
    process.exit(1);
}
