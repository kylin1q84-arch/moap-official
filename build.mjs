import {execFileSync} from "node:child_process";
import {cp,rm} from "node:fs/promises";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
const root=dirname(fileURLToPath(import.meta.url));
const app=join(root,"moap-official-clean","moap-official");
execFileSync(process.platform==="win32"?"npm.cmd":"npm",["run","build"],{cwd:app,stdio:"inherit",env:process.env});
await rm(join(root,"dist"),{recursive:true,force:true});
await cp(join(app,"dist"),join(root,"dist"),{recursive:true});
