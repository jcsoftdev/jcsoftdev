This site keeps its projects and experience in a file, and a job copies that file into the production database after every deploy. The job is small. It has still managed to mislead me in three different ways, and each one taught me something about what a green check means.

## Done, with nothing done

The first time I ran it, the server reported the run as "done". The log held one line, "Initializing schedule", and the database was untouched.

I had put the script in the wrong field. The platform accepted it, ignored it and finished without an error, because from its point of view there was nothing to run.

I only noticed because the job had one more step. It fetched the public home page and looked for content I had removed. That content was still there, so the job failed, and it was right to.

## Red over a correct page

A few days later the same step started failing on every deploy, with no message, while the page was already clean.

The step used `grep` to look for old content. When `grep` finds nothing it exits with 1, and the shell was set to stop at the first error. So the check broke exactly when everything was fine.

```sh
stale=$(printf '%s' "$html" | { grep -oiE "$old_names" || true; } | sort -u)
```

The `|| true` is the whole fix. Finding nothing is an answer, not a failure.

## Green for months

The third one lasted from September to December. I made a password required in the compose file, and the job did not have it. From then on every run stopped before it reached the database.

The job stayed green because two checks had a gap in the same place:

- The platform answers 200 when it accepts a request. The body said `"status": "error"`, and I was only looking for `"success": false`.
- The page check looked for old content, and the old content was long gone. It could prove that something had been removed. It could not prove that anything new had arrived.

I found it when I updated my CV and the site kept showing the previous version.

## What I do now

A check should fail when the work did not happen, not only when the work reports a problem. Before I trust one, I ask what it would say if the job had done nothing at all.

For a deploy, that usually means looking for the new thing in the place where people will see it. A status code says that somebody received the message. The page says whether it worked.
