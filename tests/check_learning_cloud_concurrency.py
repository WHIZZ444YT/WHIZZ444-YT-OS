"""Exercise overlapping requests against the disposable PostgreSQL CI instance."""
import json
import os
from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parents[1]
PSQL = ["psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-h", "localhost", "-U", "postgres", "-d", "postgres"]
OWNER = "73000000-0000-4000-8000-000000000001"
RECORD = "73000000-0000-4000-8000-000000000011"
CREATE = "73000000-0000-4000-8000-000000000021"
EDIT = "73000000-0000-4000-8000-000000000022"
STALE = "73000000-0000-4000-8000-000000000023"


def sql(statement):
    return subprocess.run(PSQL, input=statement, text=True, capture_output=True, check=True, cwd=ROOT).stdout


def call(operation, revision, title):
    payload = json.dumps({"title": title, "body": "Disposable concurrency fixture", "tags": []})
    return ("select public.apply_learning_mutation("
            f"'{RECORD}','{operation}',{revision},'learning-note',1,'{payload}',false);")


def owner_session():
    return f"set role authenticated; set request.jwt.claim.sub = '{OWNER}';"


def overlap(first, second):
    # Keep the first transaction open after its acknowledgement. The competing
    # connection is launched before commit and must eventually observe that commit.
    child = subprocess.Popen(PSQL, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, cwd=ROOT)
    try:
        child.stdin.write(f"{owner_session()} begin; {first}\n")
        child.stdin.flush()
        acknowledged = json.loads(child.stdout.readline())
        contender = subprocess.Popen([*PSQL, "-c", owner_session() + second],
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, cwd=ROOT)
        try:
            child.stdin.write("select pg_sleep(0.5); commit;\n")
            child.stdin.close()
            assert child.wait(timeout=15) == 0
            output, error = contender.communicate(timeout=15)
            if contender.returncode:
                raise RuntimeError(error)
            return acknowledged, json.loads(output.strip())
        finally:
            if contender.poll() is None:
                contender.kill()
                contender.wait()
    finally:
        if child.poll() is None:
            child.kill()
            child.wait()


if __name__ == "__main__":
    if os.environ.get("CI") != "true" or os.environ.get("PGPASSWORD") != "fixture-only":
        raise SystemExit("This test writes to the disposable PostgreSQL CI service only.")
    sql("create role anon; create role authenticated; create schema auth;"
        "create table auth.users(id uuid primary key);"
        "create function auth.uid() returns uuid language sql stable as "
        "$$select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid$$;"
        "grant usage on schema auth to authenticated;"
        f"insert into auth.users values ('{OWNER}');")
    migration = ROOT / "supabase/migrations/20261204120000_add_private_learning_sync.sql"
    sql(migration.read_text(encoding="utf-8"))
    created, replayed = overlap(call(CREATE, 0, "Original"), call(CREATE, 0, "Original"))
    assert created == replayed and created["revision"] == 1
    edited, stale = overlap(call(EDIT, 1, "Accepted"), call(STALE, 1, "Competing"))
    assert edited["revision"] == 2 and stale["status"] == "conflict"
    assert stale["record"]["payload"]["value"]["title"] == "Accepted"
    assert sql(owner_session() + "select count(*) from public.learning_mutations;").strip() == "2"
    print("Concurrent duplicate acknowledged once; competing edit retained the accepted revision.")
