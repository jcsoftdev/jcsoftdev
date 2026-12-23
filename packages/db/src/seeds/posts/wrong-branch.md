[project-brain](https://brain.jcsoftdev.com) gives coding assistants a memory of a repository. One index finds code by meaning, and a graph knows who calls what. For a while, it could answer from a branch you were not on, and nothing told you.

## How it happened

I work with several git worktrees at once, so that more than one task can move at the same time. Each worktree is a folder with its own branch, and mine live inside the main checkout.

To find the project, the tool walked up from the current folder until it found an index. A new worktree had no index, so the walk kept going and reached the one in the main checkout.

Every question got an answer. The answers were real symbols, with real paths and real lines. They belonged to another branch.

An error would have been better. When a tool fails, you look for the reason. When it answers with confidence, you build on top of it, and an assistant does the same thing much faster.

## Stop walking, and say so

The fix has two parts:

- The search stops at the edge of the worktree. It never uses the index of another checkout.
- If a worktree has no index, the server refuses to start and names the command that creates one. Before, it created an empty index, and "nothing found" looked the same as "never indexed".

## Then it was slow

Now each worktree needed its own index. On the project-brain repository that took 2 minutes and 38 seconds, to produce something that differed from the existing index in four files.

A worktree is almost a copy of a tree that is already indexed. So the tool copies the main index first, then compares every file by its hash and processes only the ones that changed. The paths inside the index are relative to the repository, which is why one checkout can start from another.

The same run now takes 2.1 seconds.

The copy cannot change the result, because every file is still checked. If the main index is old, you pay for a few extra files. You do not get a wrong answer.

## What I took from it

"I don't know" has to look different from "there is nothing". Once those two are separate, most silent failures stop being silent.
