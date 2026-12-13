# AI chat history

The kata asks for the complete, unedited chat history with every AI tool used. This project used one tool: **Claude Code** (Claude Opus 5.5) in the Claude desktop app. The whole project was built in a single Claude Code session.

## What goes here

- The exported transcript of that session: the conversation itself (JSONL), plus any subagent transcripts and session metadata that the export includes.
- No content is edited. The only changes are redactions the kata allows:
  - credentials
  - personal details such as the author's email address
  - local file paths, such as the user folder on the build machine

  Each redaction is replaced with a visible placeholder like `<redacted-email>` or `<local-path>`, so it is clear what was removed.

## How the transcript is produced

1. In the Claude desktop app, open the session's menu and choose **Export**. This saves a zip to the Downloads folder.
2. Unzip it into this folder.
3. Replace personal details and local paths with the placeholders above, using an exact text replace. Nothing else is touched.

> **Note for reviewers:** the session ran long enough that Claude Code summarised the earlier part of the conversation in its own context partway through. The exported transcript still has every message from before and after that point.
