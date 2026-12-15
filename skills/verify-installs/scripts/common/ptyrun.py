#!/usr/bin/env python3
# Usage: ptyrun.py --cwd DIR --log FILE [--answer 'REGEX=>REPLY' ...] [--idle-enter SECS] [--timeout SECS] -- CMD ARGS...
# Runs CMD in a real pseudo-terminal so CLI prompts behave as they do for a person. Answers prompts whose ANSI-stripped
# output matches REGEX with REPLY (\r = Enter). With --idle-enter, sends Enter after SECS of silence (accepts the default
# on any prompt not matched above). Logs the transcript and prints "[exit N]" plus answer counts.
import argparse, os, pty, re, select, sys, time
ap = argparse.ArgumentParser()
ap.add_argument("--cwd", required=True); ap.add_argument("--log", required=True)
ap.add_argument("--answer", action="append", default=[]); ap.add_argument("--idle-enter", type=float, default=0)
ap.add_argument("--timeout", type=int, default=600)
ap.add_argument("cmd", nargs=argparse.REMAINDER)
a = ap.parse_args()
cmd = a.cmd[1:] if a.cmd[:1] == ["--"] else a.cmd
rules = []
for r in a.answer:
    pat, _, rep = r.partition("=>")
    rules.append([re.compile(pat), rep.encode().decode("unicode_escape"), 0])
pid, fd = pty.fork()
if pid == 0:
    os.chdir(a.cwd)
    os.environ["NO_COLOR"] = "1"; os.environ["TERM"] = "dumb"
    os.execvp(cmd[0], cmd)
ansi = re.compile(r"\x1b\[[0-9;?]*[ -/]*[@-~]|\x1b\][^\x07]*\x07|\x1b[()][0-9A-B]|\r")
pending, start, last, status, idle_sends = "", time.time(), time.time(), None, 0
log = open(a.log, "w")
def w(s):
    log.write(s); log.flush()
while True:
    if time.time() - start > a.timeout:
        os.kill(pid, 9); w("\n[ptyrun timeout]\n"); break
    r, _, _ = select.select([fd], [], [], 0.2)
    if r:
        try:
            data = os.read(fd, 4096).decode("utf-8", "replace")
        except OSError:
            data = ""
        if data:
            last = time.time(); s = ansi.sub("", data); pending += s; w(s)
            for rule in rules:
                m = rule[0].search(pending)
                if m:
                    rule[2] += 1; os.write(fd, rule[1].encode())
                    w(f"\n<<ptyrun answered {rule[0].pattern!r} with {rule[1]!r}>>\n")
                    pending = pending[m.end():]; break
            pending = pending[-4000:]
    elif a.idle_enter and time.time() - last > a.idle_enter and idle_sends < 40:
        idle_sends += 1; last = time.time(); os.write(fd, b"\r")
        w(f"\n<<ptyrun idle {a.idle_enter}s -> Enter (default)>>\n")
    done, st = os.waitpid(pid, os.WNOHANG)
    if done:
        status = st; break
if status is None:
    _, status = os.waitpid(pid, 0)
code = os.waitstatus_to_exitcode(status)
w(f"\n[exit {code}]\n")
print(f"[exit {code}] rule-answers: " + ", ".join(f"{r[0].pattern}x{r[2]}" for r in rules) + f"; idle-enters: {idle_sends}")
sys.exit(0)
